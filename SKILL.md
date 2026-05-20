---
name: story-creator
description: >-
  Create or continue novels, comics, manhua, manga, webtoon chapters, story bibles,
  character sheets, chapter outlines, panel scripts, and batch comic image prompts
  by coordinating Codex with the Chrome plugin, the user's logged-in Chrome tabs,
  DeepSeek web chat for writing, and ChatGPT web/project image production. Use when
  the user wants any of these modes: independent DeepSeek creative conversation and
  result capture; independent ChatGPT image generation in a normal chat or project
  chat; or the full DeepSeek-to-ChatGPT novel/comic production chain with real browser
  actions, original image downloads, state files, asset registry, and consistency
  controls for characters, style, panels, and batch prompts.
---

# Story Creator

## Overview

Use this skill to run a browser-assisted creative pipeline for novels and comics: create or resume the same DeepSeek conversation for the same creative project, save and review real DeepSeek outputs, organize accepted outputs into either a ChatGPT project conversation or a standalone ChatGPT conversation, batch-produce chapter comic images from consistent prompts, save real ChatGPT project/image results, and record every reusable asset in the user-specified asset directory.

Keep the user in the loop before actions that require login, paid credits, project creation, or bulk image generation. Use the Chrome plugin for the DeepSeek to ChatGPT chain so Codex can work with the user's real Chrome profile, cookies, logged-in sessions, and existing tabs. Do not implement this workflow with the Codex in-app Browser plugin, standalone Playwright scripts, shell-driven browser automation, or a separate external browser controller. Always ask for or confirm the asset directory before production if the user has not provided one.

## Capability Modes

Select one mode from the user's request, then create/update the same tracking files in the user-specified asset directory. If the user does not specify a mode, default to `full-chain` for novel/comic chapter production and `chatgpt-image-only` for image-only requests.

| Mode | Use when | Browser target | Required outputs |
| --- | --- | --- | --- |
| `deepseek-only` | The user wants only story ideation, outline, prose, revision, worldbuilding, or script discussion in DeepSeek | DeepSeek web chat, always new expert-mode chat for a new work and same recorded chat for continuation | `state.json`, `project.json`, `registry.md`, `chapters/chXX/deepseek-rounds.md`, accepted `deepseek-result.md` |
| `chatgpt-image-only` | The user already has prompts/story material and wants ChatGPT to generate images without DeepSeek | ChatGPT normal standalone chat or ChatGPT project chat, chosen at runtime | `state.json`, `project.json`, `registry.md`, `chapters/chXX/chatgpt-batches.md`, verified original images |
| `full-chain` | The user wants the complete novel/comic workflow from creative discussion to production packet to image generation | DeepSeek first, then ChatGPT project or standalone image conversation | All DeepSeek files, `production-packet.md`, ChatGPT setup/batches, images, registry |

Mode rules:

- `deepseek-only` must not open ChatGPT unless the user asks to convert the result into images.
- `chatgpt-image-only` must not open DeepSeek unless the image prompt needs missing story/continuity development and the user approves that expansion.
- `full-chain` must preserve the DeepSeek conversation URL and ChatGPT project/conversation URL in `project.json` so the next run resumes the same creative context.
- All modes use the same asset registry and state machine discipline; an independent run is still a real tracked production run, not an ad hoc browser action.

## Workflow

1. Clarify the creative target and initialize tracking.
   - Determine mode: `deepseek-only`, `chatgpt-image-only`, or `full-chain`.
   - Identify format: novel, comic, manga, manhua, webtoon, storyboard, or image-only chapter.
   - Identify genre, audience, language, tone, image style, chapter length, panel count, and whether NSFW or sensitive topics are excluded.
   - Identify whether this is a new creative project or a continuation of an existing project.
   - Identify the canonical project name and chapter/episode identifier.
   - Identify the asset directory for this project. If missing, ask the user to specify it before generating or organizing assets.
   - Create or update `project.json`, `state.json`, `registry.md`, and the chapter folder in the asset directory.
   - Ask only for missing constraints that materially affect production.

