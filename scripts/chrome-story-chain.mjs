const SITE_URLS = {
  deepseek: 'https://chat.deepseek.com/',
  chatgpt: 'https://chatgpt.com/'
};

const SELECTORS = {
  deepseek: {
    input: [
      'textarea[placeholder*="DeepSeek"]',
      'textarea[placeholder*="发送消息"]',
      'textarea'
    ],
    newChatText: ['开启新对话'],
    expertModeText: ['专家模式'],
    readyText: ['DeepSeek', '发送消息'],
    blockedText: ['登录', 'captcha', '验证码', '403 ERROR', 'Request blocked']
  },
  chatgpt: {
    input: [
      'textarea[aria-label="与 ChatGPT 聊天"]',
      'textarea[placeholder*="有问题"]',
      'div[contenteditable="true"][role="textbox"]',
      'textarea'
    ],
    newChatText: ['新聊天'],
    projectText: ['项目'],
    createProjectText: ['新建项目', '创建项目'],
    imageText: ['生成图片'],
    readyText: ['ChatGPT', '有问题，尽管问', '新聊天'],
    blockedText: ['登录', '请稍候', 'Unable to load', '验证码', 'captcha']
  }
};

const CHATGPT_NEW_CHAT_URL = 'https://chatgpt.com/';

function includesAny(text, needles) {
  const haystack = String(text || '').toLowerCase();
  return needles.some((needle) => haystack.includes(String(needle).toLowerCase()));
}

function byUrl(tabs, part) {
  if (!part) return undefined;
  return tabs.find((tab) => String(tab.url || '').includes(part));
}

export function getStandardSelectors(site) {
  assertSite(site);
  return structuredClone(SELECTORS[site]);
}

export function buildProjectManifest(input = {}) {
  const now = new Date().toISOString();
  const projectName = input.projectName || input.project || 'Untitled Story';
  const chapter = input.chapter || 'ch01';
  const chatgptMode = input.chatgpt?.mode || input.chatgptMode || 'project';
  return {
    schema_version: 1,
    project_name: projectName,
    project_slug: input.projectSlug || slugify(projectName),
    mode: input.mode || 'new',
    asset_dir: input.assetDir || '',
    created_at: input.createdAt || now,
    updated_at: now,
    deepseek: {
      conversation_url: input.deepseek?.conversation_url || input.deepseekConversationUrl || '',
      conversation_title: input.deepseek?.conversation_title || input.deepseekConversationTitle || '',
      expert_mode: Boolean(input.deepseek?.expert_mode || input.deepseekExpertMode || false),
      rounds: input.deepseek?.rounds || []
    },
    chatgpt: {
      mode: chatgptMode,
      project_name: input.chatgpt?.project_name || input.chatgptProjectName || projectName,
      project_url: input.chatgpt?.project_url || input.chatgptProjectUrl || '',
      project_note: input.chatgpt?.project_note || '',
      conversations: input.chatgpt?.conversations || [
        {
          chapter,
          title: '',
          url: input.chatgptConversationUrl || '',
          purpose: 'image-production',
          mode: chatgptMode,
          status: 'active'
        }
      ]
    },
    chapters: {
      [chapter]: {
        status: input.chapterStatus || 'initialized',
        deepseek_rounds_file: `chapters/${chapter}/deepseek-rounds.md`,
        deepseek_result_file: `chapters/${chapter}/deepseek-result.md`,
        production_packet_file: `chapters/${chapter}/production-packet.md`,
        chatgpt_project_file: `chapters/${chapter}/chatgpt-project.md`,
        chatgpt_batches_file: `chapters/${chapter}/chatgpt-batches.md`
      }
    }
  };
}

export async function findStoryTabs(browser, manifest = {}) {
  const tabs = await browser.user.openTabs();
  const deepseekUrl = manifest.deepseek?.conversation_url || '';
  const chatgptProjectUrl = manifest.chatgpt?.project_url || '';
  const chatgptConversationUrl = (manifest.chatgpt?.conversations || []).find((item) => item.url)?.url || '';
  return {
    tabs,
    deepseekInfo: deepseekUrl ? byUrl(tabs, deepseekUrl) : byUrl(tabs, 'chat.deepseek.com'),
    chatgptInfo: chatgptConversationUrl
      ? byUrl(tabs, chatgptConversationUrl)
      : chatgptProjectUrl
        ? byUrl(tabs, chatgptProjectUrl)
        : byUrl(tabs, 'chatgpt.com')
  };
}

