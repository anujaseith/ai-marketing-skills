---
name: linkedin-create-post
description: Generate an on-brand LinkedIn post draft and add it to a review queue. Use when the user wants to draft a new LinkedIn post from a topic, turn an article/blog post into a LinkedIn post, or batch-create several post drafts for later review.
---

Generate on-brand LinkedIn post drafts and add them to the queue for review before publishing.

## Setup

Skill data (credentials, brand voice, queue) lives in a `.ai-marketing-skills/` data directory, **not** inside this skill folder — see the repo README for setup. The scripts resolve that directory in this order: the `AI_MARKETING_SKILLS_DIR` env var, then the nearest `.ai-marketing-skills/` found walking up from the working directory (project-local install), then `~/.ai-marketing-skills/` in your home directory (default). Before first use, copy `brand-voice-template.md` to `<data-dir>/brand-voice.md` and fill it in with your own voice, beliefs, hard rules, and CTA platform. This skill will not produce on-brand output without it.

This skill works whether it is installed globally in `~/.claude/skills/` or locally in a project's `.claude/skills/`. Do not assume a fixed install path.

## Usage

`/linkedin-create-post [topic or --from-url <url>]`

## What this skill does

1. Takes a topic (typed) or article URL (`--from-url <url>`)
2. Asks or infers the content type
3. Suggests the most natural format with a one-line reason — user confirms or redirects
4. Generates a post in the user's brand voice toward the right goal
5. Shows the draft for review and iteration
6. On approval, adds it to the queue
7. Loops — asks "another post?" for batch creation

---

## Step 1 — Identify Content Type

Ask the user which type of post this is, or infer it from the topic/URL:

| # | Type | Goal |
|---|------|------|
| 1 | Thought Leadership / Opinion | Challenge conventional thinking. Position the author as a trusted voice in their field. |
| 2 | Tactical / How-to | Teach a practical framework, workflow, or step-by-step guidance readers can apply immediately. |
| 3 | Personal Story | Build trust through personal experience, challenge, or lesson that makes expertise relatable. |
| 4 | Case Study / Behind the Scenes | Demonstrate credibility by showing what was built, tested, or implemented and what was learned. |
| 5 | Build in Public | Document an ongoing process — building products, workflows, or experiments — to create transparency and attract like-minded builders. |
| 6 | Repurposed from long-form content | Adapt a blog post, newsletter, or article into a standalone LinkedIn post that delivers value and drives readers to the full piece. |

---

## Step 2 — Suggest a Format

Based on the content type and topic, suggest the most natural format with a one-line reason. Only ask explicitly if the content could genuinely go multiple ways.

| Format | When to use |
|--------|-------------|
| Single idea | One sharp POV, observation, or claim — best for Thought Leadership and Personal Story |
| List (`↳` style) | Natural sequence or steps — best for Tactical/How-to and Repurposed content |
| Before/After | Contrast framing — best for Case Study and Build in Public |
| Hot take | Short, punchy, one strong opinion — best for Thought Leadership |
| Mini-thread | Each paragraph builds on the last — best for Personal Story and Build in Public |

---

## Step 3 — CTA Rules

**Engagement CTA** (no external link — keep people on LinkedIn for reach):
- Thought Leadership → end with a question that invites debate or a different POV
- Personal Story → end with a question that invites shared experience or reflection

**External CTA** (drive traffic to the user's own content platform — blog, newsletter, site — as defined in their `brand-voice.md`):
- Tactical / How-to, Case Study / Behind the Scenes, Build in Public, Repurposed → point to the full piece, "link in the comments" (never the raw URL in the post body, to protect reach)

The exact CTA wording and which platform to point to should come from the user's `brand-voice.md`, not be assumed.

---

## Step 4 — Apply Brand Voice (always)

Read `brand-voice.md` from the resolved data directory (see Setup) before generating. This file defines the user's voice, core beliefs, sentence rhythm, post structure preferences, and hard rules (banned phrases, hashtag limits, length limits). Apply it exactly — do not fall back on generic marketing copywriting patterns.

If that file doesn't exist yet, stop and tell the user to create it from `brand-voice-template.md` (in the repo) first.

**Post structure (default, override if brand-voice.md says otherwise):**
1. Hook — a tension, observation, or direct claim. Must earn the "see more" click.
2. The proof or story — what was built, tested, or noticed. Specific beats general.
3. The shift — what this means for how the reader should think or work.
4. The CTA — determined by content type (see Step 3)

---

## Step 5 — For Repurposed Content

When `--from-url <url>` is provided:
- Fetch the full article
- Extract the **single sharpest insight** — not a summary
- Lead with that insight, not "I wrote a piece about..."
- Post must deliver standalone value
- CTA teases what else is in the article without summarizing it

---

## Step 6 — Quality Check Before Showing Draft

- Does the first line earn a "see more" click without being clickbait?
- Does it sound like a real person who did this work?
- Is there one clear idea — not three loosely connected?
- Is the CTA right for this content type?
- Does it violate any hard rule in `brand-voice.md`?

If any answer is no, rewrite before showing.

---

## Step 7 — Save to Queue (on approval)

Once the user approves, run the `linkedin-create-post.js` script that sits in **this skill's own directory** (the same folder as this SKILL.md — resolve its actual path from wherever this skill is installed; do not assume `~/.claude/skills/`):
```
node <this-skill-dir>/linkedin-create-post.js \
  --topic "<topic>" \
  --type "<content-type>" \
  --content "<final approved post text including hashtags>"
```

After saving, ask: **"Want to create another post?"**
- Yes → loop back to Step 1
- No → confirm how many posts are now in the queue and remind user to run the `linkedin-post` skill to publish

---

## Batch Creation Flow

Support creating multiple posts in one session:
- Each post goes through the full draft → review → approve → queue cycle
- Keep track of how many have been added this session
- At the end: "N posts added to queue. Run `linkedin-post` to pick one to publish."