2. Open or claim DeepSeek with Chrome.
   - Skip this phase only for `chatgpt-image-only`.
   - If this is a new creative project, use the Chrome plugin to open DeepSeek, start a new conversation, select expert mode, then submit the creative prompt.
   - If this is a continuation, resume the DeepSeek conversation recorded in `project.json`; only start a new DeepSeek conversation when the recorded one is missing or explicitly superseded.
   - If login, captcha, payment, or account selection appears, pause and ask the user to handle it.
   - Use DeepSeek for ideation, worldbuilding, chapter outline, prose draft, character conflict, dialogue, and scene beats.
   - Capture the real DeepSeek prompt/response for every round into `chapters/chXX/deepseek-rounds.md`.
   - Review whether the DeepSeek result satisfies the project brief. If not, continue discussing in the same DeepSeek conversation until accepted or blocked.
   - Save the accepted DeepSeek result into `chapters/chXX/deepseek-result.md`.
   - Mark DeepSeek output as `accepted`, `needs_revision`, or `blocked` in `state.json`, and record the conversation URL/title in `project.json`.

3. Convert writing into a comic production packet.
   - Skip this phase only for `deepseek-only`, unless the user asks for a visual production packet without image generation.
   - Produce a chapter brief, continuity bible, character sheet, location sheet, visual style sheet, panel list, image prompt list, and negative prompt rules.
   - Preserve names, costumes, body traits, props, color palette, era, location geography, and emotional continuity.
   - For long chapters, split into image batches that fit one ChatGPT conversation without losing consistency.
   - Initialize or update the asset registry in the user-specified asset directory.
   - Save the production packet into `chapters/chXX/production-packet.md`; do not proceed to image generation without this file or equivalent recorded content.

4. Open or claim ChatGPT with Chrome and create the project.
   - Skip this phase for `deepseek-only`.
   - Decide the ChatGPT target at runtime: `project` for project-scoped continuity, or `standalone` for an independent normal ChatGPT conversation.
   - If target is `project` and this is a new creative project, create a ChatGPT project named after the canonical project name, then create the first production conversation inside that project.
   - If target is `project` and this is a continuation, use the ChatGPT project and conversation recorded in `project.json`; if missing, search the ChatGPT project list and recent conversations before creating a replacement.
   - If target is `standalone` and this is a new image scene, click ChatGPT `新聊天`, select `生成图片`, then submit the image prompt in that new normal conversation.
   - If target is `standalone` and this is a continuation, open the recorded normal ChatGPT conversation URL and continue in the same historical conversation.
   - Add the production packet to the project context or current conversation as appropriate.
   - If project creation or image generation requires account actions, ask the user to complete them.
   - Save the real ChatGPT target mode, project name if any, project URL/note if any, conversation URL/title, setup prompt, and response into `chapters/chXX/chatgpt-project.md` and `project.json`.

5. Generate chapter images in one conversation when feasible.
   - Start with a style calibration image or a 2-4 panel pilot if consistency risk is high.
   - Then submit batch prompts for the chapter, grouped by scene or page.
   - After each batch, inspect results for character drift, costume drift, missing props, wrong camera angle, text artifacts, and continuity breaks.
   - Revise prompts and regenerate only failed images when possible.
   - For ChatGPT original image downloads, prefer the bundled Tampermonkey helper `tools/chatgpt-original-image-downloader.user.js`. It runs inside the ChatGPT page, adds a small "Story Creator Images" panel, and downloads original `backend-api/estuary/content` images with deterministic filenames.
   - Decide the helper's `prefix` and `download subdir` at runtime from the current `project.json`, chapter ID, and asset directory policy. Use `download subdir` only as a relative staging folder under Chrome's default download directory, for example `story-creator/{project_slug}/{chapter}/images`. Browser security does not allow an arbitrary absolute path here.
   - After triggering downloads, monitor the user's actual Chrome download directory or the configured subdirectory, then move or verify originals into `chapters/chXX/images/` as needed.
   - Record every accepted, rejected, regenerated, or pending asset in the asset registry.
   - Save each real ChatGPT batch prompt and response into `chapters/chXX/chatgpt-batches.md`.

