# Chrome Chain Reference

Use this reference to execute the real DeepSeek to ChatGPT chain with the Chrome plugin and the user's real Chrome tabs. Do not replace this with the Codex in-app Browser plugin, standalone Playwright scripts, shell-driven browser automation, or external browser automation.

## Execution Contract

The chain is complete only when these real outputs exist in the user-specified asset directory:

| Output | Required content |
| --- | --- |
| `state.json` | Current state, asset directory, DeepSeek status, ChatGPT status, batch status, unresolved blockers |
| `project.json` | Canonical project identity and recorded DeepSeek/ChatGPT URLs for resuming the same creative project |
| `chapters/chXX/deepseek-result.md` | Actual DeepSeek prompt and actual DeepSeek response or faithful visible capture |
| `chapters/chXX/production-packet.md` | Comic production packet derived from DeepSeek output |
| `chapters/chXX/chatgpt-project.md` | Actual ChatGPT project name/note, setup prompt, and response |
| `chapters/chXX/chatgpt-batches.md` | Actual batch prompts, visible ChatGPT responses, image status records |
| `registry.md` | All accepted, rejected, regenerated, pending, and unresolved assets |

## Chrome Session Setup

Use the Chrome plugin and the user's Chrome profile. Keep browser work recoverable:

1. Connect to the Chrome plugin.
2. List open Chrome tabs with the plugin's user tab API.
3. Claim the matching DeepSeek and ChatGPT tabs when they already exist.
4. Use one claimed tab for DeepSeek and one claimed tab for ChatGPT when possible.
5. After claiming or navigation, inspect visible page state before typing.
6. If a tab is already at the correct page with useful context, do not reload it.
7. If the user takes over Chrome, stop automation, record the current state, and continue after control returns.

## Standard Automation Module

For repeated operations, import `scripts/chrome-story-chain.mjs` from the skill directory inside the Chrome plugin runtime. Use it to avoid rediscovering common controls on every run.

```js
const helpers = await import('/Volumes/13759427003/skills/story-creator/scripts/chrome-story-chain.mjs');
const manifest = helpers.buildProjectManifest({ projectName: 'My Story', mode: 'new', assetDir: '/path/to/assets' });
const { deepseekTab, chatgptTab, tabInfo } = await helpers.claimStoryTabs(browser, { manifest });
const deepseekState = await helpers.detectStoryPage(deepseekTab, 'deepseek');
const chatgptState = await helpers.detectStoryPage(chatgptTab, 'chatgpt');
```

Standard execution pattern:

| Step | Helper | What it automates |
| --- | --- | --- |
| 1 | `claimStoryTabs(browser)` | Finds user Chrome tabs for `chat.deepseek.com` and `chatgpt.com`; claims them; opens missing tabs only if needed |
| 2 | `detectStoryPage(tab, site)` | Reads title, URL, visible text excerpt, blocker signals, and known controls |
| 3 | `startDeepSeekConversation(tab)` | Clicks the standard DeepSeek new conversation control for new projects |
| 4 | `ensureDeepSeekExpertMode(tab)` | Selects or verifies DeepSeek expert mode |
| 5 | `preparePrompt(tab, site, prompt)` | Locates the standard input box and fills the prompt without submitting |
| 6 | `submitPreparedPrompt(tab, site)` | Submits the already-filled prompt using the site's standard send action |
| 7 | `captureConversationText(tab)` | Captures page metadata and readable conversation text for result files |
| 8 | `captureProjectIdentity(tab, site)` | Captures URL/title identity for `project.json` |
| 9 | `getChatGPTImageGenerationStatus(tab)` | Reads only lightweight image-generation status: stop button, original count, original file IDs |
| 10 | `waitForChatGPTImageBatchChunk(tab)` | Waits for image completion in a bounded chunk that stays below tool-call timeout |
| 11 | `startChatGPTStandaloneImageConversation(browser)` | Starts a normal ChatGPT new chat and selects image generation |
| 12 | `openChatGPTStandaloneHistory(browser, conversationUrl)` | Reopens a recorded normal ChatGPT conversation and continues there |
| 13 | `prepareChatGPTPrompt(tab, prompt)` | Handles ChatGPT rich text input with clear/type semantics |
| 14 | `pasteClipboardIntoChatGPT(tab)` | Pastes the current clipboard into ChatGPT, including a copied image when present |