export async function claimStoryTabs(browser, options = {}) {
  const manifest = options.manifest || {};
  const deepseekUrlPart = options.deepseekUrlPart || 'chat.deepseek.com';
  const chatgptUrlPart = options.chatgptUrlPart || 'chatgpt.com';
  const found = await findStoryTabs(browser, manifest);
  const deepseekInfo = found.deepseekInfo || byUrl(found.tabs, deepseekUrlPart);
  const chatgptInfo = found.chatgptInfo || byUrl(found.tabs, chatgptUrlPart);

  const deepseekTab = deepseekInfo
    ? await browser.user.claimTab(deepseekInfo)
    : await openNewTab(browser, manifest.deepseek?.conversation_url || SITE_URLS.deepseek);

  const chatgptTab = chatgptInfo
    ? await browser.user.claimTab(chatgptInfo)
    : await openNewTab(browser, firstChatGPTUrl(manifest) || SITE_URLS.chatgpt);

  return {
    deepseekTab,
    chatgptTab,
    tabInfo: {
      deepseek: deepseekInfo || { opened: SITE_URLS.deepseek },
      chatgpt: chatgptInfo || { opened: SITE_URLS.chatgpt }
    }
  };
}

export async function openChatGPTStandaloneNewChat(browser, options = {}) {
  const tab = options.tab || await openNewTab(browser, options.url || CHATGPT_NEW_CHAT_URL);
  if (!options.tab && options.url) {
    await tab.playwright.waitForLoadState({ state: 'domcontentloaded', timeoutMs: 15000 }).catch(() => {});
  }
  if (options.clickNewChat !== false) {
    await clickChatGPTNewChat(tab).catch(() => {});
  }
  await tab.playwright.waitForLoadState({ state: 'domcontentloaded', timeoutMs: 10000 }).catch(() => {});
  return {
    tab,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function openChatGPTStandaloneHistory(browser, conversationUrl, options = {}) {
  if (!conversationUrl) {
    throw new Error('openChatGPTStandaloneHistory requires a recorded conversation URL.');
  }
  const tabs = await browser.user.openTabs();
  const info = byUrl(tabs, conversationUrl);
  const tab = info ? await browser.user.claimTab(info) : await openNewTab(browser, conversationUrl);
  await tab.playwright.waitForLoadState({ state: 'domcontentloaded', timeoutMs: options.timeoutMs || 15000 }).catch(() => {});
  return {
    tab,
    reusedOpenTab: Boolean(info),
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function openNewTab(browser, url) {
  const tab = await browser.tabs.new();
  await tab.goto(url);
  await tab.playwright.waitForLoadState({ state: 'load', timeoutMs: 30000 }).catch(() => {});
  return tab;
}

export async function detectStoryPage(tab, site, options = {}) {
  assertSite(site);
  const maxChars = options.maxChars || 2500;
  const title = await safeTitle(tab);
  const url = await safeUrl(tab);
  const bodyText = await tab.playwright.evaluate((limit) => {
    return document.body?.innerText?.slice(0, limit) || '';
  }, maxChars).catch(() => '');
  const controls = await tab.playwright.evaluate(() => {
    return [...document.querySelectorAll('textarea, input, [contenteditable="true"], button, a')]
      .slice(0, 160)
      .map((el) => ({
        tag: el.tagName,
        type: el.getAttribute('type'),
        role: el.getAttribute('role'),
        aria: el.getAttribute('aria-label'),
        placeholder: el.getAttribute('placeholder'),
        href: el.getAttribute('href'),
        text: (el.innerText || el.value || '').slice(0, 160),
        disabled: Boolean(el.disabled),
        contenteditable: el.getAttribute('contenteditable')
      }));
  }).catch(() => []);

  const input = await findFirstWorkingSelector(tab, SELECTORS[site].input);
  const blocked = includesAny(`${title}\n${bodyText}`, SELECTORS[site].blockedText);
  const ready = Boolean(input) || includesAny(`${title}\n${bodyText}`, SELECTORS[site].readyText);

  return {
    site,
    title,
    url,
    ready,
    blocked,
    inputSelector: input?.selector || '',
    inputCount: input?.count || 0,
    bodyText,
    controls
  };
}

export async function resolveInputLocator(tab, site) {
  assertSite(site);
  const match = await findFirstWorkingSelector(tab, SELECTORS[site].input);
  if (!match) {
    throw new Error(`No standard ${site} input selector matched. Take a fresh DOM snapshot and update the selector contract.`);
  }
  return tab.playwright.locator(match.selector);
}

export async function preparePrompt(tab, site, prompt) {
  const locator = await resolveInputLocator(tab, site);
  await locator.fill(prompt, { timeoutMs: 10000 });
  return {
    site,
    prepared: true,
    title: await safeTitle(tab),
    url: await safeUrl(tab),
    promptChars: String(prompt).length
  };
}

export async function prepareChatGPTPrompt(tab, prompt, options = {}) {
  const locator = await resolveInputLocator(tab, 'chatgpt');
  await locator.click({ timeoutMs: options.timeoutMs || 10000 });
  if (options.replace !== false) {
    await locator.press('ControlOrMeta+A', { timeoutMs: options.timeoutMs || 10000 }).catch(() => {});
    await locator.press('Backspace', { timeoutMs: options.timeoutMs || 10000 }).catch(() => {});
    await delay(300);
  }
  const text = String(prompt || '');
  if (text) {
    await locator.type(text, { timeoutMs: options.typeTimeoutMs || Math.max(30000, text.length * 80) });
  }
  return {
    site: 'chatgpt',
    prepared: true,
    title: await safeTitle(tab),
    url: await safeUrl(tab),
    promptChars: text.length
  };
}

export async function pasteClipboardIntoChatGPT(tab, options = {}) {
  const locator = await resolveInputLocator(tab, 'chatgpt');
  await locator.click({ timeoutMs: options.timeoutMs || 10000 });
  await locator.press('ControlOrMeta+V', { timeoutMs: options.timeoutMs || 10000 });
  await delay(options.afterPasteDelayMs || 1000);
  return {
    pasted: true,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function submitPreparedPrompt(tab, site) {
  if (site === 'chatgpt') {
    const clicked = await clickChatGPTSendButton(tab);
    if (clicked) {
      return {
        site,
        submitted: true,
        method: 'send-button',
        title: await safeTitle(tab),
        url: await safeUrl(tab)
      };
    }
  }
  const locator = await resolveInputLocator(tab, site);
  await locator.press('Enter', { timeoutMs: 10000 });
  return {
    site,
    submitted: true,
    method: 'enter-key',
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function startDeepSeekConversation(tab) {
  const clicked = await clickFirstUniqueText(tab, SELECTORS.deepseek.newChatText);
  await tab.playwright.waitForLoadState({ state: 'load', timeoutMs: 10000 }).catch(() => {});
  return {
    clicked,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function ensureDeepSeekExpertMode(tab) {
  const mode = await detectDeepSeekMode(tab);
  if (mode.currentMode === 'expert') {
    return {
      expertModeSelected: true,
      clicked: false,
      currentMode: mode.currentMode,
      title: await safeTitle(tab),
      url: await safeUrl(tab)
    };
  }
  const clicked = await clickDeepSeekExpertRadio(tab);
  const after = await detectDeepSeekMode(tab);
  return {
    expertModeSelected: after.currentMode === 'expert',
    currentMode: after.currentMode,
    clicked,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function openChatGPTProjectEntry(tab) {
  const clicked = await clickFirstUniqueText(tab, SELECTORS.chatgpt.projectText);
  return {
    clicked,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function clickChatGPTNewChat(tab) {
  const clicked = await clickFirstAvailableChatGPTNewChat(tab);
  await tab.playwright.waitForLoadState({ state: 'domcontentloaded', timeoutMs: 10000 }).catch(() => {});
  return {
    clicked,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function selectChatGPTImageMode(tab, options = {}) {
  const clicked = await clickChatGPTImageMode(tab);
  await delay(options.afterClickDelayMs || 800);
  return {
    clicked,
    title: await safeTitle(tab),
    url: await safeUrl(tab)
  };
}

export async function startChatGPTStandaloneImageConversation(browser, options = {}) {
  const opened = await openChatGPTStandaloneNewChat(browser, options);
  const imageMode = await selectChatGPTImageMode(opened.tab).catch((error) => ({
    clicked: false,
    error: error.message
  }));
  return {
    tab: opened.tab,
    title: await safeTitle(opened.tab),
    url: await safeUrl(opened.tab),
    newChat: opened,
    imageMode
  };
}

export async function captureProjectIdentity(tab, site) {
  assertSite(site);
  return {
    site,
    title: await safeTitle(tab),
    url: await safeUrl(tab),
    capturedAt: new Date().toISOString()
  };
}

export async function captureConversationText(tab, options = {}) {
  const maxChars = options.maxChars || 16000;
  const title = await safeTitle(tab);
  const url = await safeUrl(tab);
  const text = await tab.playwright.evaluate((limit) => {
    const raw = document.body?.innerText || '';
    return raw.length > limit ? raw.slice(raw.length - limit) : raw;
  }, maxChars).catch(() => '');
  return {
    title,
    url,
    capturedAt: new Date().toISOString(),
    text
  };
}

export async function captureDeepSeekAssistantResult(tab, options = {}) {
  const maxChars = options.maxChars || 30000;
  const title = await safeTitle(tab);
  const url = await safeUrl(tab);
  const result = await tab.playwright.evaluate((limit) => {
    const blocks = [...document.querySelectorAll('.ds-assistant-message-main-content')];
    const last = blocks.at(-1);
    const raw = last?.innerText || '';
    return raw.length > limit ? raw.slice(raw.length - limit) : raw;
  }, maxChars).catch(() => '');
  return {
    title,
    url,
    capturedAt: new Date().toISOString(),
    text: result
  };
}

export async function waitForTextChange(tab, previousText, options = {}) {
  const timeoutMs = options.timeoutMs || 120000;
  const pollMs = options.pollMs || 2000;
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const current = await captureConversationText(tab, { maxChars: options.maxChars || 12000 });
    if (current.text && current.text !== previousText) {
      return { changed: true, ...current };
    }
    await delay(pollMs);
  }
  return {
    changed: false,
    ...(await captureConversationText(tab, { maxChars: options.maxChars || 12000 }))
  };
}

export async function getChatGPTImageGenerationStatus(tab, options = {}) {
  const minWidth = options.minWidth || 1000;
  const minHeight = options.minHeight || 700;
  const bodyTailChars = options.bodyTailChars ?? 0;
  return tab.playwright.evaluate(({ minWidth: w, minHeight: h, bodyTailChars: tailChars }) => {
    const visible = (el) => Boolean(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
    const stopButtonVisible = [...document.querySelectorAll('button')]
      .some((button) => visible(button) && String(button.getAttribute('aria-label') || button.innerText || '').includes('停止'));
    const originals = [];
    const seen = new Set();
    for (const img of [...document.images]) {
      const src = img.currentSrc || img.src || '';
      if (!src.includes('/backend-api/estuary/content')) continue;
      if ((img.naturalWidth || 0) < w || (img.naturalHeight || 0) < h) continue;
      let fileId = src;
      try {
        fileId = new URL(src).searchParams.get('id') || src;
      } catch {
        // Keep src as the stable fallback key.
      }
      if (seen.has(fileId)) continue;
      seen.add(fileId);
      originals.push({
        ordinal: originals.length + 1,
        fileId,
        naturalWidth: img.naturalWidth || 0,
        naturalHeight: img.naturalHeight || 0,
        displayWidth: img.width || 0,
        displayHeight: img.height || 0,
        src
      });
    }
    const panelCountText = document.querySelector('#story-creator-image-downloader [data-role="count"]')?.textContent || '';
    return {
      stopButtonVisible,
      originalCount: originals.length,
      originals,
      panelCountText,
      bodyTail: tailChars > 0 ? String(document.body?.innerText || '').slice(-tailChars) : ''
    };
  }, { minWidth, minHeight, bodyTailChars }, { timeoutMs: options.evaluateTimeoutMs || 10000 });
}

export async function waitForChatGPTImageBatchChunk(tab, options = {}) {
  const expectedOriginalCount = options.expectedOriginalCount;
  const expectedNewOriginals = options.expectedNewOriginals;
  const baselineOriginalCount = options.baselineOriginalCount ?? 0;
  const timeoutMs = options.timeoutMs || 35000;
  const pollMs = options.pollMs || 3000;
  const stablePollsRequired = options.stablePollsRequired || 2;
  const started = Date.now();
  let lastCount = -1;
  let stablePolls = 0;
  let snapshot = null;

  while (Date.now() - started < timeoutMs) {
    snapshot = await getChatGPTImageGenerationStatus(tab, options);
    if (snapshot.originalCount === lastCount) stablePolls += 1;
    else stablePolls = 0;
    lastCount = snapshot.originalCount;

    const countReached = Number.isFinite(expectedOriginalCount)
      ? snapshot.originalCount >= expectedOriginalCount
      : Number.isFinite(expectedNewOriginals)
        ? snapshot.originalCount >= baselineOriginalCount + expectedNewOriginals
        : snapshot.originalCount > baselineOriginalCount;
    const complete = countReached && !snapshot.stopButtonVisible && stablePolls >= stablePollsRequired;
    if (complete) {
      return {
        complete: true,
        elapsedMs: Date.now() - started,
        ...snapshot
      };
    }
    await delay(pollMs);
  }

  return {
    complete: false,
    elapsedMs: Date.now() - started,
    reason: 'chunk-timeout',
    ...snapshot
  };
}

async function findFirstWorkingSelector(tab, selectors) {
  for (const selector of selectors) {
    try {
      const locator = tab.playwright.locator(selector);
      const count = await locator.count();
      if (count === 1) {
        if (await locator.first().isVisible().catch(() => false)) return { selector, count };
      }
      if (count > 1) {
        const visible = await countVisible(locator, count);
        if (visible === 1) return { selector, count };
      }
    } catch {
      // Try the next selector in the contract.
    }
  }
  return null;
}

async function countVisible(locator, count) {
  let visible = 0;
  for (let i = 0; i < Math.min(count, 8); i += 1) {
    try {
      if (await locator.nth(i).isVisible()) visible += 1;
    } catch {
      // Ignore stale candidates.
    }
  }
  return visible;
}

async function clickFirstUniqueText(tab, texts) {
  for (const text of texts) {
    const locator = tab.playwright.getByText(text, { exact: false });
    const count = await locator.count().catch(() => 0);
    if (count === 1) {
      await locator.click({});
      return true;
    }
  }
  throw new Error(`No unique visible text target found: ${texts.join(', ')}`);
}

async function clickFirstAvailableChatGPTNewChat(tab) {
  const selectors = [
    'a[aria-label="新聊天"]',
    'button[aria-label="新聊天"]',
    'a[href="/"]',
    'a[href="/?temporary-chat=true"]'
  ];
  for (const selector of selectors) {
    const locator = tab.playwright.locator(selector);
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 6); i += 1) {
      const candidate = locator.nth(i);
      const visible = await candidate.isVisible().catch(() => false);
      const enabled = await candidate.isEnabled().catch(() => false);
      if (visible && enabled) {
        await candidate.click({ timeoutMs: 10000 });
        return true;
      }
    }
  }
  const textTargets = ['新聊天', 'New chat'];
  for (const text of textTargets) {
    const locator = tab.playwright.getByText(text, { exact: false });
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 4); i += 1) {
      const candidate = locator.nth(i);
      if (await candidate.isVisible().catch(() => false)) {
        await candidate.click({ timeoutMs: 10000 });
        return true;
      }
    }
  }
  await tab.goto(CHATGPT_NEW_CHAT_URL);
  return true;
}

async function clickChatGPTImageMode(tab) {
  const directTexts = ['生成图片', 'Create image', 'Create images', 'Image'];
  for (const text of directTexts) {
    const locator = tab.playwright.getByText(text, { exact: false });
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 8); i += 1) {
      const candidate = locator.nth(i);
      const visible = await candidate.isVisible().catch(() => false);
      if (visible) {
        await candidate.click({ timeoutMs: 10000 });
        return true;
      }
    }
  }

  const addSelectors = [
    'button[aria-label="添加文件等"]',
    'button[aria-label="Attach files"]',
    'button[aria-label*="工具"]',
    'button[aria-label*="Tools"]'
  ];
  for (const selector of addSelectors) {
    const locator = tab.playwright.locator(selector);
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 4); i += 1) {
      const candidate = locator.nth(i);
      if (await candidate.isVisible().catch(() => false)) {
        await candidate.click({ timeoutMs: 10000 });
        await delay(500);
        for (const text of directTexts) {
          const item = tab.playwright.getByText(text, { exact: false });
          const itemCount = await item.count().catch(() => 0);
          for (let j = 0; j < Math.min(itemCount, 8); j += 1) {
            const option = item.nth(j);
            if (await option.isVisible().catch(() => false)) {
              await option.click({ timeoutMs: 10000 });
              return true;
            }
          }
        }
      }
    }
  }
  throw new Error('ChatGPT image mode control was not visible.');
}

export async function detectDeepSeekMode(tab) {
  const data = await tab.playwright.evaluate(() => {
    const radios = [...document.querySelectorAll('[role="radio"]')].map((el) => ({
      text: String(el.innerText || '').replace(/\s+/g, ' ').trim(),
      cls: String(el.getAttribute('class') || ''),
      checked: el.getAttribute('aria-checked'),
      rect: (() => {
        const r = el.getBoundingClientRect();
        return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
      })()
    })).filter((item) => item.rect.w > 0 && item.rect.h > 0);
    const headerText = [...document.querySelectorAll('.the-header, .c03d486a, span')]
      .map((el) => String(el.innerText || '').trim())
      .filter(Boolean)
      .join('\n');
    return { radios, headerText };
  }).catch(() => ({ radios: [], headerText: '' }));
  const selectedRadio = data.radios.find((item) => item.cls.includes('_31a22b0') || item.checked === 'true');
  if (selectedRadio?.text.includes('专家模式')) return { currentMode: 'expert', ...data };
  if (selectedRadio?.text.includes('快速模式')) return { currentMode: 'quick', ...data };
  if (data.headerText.includes('专家模式') && !data.headerText.includes('快速模式')) return { currentMode: 'expert', ...data };
  if (data.headerText.includes('快速模式')) return { currentMode: 'quick', ...data };
  return { currentMode: 'unknown', ...data };
}

async function clickDeepSeekExpertRadio(tab) {
  const target = await tab.playwright.evaluate(() => {
    const radios = [...document.querySelectorAll('[role="radio"]')].map((el) => {
      const r = el.getBoundingClientRect();
      return {
        text: String(el.innerText || '').replace(/\s+/g, ' ').trim(),
        x: Math.round(r.x + r.width / 2),
        y: Math.round(r.y + r.height / 2),
        w: Math.round(r.width),
        h: Math.round(r.height)
      };
    }).find((item) => item.text.includes('专家模式') && item.w > 0 && item.h > 0);
    return radios ? { text: radios.text, x: radios.x, y: radios.y, w: radios.w, h: radios.h } : null;
  });
  if (!target) {
    throw new Error('DeepSeek expert mode radio was not visible. Start a new conversation before selecting expert mode.');
  }
  await tab.cua.click({ x: target.x, y: target.y });
  await delay(500);
  return true;
}

async function clickChatGPTSendButton(tab) {
  const selectors = [
    'button[aria-label="发送提示"]',
    'button[aria-label="Send prompt"]',
    'button[data-testid="send-button"]'
  ];
  for (const selector of selectors) {
    const locator = tab.playwright.locator(selector);
    const count = await locator.count().catch(() => 0);
    for (let i = 0; i < Math.min(count, 4); i += 1) {
      const candidate = locator.nth(i);
      const visible = await candidate.isVisible().catch(() => false);
      const enabled = await candidate.isEnabled().catch(() => false);
      if (visible && enabled) {
        await candidate.click({ timeoutMs: 10000 });
        return true;
      }
    }
  }
  return false;
}

function firstChatGPTUrl(manifest) {
  return (manifest.chatgpt?.conversations || []).find((item) => item.url)?.url || manifest.chatgpt?.project_url || '';
}

function slugify(value) {
  return String(value || 'untitled-story')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'untitled-story';
}

async function safeTitle(tab) {
  return (await tab.title().catch(() => '')) || '';
}

async function safeUrl(tab) {
  return (await tab.url().catch(() => '')) || '';
}

function assertSite(site) {
  if (!Object.hasOwn(SELECTORS, site)) {
    throw new Error(`Unsupported site: ${site}`);
  }
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