6. Deliver usable outputs.
   - Provide a concise status summary: story source, chapter range, prompt batches, generated image count, failures, and next batch.
   - When useful, provide a table mapping chapter beat to image prompt and generated result.
   - Include the asset directory path and the updated registry files in the final summary.
   - Do not claim images were generated unless the browser session confirms it.

## Chrome Plugin Implementation

Use the Chrome plugin as the execution surface for the full DeepSeek to ChatGPT chain. When starting browser work, load and follow the Chrome plugin skill, connect to the user's Chrome browser, list open tabs, claim the matching DeepSeek and ChatGPT tabs, and keep the session recoverable. For repeated browser operations, import `scripts/chrome-story-chain.mjs` in the Chrome plugin runtime and use its helper functions instead of rediscovering inputs and result locations manually.

### Required Chrome action chain

| Phase | Chrome action | Success evidence | Failure handling |
| --- | --- | --- | --- |
| Chrome connect | Connect to the Chrome plugin and list user tabs | Open tabs include the user's Chrome profile pages | If extension communication fails, follow Chrome plugin repair guidance |
| DeepSeek claim/open | Claim the existing DeepSeek tab, or open DeepSeek web chat if none exists | Page shows chat input or existing conversation | If login/captcha/account gate appears, set state `DEEPSEEK_BLOCKED` |
| DeepSeek prompt | Paste the generated writing prompt into the visible chat input and submit | Prompt appears in the conversation and response begins/finishes | If input cannot be found, capture screenshot/visible state and set blocker |
| DeepSeek capture | Copy or faithfully capture the returned writing result | `deepseek-result.md` contains prompt and actual response | If copy is blocked, record visible excerpt plus browser context |
| Packet build | Convert the captured result into comic production packet outside the browser | `production-packet.md` saved | If DeepSeek result is incomplete, return to `DEEPSEEK_REVISING` |
| ChatGPT claim/open | Claim the existing ChatGPT tab, or open ChatGPT if none exists | ChatGPT page or project page is visible | If login/payment/rate limit appears, set state `CHATGPT_BLOCKED` |
| Project create/open | Create or open the requested project | Project name and URL/note recorded | If project creation is unavailable, use current chat and record the limitation |
| Standalone new chat | Click `新聊天`, select `生成图片`, and prepare a normal ChatGPT image conversation | Normal chat URL/title recorded, image mode selected or attempted | If image mode is unavailable, record blocker or proceed with prompt requesting image generation |
| Standalone history | Open the recorded normal ChatGPT conversation URL and continue there | Same historical conversation URL remains active | If missing, search recent conversations before creating a replacement |
| Project setup | Paste project setup plus production packet into ChatGPT and submit | `chatgpt-project.md` records setup prompt and response | If context is too large, split into story bible then chapter packet |
| Image batches | Paste numbered image batch prompts and submit | Batch response/images visible | Record each result, then review before next batch |
| Result capture | Save accepted/rejected/pending/regenerated status | `chatgpt-batches.md`, `panels.md`, and `registry.md` updated | Use the Tampermonkey helper for original downloads; if images still cannot be downloaded, record web recovery notes |

### Standard automation helpers

Use `scripts/chrome-story-chain.mjs` for standard repetitive browser work:

| Helper | Purpose |
| --- | --- |
| `claimStoryTabs(browser)` | Find and claim existing DeepSeek and ChatGPT Chrome tabs, opening missing tabs only when needed |
| `detectStoryPage(tab, site)` | Detect page title, URL, blockers, controls, and readiness |
| `resolveInputLocator(tab, site)` | Return the standard input locator for DeepSeek or ChatGPT |
| `preparePrompt(tab, site, prompt)` | Fill the correct input without submitting |
| `submitPreparedPrompt(tab, site)` | Submit an already-filled prompt |
| `prepareChatGPTPrompt(tab, prompt)` | Clear and type into ChatGPT's rich text input reliably |
| `pasteClipboardIntoChatGPT(tab)` | Paste the current clipboard into the ChatGPT input, including a user-copied image when present |
| `captureConversationText(tab, options)` | Capture stable page text and metadata for result files |
| `getStandardSelectors(site)` | Return the selector contract for inputs, new chat/project entry, and result capture |
| `buildProjectManifest(input)` | Create a standard `project.json` shape for new or resumed projects |
| `findStoryTabs(browser, manifest)` | Find existing Chrome tabs that match recorded DeepSeek/ChatGPT project URLs before opening new ones |
| `startDeepSeekConversation(tab)` | Click the standard DeepSeek new conversation control |
| `ensureDeepSeekExpertMode(tab)` | Select or verify DeepSeek expert mode |
| `openChatGPTProjectEntry(tab)` | Open the standard ChatGPT project entry |
| `startChatGPTStandaloneImageConversation(browser)` | Open normal ChatGPT, start a new chat, and select image generation |
| `openChatGPTStandaloneHistory(browser, conversationUrl)` | Resume a recorded normal ChatGPT historical conversation |
| `captureProjectIdentity(tab, site)` | Capture URL/title identity for `project.json` |

Always confirm with the user immediately before submitting a nontrivial creative prompt to DeepSeek, creating/opening a ChatGPT project, or sending image-generation batches.

### Chrome operating rules

- Operate through the Chrome plugin only. It is acceptable for the Chrome plugin internals to expose page selectors or page snapshots; do not create a separate Playwright project or script.
- Prefer claiming the user's already-open Chrome tabs through `openTabs()` and `claimTab()` so logged-in sessions and project context are preserved.
- Before every submit action, verify the visible page state: target site, input area, and whether the user must act.
- For standalone ChatGPT scenes, record whether the conversation was created with `新聊天` or resumed from a historical URL. Same story work must continue in the recorded conversation unless the user explicitly requests a new chat.
- For prompts that include a reference image from the clipboard, focus the ChatGPT input, run `pasteClipboardIntoChatGPT()`, verify the attachment/preview is visible when possible, then type or submit the text prompt.
- After every submit action, wait for completion by observing visible response completion, disabled/enabled send button state, or stable page content.
- For ChatGPT image generation, never use one long browser wait that exceeds 120 seconds. Capture the original-image baseline before submitting, then poll in 30-40 second chunks with `waitForChatGPTImageBatchChunk()` until the original count increases by the expected batch size and remains stable.
- Do not send login credentials, solve captchas, bypass payment gates, or consume large paid image credits without user confirmation.
- Use screenshots or visible page notes as evidence when text copying or image downloading is unavailable.
- Do not mark a ChatGPT image as an original local asset unless a real image file exists locally and `file` or image metadata confirms original dimensions. Browser screenshots and thumbnails must be marked as evidence only.
- Keep state updates and asset registry writes synchronized with browser progress. If the browser is interrupted, the last recorded state must tell the next Codex run exactly where to resume.

### Resume behavior

When resuming from an existing asset directory:

1. Read `state.json`.
2. Read `project.json`.
3. Read the latest chapter files relevant to the current state.
4. Reconnect to Chrome, list open tabs, and claim the tabs matching `project.json.deepseek.conversation_url`, `project.json.chatgpt.project_url`, or recorded ChatGPT conversation URLs.
5. If a recorded tab is not open, navigate to the recorded URL before creating a new conversation/project.
6. Use the state machine to continue from the first incomplete state.
7. Never repeat a generation batch that is already marked `accepted` unless the user asks for regeneration.

## Asset Registry

Use the asset directory specified by the user at runtime. Do not assume the skill's own `assets/` folder is the project asset directory.