Action-time confirmation is still required before `submitPreparedPrompt()` for nontrivial creative prompts, project setup messages, and image-generation batches.

## Standard Selectors

Use these selector contracts before falling back to fresh DOM exploration:

| Site | Target | Standard selectors |
| --- | --- | --- |
| DeepSeek | Chat input | `textarea[placeholder*="DeepSeek"]`, `textarea[placeholder*="发送消息"]`, `textarea` |
| DeepSeek | New chat | visible text `开启新对话` |
| DeepSeek | Expert mode | visible text `专家模式` |
| DeepSeek | Conversation result | readable page text after the submitted prompt, conversation body, or faithful visible capture |
| ChatGPT | Chat input | `textarea[aria-label="与 ChatGPT 聊天"]`, `textarea[placeholder*="有问题"]`, `div[contenteditable="true"][role="textbox"]`, `textarea` |
| ChatGPT | New chat | link/button text `新聊天` or `/` home link |
| ChatGPT | Project entry | button text `项目` |
| ChatGPT | Project search/open | project name from `project.json.chatgpt.project_name` |
| ChatGPT | Project create | visible text `新建项目`, `创建项目`, or equivalent project creation control |
| ChatGPT | Image generation | button text `生成图片` |
| ChatGPT | Conversation result | assistant response region if visible; otherwise readable page text and browser context |

Do not start by scanning all buttons or dumping the full page. First try the standard selectors. Only take a fresh DOM snapshot when the selector contract fails or the page is in an unexpected state.

## DeepSeek Automation Chain

| Step | Action | State update | File update |
| --- | --- | --- | --- |
| 1 | If resuming, claim or navigate to `project.json.deepseek.conversation_url`; if new, claim/open DeepSeek home | `PROJECT_RESOLVED` | Add Chrome tab note to `state.json` |
| 2 | For new projects, click `开启新对话` and select/verify `专家模式` | `DEEPSEEK_CONVERSATION_READY` | Update `project.json.deepseek.expert_mode` |
| 3 | Detect gate: login, captcha, account, payment, unavailable page | `DEEPSEEK_BLOCKED` if gated | Record blocker and required user action |
| 4 | Paste writing prompt into chat input | Stay `DEEPSEEK_OPENED` | Add sent prompt to `deepseek-rounds.md` |
| 5 | Submit prompt | `DEEPSEEK_DRAFTED` when response is visible and complete | Add response capture |
| 6 | Evaluate response completeness | `DEEPSEEK_REVISING` or `PACKET_READY` | Add revision notes or accepted result |
| 7 | If revising, submit follow-up in the same DeepSeek conversation | `DEEPSEEK_REVISING` then `DEEPSEEK_DRAFTED` | Append each round to `deepseek-rounds.md` |
| 8 | When accepted, save the final accepted result | `PACKET_READY` after packet is built | Write `deepseek-result.md`, update `project.json.deepseek` |

DeepSeek capture template:

````markdown
## Chrome Capture

- Site: DeepSeek
- Page/chat title: {visible title or note}
- Capture method: copy / visible excerpt / screenshot note
- State after capture: `DEEPSEEK_DRAFTED`

### Prompt sent

```text
{actual prompt}
```

### Response captured

```text
{actual response or faithful visible capture}
```
````

## ChatGPT Automation Chain

ChatGPT has two supported production targets:

| Target | Use when | Identity to record |
| --- | --- | --- |
| `project` | The story needs ChatGPT project memory, project files, or long-term project organization | `project_name`, `project_url`, `conversation_url`, `conversation_title` |
| `standalone` | The user wants a normal ChatGPT conversation outside any project, including quick image generation scenes | `conversation_url`, `conversation_title`, `standalone_mode: true` |

Do not assume every ChatGPT image job belongs under a project. Decide target at runtime from the user request and `project.json.chatgpt.mode`.

