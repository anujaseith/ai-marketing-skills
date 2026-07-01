---
name: linkedin-post
description: Review the LinkedIn post queue and publish an approved post live via the LinkedIn API. Use when the user wants to see what's queued up, pick a draft to publish, or post something to LinkedIn now.
---

View the post queue and publish a post to LinkedIn.

## Setup

Skill data (credentials, queue) lives in `~/.ai-marketing-skills/`, not inside this skill folder — see the repo README for setup.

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

1. Run the script with no arguments to list pending posts:
   ```
   node ~/.claude/skills/linkedin-post/linkedin-post.js
   ```

2. Show the queue to the user and ask: "Which post would you like to publish?"

3. Once the user picks one, show the full content and ask: "Ready to post this to LinkedIn? (yes/no)"

4. On confirmation, publish using the post ID:
   ```
   node ~/.claude/skills/linkedin-post/linkedin-post.js --id <uuid>
   ```
   Or publish the next approved post:
   ```
   node ~/.claude/skills/linkedin-post/linkedin-post.js --next
   ```

5. Report result:
   - Success: confirm post is live, show LinkedIn feed URL
   - Failure: show error and suggest fix (expired token → update `.env`, scope issue, etc.)

6. After publishing, show remaining posts in queue if any.

---

## Notes

- Credentials: `~/.ai-marketing-skills/.env` (see the repo's `.env.example` — never commit this file)
- LinkedIn access tokens typically expire every 60 days — a 401 error means you need to generate a new one and update `.env`
- API endpoint: `/v2/ugcPosts`. Some accounts don't have access to the newer versioned `/rest/posts` API — if you hit permission errors there, `/v2/ugcPosts` is the reliable fallback.
- Queue file: `~/.ai-marketing-skills/.linkedin_queue.json` (auto-created, path overridable via `LINKEDIN_QUEUE_PATH` in `.env`)
