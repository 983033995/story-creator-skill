# Chapter Production Reference

Use this reference when a user wants a full chapter, a batch of comic images, or a repeatable DeepSeek-to-ChatGPT production process.

## Asset Directory

The user specifies the asset directory at runtime. Treat that directory as the durable project memory for all story, prompt, image, and continuity assets.

Create or update these files when useful:

| Path | Purpose |
| --- | --- |
| `project.json` | Canonical project identity, DeepSeek conversation URL, ChatGPT project URL/name, and resume policy |
| `state.json` | Real workflow state machine and blocker tracking |
| `registry.md` | Master index of all accepted, rejected, pending, and regenerated assets |
| `story-bible.md` | Canon, worldbuilding, timeline, tone, and continuity rules |
| `characters/{character-name}.md` | Stable visual traits, personality, outfit, props, prompt anchors, reference notes |
| `locations/{location-name}.md` | Geography, lighting, recurring props, camera references |
| `chapters/chXX/deepseek-rounds.md` | Every DeepSeek prompt/response/revision round in the same project conversation |
| `chapters/chXX/deepseek-result.md` | Real DeepSeek prompt, response, revisions, and accepted story result |
| `chapters/chXX/production-packet.md` | Adapted comic production packet derived from DeepSeek output |
| `chapters/chXX/chatgpt-project.md` | Real ChatGPT project setup prompt, project response, URL/note, and project state |
| `chapters/chXX/chatgpt-batches.md` | Real ChatGPT image batch prompts, responses, result notes, and regeneration history |
| `chapters/chXX/prompts.md` | Final image prompts and regeneration prompts |
| `chapters/chXX/panels.md` | Panel table, scene beats, accepted/rejected status |
| `chapters/chXX/images/` | Accepted image files when available |
| `chapters/chXX/rejected/` | Rejected or drifted image files when available |

If the Chrome plugin workflow does not provide local files, record a retrievable note instead of a path: web app, project name, conversation date, prompt ID, visible image label, and generation status.

For the actual DeepSeek to ChatGPT web operation sequence, read `chrome-chain.md` before opening either site.

## Real Result Capture Rules

Capture actual external outputs, not invented summaries:

| Source | Must capture | File |
| --- | --- | --- |
| DeepSeek | User prompt, DeepSeek answer, revisions, accepted version, visible chat title/date if available | `chapters/chXX/deepseek-result.md` |
| ChatGPT project | Project name, visible URL or browser note, setup prompt, project response, project instructions used | `chapters/chXX/chatgpt-project.md` |
| ChatGPT image batch | Batch prompt, response text, generated image count, accepted/rejected status, image path or retrievable web note | `chapters/chXX/chatgpt-batches.md` |
| Image asset | Prompt ID, visual result status, local file path if available, web recovery note if no file path exists | `registry.md` and `panels.md` |

If copy/paste is unavailable in the web UI, record a faithful visible excerpt and browser context:

```markdown
Copy limitation: {reason}
Visible excerpt: "{short faithful excerpt}"
Browser context: {web app, project/conversation title, date, visible prompt ID or image label}
Recovery action: {how to find or regenerate it}
```

## Completion Gates

Do not mark the chapter `COMPLETE` until every gate is true or explicitly unresolved:

| Gate | Required evidence |
| --- | --- |
| Asset directory confirmed | Absolute path in `state.json` |
| Project identity recorded | `project.json` contains project name, mode, DeepSeek conversation identity, and ChatGPT project/conversation identity when known |
| DeepSeek same-conversation rule followed | `deepseek-rounds.md` shows all revision rounds happened in the same recorded DeepSeek conversation |
| DeepSeek result captured | `deepseek-result.md` contains prompt and response |
| Production packet created | `production-packet.md` contains story brief, visual bible, panel list, prompt list |
| Chrome chain followed | `chrome-chain.md` procedure was used through the Chrome plugin and user Chrome tabs, not the Codex in-app Browser plugin or standalone Playwright scripts |
| ChatGPT project captured | `chatgpt-project.md` contains project setup and response |
| Batch outputs captured | `chatgpt-batches.md` contains each submitted batch and observed result |
| Registry updated | `registry.md` includes every accepted/rejected/pending/regenerated asset |
| Panel status closed | Every panel in `panels.md` is `accepted`, `rejected`, `pending`, or `unresolved` with reason |
| Final state written | `state.json` state is `COMPLETE` or a blocker state with unresolved list |

## Production Packet

Prepare this packet before entering ChatGPT project image generation:

| Section | Required content |
| --- | --- |
| Story identity | Title, genre, audience, language, chapter number, chapter theme |
| Visual identity | Art direction, aspect ratio, color palette, line style, rendering level, mood |
| Character bible | Name, role, age range, body type, face, hair, outfit, props, personality, forbidden changes |
| Location bible | Scene geography, time of day, weather, recurring props, lighting rules |
| Chapter beats | Beat number, scene purpose, emotion, plot reveal, transition |
| Panel plan | Page/panel ID, shot type, action, expression, camera, composition |
| Prompt batch | One self-contained image prompt per generated image |
| Negative rules | No extra text, no watermark, no random costume changes, no extra characters unless specified |
| Asset registry | User-specified asset directory, registry paths, accepted reference anchors |

## Panel Table Template

| ID | Beat | Visual prompt core | Camera | Continuity anchors | Asset path or note | Status |
| --- | --- | --- | --- | --- | --- | --- |
| CH01_P01_01 | Opening | Protagonist stands before the closed train station at dawn | Wide establishing shot | Red scarf, brass suitcase, wet pavement | `chapters/ch01/images/CH01_P01_01.png` or web note | pending |
| CH01_P01_02 | Conflict | Rival blocks the gate and raises an old silver key | Medium low angle | Rival black coat, silver key, same station gate | `chapters/ch01/images/CH01_P01_02.png` or web note | pending |