| Step | Action | State update | File update |
| --- | --- | --- | --- |
| 1 | If resuming, claim or navigate to recorded ChatGPT project/conversation URL; if new, claim/open ChatGPT home | `CHATGPT_TARGET_RESOLVED` when target is found or created | Add project/conversation note |
| 2 | For new projects, open `项目` and create a project named after `project.json.project_name` | `CHATGPT_TARGET_RESOLVED` | Record project name and URL/note |
| 3 | For continued projects, open the recorded project and chapter conversation, or search project list/recent conversations before creating a replacement | `CHATGPT_TARGET_RESOLVED` | Update `project.json.chatgpt` |
| 4 | Detect gate: login, payment, model limit, image limit, unavailable project UI | `CHATGPT_BLOCKED` if gated | Record blocker and required user action |
| 5 | Paste project setup and production packet into the project conversation | `PROJECT_CONTEXT_SAVED` when response confirms context or page shows submitted prompt | Save setup prompt and response |
| 6 | Submit calibration prompt if needed | `CALIBRATING_STYLE` then `BATCH_GENERATING` | Save calibration result |
| 7 | Submit image batch prompts | `BATCH_GENERATING` | Append prompt to `chatgpt-batches.md` |
| 8 | Review visible generated results | `BATCH_REVIEWING` | Update panels and registry |
| 9 | Regenerate failed panels | `BATCH_REGENERATING` | Record regeneration prompt, reason, result |
| 10 | Finish all panels | `COMPLETE` | Finalize registry and unresolved list |

### Standalone ChatGPT new image chat

Use this when the user asks for a normal ChatGPT web conversation outside a project:

| Step | Action | Evidence |
| --- | --- | --- |
| 1 | Claim an existing ChatGPT tab or open `https://chatgpt.com/` | ChatGPT home or normal conversation visible |
| 2 | Click `新聊天` | URL/title indicates a fresh normal chat, or empty input is visible |
| 3 | Click `生成图片` if visible | Image generation mode selected or attempted |
| 4 | If the user supplied/copied an image, focus the input and paste the clipboard image | Attachment/preview visible if the UI exposes it |
| 5 | Type the text prompt with `prepareChatGPTPrompt()` | Prompt visible in the rich text input |
| 6 | Submit with `submitPreparedPrompt(tab, 'chatgpt')` | Response begins |
| 7 | Wait with bounded image polling and download originals with the Tampermonkey helper | New original image IDs and local files recorded |
| 8 | Save the normal conversation URL/title in `project.json.chatgpt.conversations[]` | Future resume uses the same conversation |

### Standalone ChatGPT historical conversation

Use this when the user wants to continue an existing normal ChatGPT conversation:

| Step | Action | Evidence |
| --- | --- | --- |
| 1 | Read the recorded `conversation_url` from `project.json.chatgpt.conversations[]` | Conversation entry has `mode: "standalone"` or `target: "standalone"` |
| 2 | Claim an already-open matching tab or navigate to the URL | Same conversation URL/title visible |
| 3 | Paste clipboard image if requested, then type the continuation prompt | Existing history remains visible above the input |
| 4 | Submit and wait for text/image results | New response appears in the same historical conversation |
| 5 | Record new prompts, responses, image file IDs, downloads, and local assets | `chatgpt-batches.md`, `panels.md`, `registry.md`, `project.json` updated |

Never create a replacement standalone chat for continuation unless the recorded historical conversation is unavailable and the user approves the fork.

### Bounded image wait policy

Do not run a single 120+ second browser wait after submitting a ChatGPT image batch. The Chrome tool call can be externally cut off around 120 seconds, which loses local variables and forces expensive reconnect/requery work. Instead:

1. Capture a baseline original-image count before submitting the batch.
2. Submit the image prompt.
3. Poll in bounded chunks with `waitForChatGPTImageBatchChunk(tab, { baselineOriginalCount, expectedNewOriginals: 4, timeoutMs: 35000 })`.
4. If the chunk returns `complete: false`, record the interim count in the working notes and call the same helper again.
5. Stop as soon as `originalCount >= baselineOriginalCount + expectedNewOriginals`, the stop button is gone, and the count is stable for at least two polls.
6. Only then download with the Tampermonkey helper.

Recommended timing:

| Setting | Value | Reason |
| --- | --- | --- |
| Per-call wait chunk | 30-40 seconds | Stays below external tool timeout with margin |
| Poll interval | 3 seconds | Fast enough to catch 150-second completions without hammering the page |
| Evaluate timeout | 10 seconds | Avoids hanging on a busy ChatGPT DOM |
| Completion stability | 2 polls | Avoids starting downloads while images are still being added |

For a typical 150-second ChatGPT generation, this creates about 4-5 short polling calls instead of one doomed 180-240 second call plus recovery churn.

ChatGPT batch capture template:

````markdown
## Batch {batch_id}

- Site: ChatGPT
- Project: {project name}
- Conversation/page note: {visible URL/title/note}
- State before submit: `BATCH_GENERATING`
- Capture method: copy / visible excerpt / screenshot note / downloaded file