Recommended structure inside the user-specified directory:

```text
{asset_dir}/
  project.json
  state.json
  registry.md
  story-bible.md
  characters/
  locations/
  chapters/
    ch01/
      prompts.md
      panels.md
      images/
      rejected/
```

Maintain `project.json` as the source of truth for cross-session browser identity, and `registry.md` as the source of truth for creative assets. Record:

- Project title, chapter, date, source writing session, and ChatGPT project name.
- Character assets: name, stable visual traits, outfit, reference image path or browser result note, prompt anchors, first-used chapter.
- Location assets: name, geography, lighting, recurring props, reference image path or browser result note.
- Chapter assets: panel ID, prompt, generation status, accepted image filename/path when available, rejected image filename/path when available, regeneration notes.
- Style assets: aspect ratio, line style, color palette, rendering style, negative prompt rules.

When the web UI does not expose a downloadable file path, still record the generated image ID/visible label, browser context, prompt ID, and status so the asset can be recovered or re-generated later.

### ChatGPT original image downloader helper

Install `tools/chatgpt-original-image-downloader.user.js` in Tampermonkey once for the Chrome profile used by Codex. On `https://chatgpt.com/*`, it adds a small fixed panel named "Story Creator Images" with:

| Control | Purpose |
| --- | --- |
| `prefix` | Runtime file prefix such as `{chapter}_P01`; output files become `{chapter}_P01_01_original.png`, etc. Codex should set this before each download batch. |
| `download subdir` | Runtime relative folder under Chrome's default download directory, such as `story-creator/{project_slug}/{chapter}/images`. Do not enter an absolute path. |
| `start` / `count` + `Download range` | Download a specific ordinal range from the visible original-image list, useful when old chapter images or later test images are also present. |
| `Download latest 4` | Download the latest four unique original ChatGPT image URLs visible in the conversation. |
| `Download all` | Download every unique original ChatGPT image URL visible in the conversation. |
| `Pick folder for dirs` | Select a user-approved parent folder; after that, the helper writes files through File System Access API and creates the `download subdir` folder hierarchy. |
| `Copy list` | Copy filename, file ID, dimensions, and URL as tab-separated text for registry recovery. |
| `Refresh` | Recount original images currently visible in the page. |

The helper stores the last-used values in browser local storage only as convenience. Treat them as stale defaults: every automated run must set `prefix`, `download subdir`, `start`, and `count` explicitly before clicking a download button. Prefer `Pick folder for dirs` when the user wants real folders created. Without that folder permission, the helper falls back to browser download behavior and Chrome/Tampermonkey may flatten path separators. After using the helper, verify the actual saved file path. Move only verified image files into the asset directory unless the selected folder and `download subdir` already point to the agreed asset location. Verification must include file type and dimensions, for example `PNG image data, 1448 x 1086`.

## Completion State Machine

Maintain `state.json` in the user-specified asset directory. Treat it as the operational state machine for the project, not as decorative metadata.

