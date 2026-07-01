# ai-marketing-skills

Two Claude Code skills for running a LinkedIn content pipeline: draft posts in your own brand voice, queue them for review, and publish via the LinkedIn API — without a scheduling tool or a developer.

- **linkedin-create-post** — generates on-brand post drafts and adds them to a local queue
- **linkedin-post** — reviews the queue and publishes an approved post to LinkedIn

## Why this exists

Native LinkedIn scheduling and most third-party tools either cost money, lock you into their editor, or don't let an AI assistant draft in your actual voice. This is a minimal, file-based alternative: a JSON queue, two Node scripts with no dependencies, and two Claude Code skills that drive them.

## Prerequisites

- [Claude Code](https://claude.com/claude-code)
- Node.js 16+
- A LinkedIn Developer app with the `w_member_social` scope and an access token for your account

### Getting a LinkedIn access token

1. Create an app at the [LinkedIn Developer Portal](https://www.linkedin.com/developers/apps) and request the `w_member_social` product/scope.
2. Generate an access token via LinkedIn's OAuth flow (see their [Getting Access](https://learn.microsoft.com/en-us/linkedin/marketing/getting-access) docs — search for the ugcPosts token flow).
3. Get your member URN — it looks like `urn:li:person:XXXXXXXXXX`. You can retrieve it via the `/v2/me` endpoint using your token.

**Note:** this project posts via `/v2/ugcPosts`. Some LinkedIn developer accounts don't have access to the newer versioned `/rest/posts` API even with the right scopes — if you hit permission errors there, `/v2/ugcPosts` is the reliable fallback, which is what's implemented here.

Tokens typically expire after 60 days. When publishing starts failing with a 401, generate a new token and update `.env`.

Skill data (credentials, brand voice, post queue) lives in a `.ai-marketing-skills/` data directory, kept separate from wherever you install the skills themselves or clone this repo. Both skills — and the optional `scripts/linkedin-queue.js` inspector — locate that directory the same way, in this order:

1. **`AI_MARKETING_SKILLS_DIR`** environment variable, if set (explicit override).
2. The nearest **`.ai-marketing-skills/`** found by walking up from the current working directory — this keeps your data inside the project when you install the skills project-locally.
3. **`~/.ai-marketing-skills/`** in your home directory — the default for a global install.

They agree on this by convention, not by referencing each other's code, so each skill folder can be copied around independently. The skills also make no assumption about their own install path — they work identically whether copied into `~/.claude/skills/` (global) or a project's `.claude/skills/` (project-local).

## Setup

Clone this repo first (the location doesn't matter after setup):
```
git clone <this-repo-url> ai-marketing-skills
cd ai-marketing-skills
```

Then pick **one** of the two install styles below.

### Option A — Global install (available in every project)

1. Set up your data directory in your home folder:
   ```
   mkdir -p ~/.ai-marketing-skills
   cp .env.example ~/.ai-marketing-skills/.env
   cp brand-voice-template.md ~/.ai-marketing-skills/brand-voice.md
   ```

2. Install the skills globally — plain copy, no symlinks needed:
   ```
   cp -r skills/linkedin-create-post ~/.claude/skills/linkedin-create-post
   cp -r skills/linkedin-post ~/.claude/skills/linkedin-post
   ```

### Option B — Project-local install (scoped to one project)

Run these from the root of the project you want the skills in:

1. Set up a project-local data directory:
   ```
   mkdir -p .ai-marketing-skills .claude/skills
   cp /path/to/ai-marketing-skills/.env.example .ai-marketing-skills/.env
   cp /path/to/ai-marketing-skills/brand-voice-template.md .ai-marketing-skills/brand-voice.md
   ```

2. Install the skills into the project:
   ```
   cp -r /path/to/ai-marketing-skills/skills/linkedin-create-post .claude/skills/linkedin-create-post
   cp -r /path/to/ai-marketing-skills/skills/linkedin-post .claude/skills/linkedin-post
   ```

   The scripts detect the project-local `.ai-marketing-skills/` automatically (resolution step 2 above), so the queue, credentials, and brand voice stay inside the project. Add `.ai-marketing-skills/` to your `.gitignore` so credentials and drafts aren't committed.

**After either option:** fill in `LINKEDIN_ACCESS_TOKEN` and `LINKEDIN_MEMBER_URN` in `.env`, and fill in every section of `brand-voice.md` — the `linkedin-create-post` skill will refuse to generate posts without it. No placeholders to edit in the skills themselves.

## Usage

In Claude Code:

```
/linkedin-create-post "topic you want to write about"
```

Walks through content type, format, and drafting, then adds the approved post to the queue.

```
/linkedin-post
```

Shows the queue, lets you pick a post, and publishes it to LinkedIn.

You can also drive the scripts directly. Use the path where you installed each skill — `~/.claude/skills/<skill>/` for a global install, or `<project>/.claude/skills/<skill>/` for a project-local one (you can also run them straight from the clone):

```
node scripts/linkedin-queue.js list                  # optional standalone queue inspector
node <skill-dir>/linkedin-create-post/linkedin-create-post.js --topic "..." --type tactical --content "..."
node <skill-dir>/linkedin-post/linkedin-post.js --next
```

## How it works

- Each skill lives in its own folder (`skills/linkedin-create-post/`, `skills/linkedin-post/`) with its own `SKILL.md` and its own self-contained script — neither script requires the other's code, so either skill can be installed and copied independently.
- Both skills (and the optional `scripts/linkedin-queue.js` inspector) agree on where data lives purely by convention using the resolution order described above (`AI_MARKETING_SKILLS_DIR` → nearest project-local `.ai-marketing-skills/` → `~/.ai-marketing-skills/`), and the queue path is further overridable via `LINKEDIN_QUEUE_PATH` in `.env`. No shell subprocess is used for reading or writing the queue, which avoids passing user-authored content through a shell command.
- Drafts are stored in `.linkedin_queue.json` inside the resolved data directory (outside the repo, never committed) with a status (`approved` / `published`), so you always review before anything goes live.
- `linkedin-post.js` posts to LinkedIn's `/v2/ugcPosts` endpoint and marks the queue entry as published on success.

## What's not included

- Scheduling (LinkedIn's native `scheduledPublishTime` isn't supported on `/v2/ugcPosts`) — this queue is designed for manual "pick and publish," not autopilot.
- Image/media attachments.
- Tagging other LinkedIn members (requires resolving their person URN).

## License

MIT — see [LICENSE](LICENSE).
