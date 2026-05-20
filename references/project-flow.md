# Project Flow Standard

Use this reference for the full project-level workflow. The key rule: the same creative project must keep using the same DeepSeek conversation and the same ChatGPT project/conversation unless the user explicitly asks to fork or restart.

## Project Modes

| Mode | Meaning | Required behavior |
| --- | --- | --- |
| `new` | A new creative project/story/comic is being created | Start a new DeepSeek conversation, enable expert mode, create a new ChatGPT project, then create the first project conversation |
| `resume` | Continue an existing creative project | Load `project.json`, resume the recorded DeepSeek conversation and ChatGPT project/conversation |
| `fork` | Create a variant from an existing project | Copy source project identity into `project.json.source_project`, then create new DeepSeek and ChatGPT conversations |

## Capability Modes

`mode` answers whether this is new/resume/fork. `capability_mode` answers which parts of the chain to run:

| Capability mode | Meaning | Required behavior |
| --- | --- | --- |
| `deepseek-only` | Use DeepSeek as the independent creative writing/discussion workspace | Start or resume the recorded DeepSeek conversation, select expert mode for new conversations, capture rounds and accepted result, then stop without opening ChatGPT |
| `chatgpt-image-only` | Use ChatGPT as the independent image production workspace | Start/resume a standalone normal chat or project chat, submit image prompt batches, download original images, and record assets without opening DeepSeek |
| `full-chain` | Run DeepSeek writing first, then ChatGPT image production | Complete DeepSeek acceptance, build `production-packet.md`, then continue into ChatGPT project or standalone generation |

## Standard File Product

Every project must create or update these files:

| File | Role |
| --- | --- |
| `project.json` | Cross-session identity for project, DeepSeek conversation, ChatGPT project, and ChatGPT conversations |
| `state.json` | Current run/chapter state machine |
| `registry.md` | Asset and output registry |
| `story-bible.md` | Accepted canon only |
| `chapters/chXX/deepseek-rounds.md` | Every DeepSeek discussion round |
| `chapters/chXX/deepseek-result.md` | Final accepted DeepSeek result |
| `chapters/chXX/production-packet.md` | Converted production packet for ChatGPT |
| `chapters/chXX/chatgpt-project.md` | ChatGPT project/conversation setup result |
| `chapters/chXX/chatgpt-batches.md` | Image generation batches and results |

## `project.json` Shape

```json
{
  "schema_version": 1,
  "project_name": "Story title",
  "project_slug": "story-title",
  "mode": "new",
  "capability_mode": "full-chain",
  "asset_dir": "/absolute/path",
  "created_at": "ISO-8601",
  "updated_at": "ISO-8601",
  "deepseek": {
    "conversation_url": "",
    "conversation_title": "",
    "expert_mode": false,
    "rounds": []
  },
  "chatgpt": {
    "mode": "project",
    "project_name": "",
    "project_url": "",
    "project_note": "",
    "conversations": [
      {
        "chapter": "ch01",
        "title": "",
        "url": "",
        "purpose": "image-production",
        "status": "active"
      }
    ]
  },
  "chapters": {
    "ch01": {
      "status": "initialized",
      "deepseek_rounds_file": "chapters/ch01/deepseek-rounds.md",
      "deepseek_result_file": "chapters/ch01/deepseek-result.md",
      "production_packet_file": "chapters/ch01/production-packet.md",
      "chatgpt_project_file": "chapters/ch01/chatgpt-project.md",
      "chatgpt_batches_file": "chapters/ch01/chatgpt-batches.md"
    }
  }
}
```

## New Project Flow

| Step | Browser action | Required record |
| --- | --- | --- |
| 1 | Build `project.json` with `mode: "new"` | `project.json` |
| 2 | Open/claim DeepSeek | `state.json = DEEPSEEK_OPENED` |
| 3 | Click `开启新对话` | `project.json.deepseek.conversation_url` after page stabilizes |
| 4 | Select or verify `专家模式` | `project.json.deepseek.expert_mode = true` or blocker note |
| 5 | Submit the creative prompt to DeepSeek | Append round to `deepseek-rounds.md` |
| 6 | Capture DeepSeek result | Append response to `deepseek-rounds.md` |
| 7 | Review against the creative brief | `accepted` or `needs_revision` |
| 8 | If not accepted, continue in the same DeepSeek conversation | Append each revision round |
| 9 | Save accepted result | `deepseek-result.md` |
| 10 | Build production packet | `production-packet.md` |
| 11 | Open/claim ChatGPT | `state.json = CHATGPT_TARGET_RESOLVED` |
| 12 | Open `项目` and create ChatGPT project | `project.json.chatgpt.project_name`, URL/note |
| 13 | Create first project conversation and submit setup packet | `chatgpt-project.md` |
| 14 | Generate image batches | `chatgpt-batches.md`, `registry.md`, `panels.md` |

## Resume Project Flow

| Step | Browser action | Required record |
| --- | --- | --- |
| 1 | Read `project.json` | Confirm `mode: "resume"` or existing project identity |
| 2 | Claim an open DeepSeek tab matching `deepseek.conversation_url`; otherwise navigate to it | Do not start new chat unless missing or user requests |
| 3 | Continue DeepSeek discussion in the same conversation if writing still needs revision | Append to `deepseek-rounds.md` |
| 4 | Claim/open ChatGPT tab matching project or conversation URL | Do not create a new project unless missing or user requests |
| 5 | Continue in the recorded chapter conversation | Append to `chatgpt-project.md` or `chatgpt-batches.md` |
| 6 | Save every new output and update `project.json.updated_at` | `project.json`, `state.json`, registry files |

## Review Loop

After every DeepSeek result, evaluate it with this rubric:

| Check | Pass condition |
| --- | --- |
| Project intent | Result follows the user's requested concept and audience |
| Continuity | Names, timeline, world rules, and character motivations are consistent |
| Comic usability | Result can be converted into scenes, panels, and image prompts |
| Specificity | Characters, locations, conflict, and emotional beats are concrete |
| Safety/originality | Content can be adapted into allowed, original visual prompts |

If any check fails, continue the same DeepSeek conversation with a targeted revision prompt. Do not move to ChatGPT until the accepted result is saved.

## Resume Identity Rules

- DeepSeek identity is the conversation URL and title recorded in `project.json.deepseek`.
- ChatGPT identity is the project name, project URL/note, and chapter conversation URL recorded in `project.json.chatgpt`.
- If an open Chrome tab matches the recorded URL, claim it.
- If no open tab matches, navigate to the recorded URL.
- If the recorded URL fails, search visible project/conversation lists by recorded title/name.
- If still missing, set a blocker and ask whether to create a replacement conversation.