```mermaid
stateDiagram-v2
  [*] --> NEEDS_ASSET_DIR
  NEEDS_ASSET_DIR --> INITIALIZED: asset_dir confirmed and tracking files created
  INITIALIZED --> PROJECT_RESOLVED: project.json loaded or created
  PROJECT_RESOLVED --> DEEPSEEK_CONVERSATION_READY: mode deepseek-only or full-chain
  PROJECT_RESOLVED --> CHATGPT_TARGET_RESOLVED: mode chatgpt-image-only
  DEEPSEEK_CONVERSATION_READY --> DEEPSEEK_OPENED: DeepSeek input ready
  DEEPSEEK_OPENED --> DEEPSEEK_BLOCKED: login/captcha/payment/user action required
  DEEPSEEK_BLOCKED --> DEEPSEEK_OPENED: user completes action
  DEEPSEEK_OPENED --> DEEPSEEK_DRAFTED: prompt submitted and response received
  DEEPSEEK_DRAFTED --> DEEPSEEK_REVISING: draft incomplete or user requests changes
  DEEPSEEK_REVISING --> DEEPSEEK_DRAFTED: revised response received
  DEEPSEEK_DRAFTED --> COMPLETE: mode deepseek-only and result accepted
  DEEPSEEK_DRAFTED --> PACKET_READY: deepseek-result.md accepted and production-packet.md saved
  PACKET_READY --> CHATGPT_TARGET_RESOLVED: existing project/conversation resumed or new target created
  CHATGPT_TARGET_RESOLVED --> CHATGPT_TARGET_OPENED: ChatGPT project or standalone conversation ready
  CHATGPT_TARGET_OPENED --> CHATGPT_BLOCKED: login/payment/project/image limit/user action required
  CHATGPT_BLOCKED --> CHATGPT_TARGET_OPENED: user completes action
  CHATGPT_TARGET_OPENED --> PROJECT_CONTEXT_SAVED: project setup prompt and response recorded
  CHATGPT_TARGET_OPENED --> BATCH_GENERATING: chatgpt-image-only can submit image prompt directly
  PROJECT_CONTEXT_SAVED --> CALIBRATING_STYLE: calibration prompt submitted
  CALIBRATING_STYLE --> BATCH_GENERATING: style accepted or calibration skipped
  BATCH_GENERATING --> BATCH_REVIEWING: batch response/images visible
  BATCH_REVIEWING --> BATCH_REGENERATING: failed panels found
  BATCH_REGENERATING --> BATCH_REVIEWING: regenerated results visible
  BATCH_REVIEWING --> BATCH_GENERATING: more prompts remain
  BATCH_REVIEWING --> COMPLETE: all required panels accepted or explicitly marked unresolved
  COMPLETE --> [*]
```

Use these states exactly unless there is a strong reason to add a project-specific state:

| State | Entry condition | Required recorded output |
| --- | --- | --- |
| `NEEDS_ASSET_DIR` | No asset directory has been confirmed | User-facing request for directory |
| `INITIALIZED` | Asset directory exists or user confirmed it | `project.json`, `state.json`, `registry.md`, chapter folder |
| `PROJECT_RESOLVED` | New/resume mode and canonical project identity are known | `project.json` with `mode`, `project_name`, `project_slug` |
| `DEEPSEEK_CONVERSATION_READY` | Existing DeepSeek conversation is resumed or a new expert-mode conversation is ready | `project.json.deepseek`, `chapters/chXX/deepseek-rounds.md` initialized |
| `DEEPSEEK_OPENED` | DeepSeek web chat is open | Browser note with page status |
| `DEEPSEEK_BLOCKED` | DeepSeek needs login/captcha/payment/user action | Blocker note and next user action |
| `DEEPSEEK_DRAFTED` | DeepSeek returned usable story content | `chapters/chXX/deepseek-result.md` |
| `DEEPSEEK_REVISING` | DeepSeek result needs another pass | Revision prompt and reason |
| `PACKET_READY` | Production packet is saved | `chapters/chXX/production-packet.md` |
| `CHATGPT_TARGET_RESOLVED` | Existing ChatGPT project/conversation is resumed or a new target is created | `project.json.chatgpt`, `chapters/chXX/chatgpt-project.md` initialized when project mode is used |
| `CHATGPT_TARGET_OPENED` | ChatGPT project page or standalone conversation is open | Target mode, project name if any, visible URL/title |
| `CHATGPT_BLOCKED` | ChatGPT needs login/payment/limit/user action | Blocker note and next user action |
| `PROJECT_CONTEXT_SAVED` | Project setup was submitted and response recorded | `chapters/chXX/chatgpt-project.md` |
| `CALIBRATING_STYLE` | Calibration image/prompt is being tested | Calibration prompt/result entry |
| `BATCH_GENERATING` | A batch prompt has been submitted | Batch prompt entry |
| `BATCH_REVIEWING` | Batch results are visible | Accepted/rejected/pending records |
| `BATCH_REGENERATING` | Failed panels are being regenerated | Regeneration prompt and reason |
| `COMPLETE` | All required outputs are accepted or explicitly unresolved | Final registry, status summary, unresolved list |

