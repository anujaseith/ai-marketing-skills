---
name: linkedin-post
description: Review the LinkedIn post queue and publish an approved post live via the LinkedIn API. Use when the user wants to see what's queued up, pick a draft to publish, or post something to LinkedIn now.
---

View the post queue and publish a post to LinkedIn.

## Setup

Skill data (credentials, queue) lives in a `.ai-marketing-skills/` data directory, **not** inside this skill folder — see the repo README for setup. The script resolves that directory in this order: the `AI_MARKETING_SKILLS_DIR` env var, then the nearest `.ai-marketing-skills/` found walking up from the working directory (project-local install), then `~/.ai-marketing-skills/` in your home directory (default).

This skill works whether it is installed globally in `~/.claude/skills/` or locally in a project's `.claude/skills/`. Do not assume a fixed install path — run the script from this skill's own directory.

## Usage

`/linkedin-post`

## What this skill does

1. Shows all approved posts in the queue with previews
2. Asks which post to publish
3. Shows the full post content and asks for confirmation
4. Publishes to LinkedIn via the UGC Posts API
5. Marks the post as published in the queue

---

## Instructions

When invoked:

Run the `linkedin-post.js` script that sits in **this skill's own directory** (the same folder as this SKILL.md — resolve its actual path from wherever this skill is installed; do not assume `~/.claude/skills/`). The examples below write it as `<this-skill-dir>/linkedin-post.js`.

1. Run the script with no arguments to list pending posts:
   ```
   node <this-skill-dir>/linkedin-post.js
   ```

2. Show the queue to the user and ask: "Which post would you like to publish?"

3. Once the user picks one, show the full content and ask: "Ready to post this to LinkedIn? (yes/no)"

4. On confirmation, publish using the post ID:
   ```
   node <this-skill-dir>/linkedin-post.js --id <uuid>
   ```
   Or publish the next approved post:
   ```
   node <this-skill-dir>/linkedin-post.js --next
   ```

5. Report result:
   - Success: confirm post is live, show LinkedIn feed URL
   - Failure: show error and suggest fix (expired token → update `.env`, scope issue, etc.)

6. After publishing, show remaining posts in queue if any.

---

## Notes

- Credentials: `.env` inside the resolved data directory (see Setup; the repo's `.env.example` is the template — never commit this file)
- LinkedIn access tokens typically expire every 60 days — a 401 error means you need to generate a new one and update `.env`
- API endpoint: `/v2/ugcPosts`. Some accounts don't have access to the newer versioned `/rest/posts` API — if you hit permission errors there, `/v2/ugcPosts` is the reliable fallback.
- Queue file: `.linkedin_queue.json` inside the resolved data directory (auto-created, path overridable via `LINKEDIN_QUEUE_PATH` in `.env`)