## Image Prompt Formula

```text
{ID}. Create a {format/aspect ratio} comic panel in {visual style}.
Subject: {character identity with stable traits}.
Action: {specific visible action}.
Setting: {location, era, time, weather}.
Composition: {shot size, angle, foreground/background, focal point}.
Emotion: {facial expression and body language}.
Lighting and color: {palette and light source}.
Continuity anchors: {costume, props, injuries, spatial relationship}.
Exclude: readable text, speech bubbles, watermark, logo, extra fingers, random new characters, costume changes.
```

## Batch Strategy

| Chapter size | Recommended batch |
| --- | --- |
| 4-8 images | One calibration prompt, then one full batch |
| 9-20 images | Batch by scene, usually 3-6 images each |
| 21+ images | Create chapter bible first, then page batches; summarize accepted results after every batch |

Before a large batch, generate one calibration image for the protagonist and one for the main setting. Use the accepted visual traits as anchors in later prompts.

After every batch, update `registry.md`, `chapters/chXX/prompts.md`, and `chapters/chXX/panels.md` before continuing to the next batch.

## DeepSeek Writing Tasks

Ask DeepSeek for these outputs in order:

1. Story premise and chapter objective.
2. Character conflict and emotional arc.
3. Chapter outline by scene.
4. Full prose draft or comic script.
5. Panel-by-panel adaptation.
6. Continuity notes and visual anchors.
7. Cliffhanger or next-chapter hook.

## DeepSeek Result Template

````markdown
# DeepSeek Result - CH01

- State before request: `DEEPSEEK_OPENED`
- DeepSeek chat title/date: {visible title/date or browser note}
- User prompt:

```text
{actual prompt sent to DeepSeek}
```

## DeepSeek response

```text
{actual DeepSeek response or faithful captured content}
```

## Revisions

| Round | Reason | Prompt | Result status |
| --- | --- | --- | --- |
| 1 | {reason} | {revision prompt or file reference} | accepted/needs_revision |

## Accepted story output

{accepted outline/prose/script/panel content}
````

## ChatGPT Project Setup Message

```text
这是一个连续漫画项目。你将根据我提供的章节资料批量生成漫画图。

固定要求：
- 保持角色、服装、道具、地点、色彩和镜头语言连续。
- 每次只根据当前编号生成对应图像。
- 不添加对话框、字幕、水印、Logo、页码或无关文字，除非编号说明要求。
- 如果某张图无法准确生成，请说明原因并等待我修改提示词。

我会先提供项目资料，然后提供按编号排列的图像提示词。
```

## ChatGPT Project Result Template

````markdown
# ChatGPT Project - CH01

- State before request: `CHATGPT_PROJECT_OPENED`
- Project name: {actual project name}
- Project URL or browser note: {visible URL or note}
- Setup prompt file/source: `chapters/ch01/production-packet.md`

## Setup prompt sent

```text
{actual setup prompt}
```

## ChatGPT response

```text
{actual response or faithful captured content}
```

## Project status

- Context accepted: yes/no/uncertain
- Blockers: none/{login/payment/limit/other}
- Next state: `PROJECT_CONTEXT_SAVED`
````

## ChatGPT Batch Result Template

````markdown
## Batch {batch_id}

- State before request: `BATCH_GENERATING`
- Prompt IDs: CH01_P01_01-CH01_P01_04
- Submitted at: {date/time if available}

### Prompt sent

```text
{actual batch prompt}
```

### ChatGPT response / visible result

```text
{actual response or faithful visible notes}
```

### Result table

| ID | Result | Asset path or web note | Issues | Next action |
| --- | --- | --- | --- | --- |
| CH01_P01_01 | accepted | `images/CH01_P01_01.png` or web note | none | done |
| CH01_P01_02 | rejected | `rejected/CH01_P01_02_v1.png` or web note | costume drift | regenerate |

### State after review

`BATCH_REVIEWING`, `BATCH_REGENERATING`, `BATCH_GENERATING`, or `COMPLETE`
````

## Review Checklist

After each image batch, check:

| Check | Question |
| --- | --- |
| Identity | Do recurring characters still look like the same people? |
| Costume | Are clothing, accessories, injuries, and props consistent? |
| Setting | Does the location match the scene geography and time? |
| Action | Is the visible action the requested action? |
| Camera | Is the framing close-up, medium, wide, or overhead as requested? |
| Text | Did unwanted text, watermarks, or speech bubbles appear? |
| Continuity | Does the image fit before and after neighboring panels? |
| Registry | Is the result recorded with prompt ID, status, path or retrievable web note? |

## Registry Entry Template

```markdown
## CH01_P01_01

- Type: chapter-panel-image
- Status: accepted
- Chapter: 01
- Scene/beat: Opening
- Prompt source: chapters/ch01/prompts.md#CH01_P01_01
- Asset path or web note: chapters/ch01/images/CH01_P01_01.png
- Characters: protagonist
- Locations: closed train station
- Continuity anchors: red scarf, brass suitcase, wet pavement, dawn light
- Generated in: ChatGPT project "{project name}", conversation "{date or title}"
- Notes: {quality notes or regeneration history}
```

## Recovery Prompts

Use these when an image drifts:

```text
Regenerate {ID} only. Keep the accepted project style. Fix these issues: {issues}.
Do not change: {stable character traits, outfit, setting, props}.
Prompt: {revised prompt}
```

```text
Before continuing, summarize the accepted visual bible from images {IDs}: character appearance, outfit, palette, location, and camera style. Use that summary as the fixed reference for the next batch.
```