Minimum `state.json` shape:

```json
{
  "project": "Story title",
  "project_slug": "story-title",
  "mode": "new|resume",
  "capability_mode": "deepseek-only|chatgpt-image-only|full-chain",
  "chapter": "ch01",
  "asset_dir": "/absolute/path/provided/by/user",
  "state": "INITIALIZED",
  "project_file": "project.json",
  "deepseek": {
    "status": "pending",
    "conversation_url": "",
    "conversation_title": "",
    "expert_mode": false,
    "rounds_file": "chapters/ch01/deepseek-rounds.md",
    "result_file": "chapters/ch01/deepseek-result.md"
  },
  "chatgpt": {
    "status": "pending",
    "mode": "project|standalone",
    "project_name": "",
    "project_url": "",
    "conversation_url": "",
    "conversation_title": "",
    "project_file": "chapters/ch01/chatgpt-project.md"
  },
  "batches": [],
  "unresolved": []
}
```

Update `state.json` whenever moving between states. If a browser action fails or is blocked, record the blocker immediately instead of continuing from memory.

## DeepSeek Prompt Pattern

Use DeepSeek for text-heavy creative development. Keep prompts explicit and production-oriented:

```text
你是资深小说家、漫画编剧和分镜导演。请基于以下设定创作第{chapter}章：

作品类型：{novel/comic/webtoon}
题材与受众：{genre/audience}
核心卖点：{hook}
已有设定：{characters/world/previous chapter}
本章目标：{plot goal}
篇幅：{word count or panels}
输出：
1. 本章一句话梗概
2. 主要冲突和情绪曲线
3. 场景分段
4. 详细正文或漫画脚本
5. 可转为图像的分镜清单
6. 角色、服装、场景、道具的连续性备注
```

## ChatGPT Project Pattern

When entering ChatGPT, give it a compact project instruction before image prompts:

```text
你是这个漫画项目的视觉导演。请严格保持以下连续性：
- 角色外观、服装、年龄、发型、体型、标志性道具不可漂移。
- 画风、镜头语言、色彩、时代背景和场景地理保持一致。
- 每张图只画指定画面，不添加多余文字、水印、边框或气泡文字，除非我明确要求。
- 如果批量生成，请按编号逐张生成，并在完成后报告失败或不确定项。

项目资料如下：
{production packet}
```

## Quality Rules

- Separate story writing from visual prompting. Do not send raw prose as an image prompt without converting it to visual details.
- Record assets as part of the creative workflow, not as a cleanup step. Update the registry after each batch while browser context is still fresh.
- Record real external results from DeepSeek and ChatGPT. Do not replace them with summaries unless the web UI prevents copying; if copying is blocked, record a faithful visible excerpt plus browser context and explain the limitation.
- For each image prompt, include subject, action, setting, mood, camera, composition, lighting, style, continuity anchors, and exclusions.
- Avoid asking the image model to render long readable dialogue. Keep dialogue for captions or post-production unless the user requires text in image.
- Use numbered assets: `CH01_P01_01`, `CH01_P01_02`, etc.
- For batch work, keep each prompt self-contained enough that ChatGPT can generate it without relying on hidden previous context.
- Respect platform policies and user safety constraints. If the story involves minors, sexuality, graphic violence, public figures, or copyrighted styles/characters, adapt prompts to allowed, original, non-infringing alternatives.

## Reference

For detailed templates, batch tables, Chrome action procedures, and inspection checklists, read `references/chapter-production.md` when preparing a full chapter or multi-image batch. Read `references/project-flow.md` for the project-level new/resume workflow. Read `references/chrome-chain.md` before executing the DeepSeek to ChatGPT web automation chain. Use `scripts/chrome-story-chain.mjs` when automating standard Chrome operations.