### Prompt sent

```text
{actual prompt}
```

### Response captured

```text
{actual response or faithful visible capture}
```

### Image results

| ID | Status | Asset path or recovery note | Issues | Next action |
| --- | --- | --- | --- | --- |
| CH01_P01_01 | accepted | {path or web recovery note} | none | done |
| CH01_P01_02 | rejected | {path or web recovery note} | {issue} | regenerate |
````

## Page Detection Heuristics

Use visible Chrome page state first. Typical signals:

| Site | Ready signal | Blocked signal |
| --- | --- | --- |
| DeepSeek | Chat input visible, send button available, prior messages visible | Login screen, captcha, network error, disabled input, account modal |
| ChatGPT | Chat input visible, project/sidebar visible, response area visible | Login screen, project creation unavailable, image limit message, payment/upgrade prompt |

If the site UI changes and no expected element is found, capture the visible state and set the appropriate blocked state. Do not keep clicking blindly.

## Recovery Notes

When an image cannot be downloaded:

```markdown
- Asset ID: CH01_P01_01
- Status: accepted
- Local path: unavailable
- Recovery note: ChatGPT project "{project}", conversation "{title/date}", batch "{batch_id}", image position "{position}", prompt ID "{prompt_id}"
- Reason no file path: web UI did not expose downloadable file or download was not available in current session
```

## ChatGPT original image download path

Prefer the bundled Tampermonkey helper:

```text
tools/chatgpt-original-image-downloader.user.js
```

Install it once in the user's Chrome profile. During ChatGPT image review:

| Step | Action | Evidence |
| --- | --- | --- |
| 1 | Confirm the helper panel "Story Creator Images" appears on the ChatGPT conversation page | Panel visible and image count is nonzero |
| 2 | Set the runtime prefix, for example `{chapter}_P01` | Prefix field matches the chapter/page being downloaded |
| 3 | Set `download subdir` at runtime when a staging folder is desired | Example: `story-creator/{project_slug}/{chapter}/images` |
| 4 | Prefer `Pick folder for dirs` once per page/session, choose the Chrome download root or another user-approved asset root, then use `Download range` | The helper uses File System Access API to create `download subdir` folders and write original PNG files directly |
| 5 | Locate Chrome's configured download directory from profile Preferences or user setting | Example: `/Volumes/13759427003/下载` |
| 6 | Move downloaded files to `chapters/chXX/images/`, unless the configured subdir is already the intended staging folder | Files named as `CH02_P01_01_original.png`, etc. |
| 7 | Verify file type, dimensions, size, and hash | `file` reports original dimensions such as `1448 x 1086` |
| 8 | Update `panels.md`, `chatgpt-batches.md`, `registry.md`, and `state.json` | Local paths recorded as accepted originals |

Do not use browser screenshots as originals. Screenshots are evidence only. If the helper cannot download all images, copy the helper's URL list and mark missing files as `original-download-pending` with file IDs and natural dimensions.

`download subdir` must be a relative path. The browser will not allow a userscript to write to an arbitrary absolute filesystem path without explicit user directory permission. The value is not fixed in the script; Codex should compute and set it for each run from `project.json.project_slug`, the current chapter, and the user's asset organization policy. The standard staging pattern is:

```text
{chrome_download_dir}/story-creator/{project_slug}/{chapter}/images/
```

Then Codex can verify and move files into the user-specified asset directory, or treat that folder as a download staging area when it already matches the user's organization.

If `Pick folder for dirs` was selected and permission is granted, the helper writes through File System Access API and creates each folder segment from `download subdir`. If no folder is selected, the helper falls back to `GM_download`; Chrome/Tampermonkey may flatten slashes into underscores in that fallback path, so treat it as a compatibility fallback rather than the preferred directory-preserving path.

Do not trust values left in the helper UI from a previous chapter. Before every download action, explicitly set:

```text
prefix = {chapter}_P{page}
download subdir = story-creator/{project_slug}/{chapter}/images
start = {first_original_ordinal}
count = {panel_count}
```

When automation is blocked:

```markdown
- Blocked state: `CHATGPT_BLOCKED`
- Site: ChatGPT
- Visible blocker: {login/payment/captcha/rate limit/project UI unavailable}
- User action needed: {specific action}
- Last completed file update: {file}
- Resume from: {state}
```
