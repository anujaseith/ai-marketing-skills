#!/usr/bin/env node
/**
 * linkedin-create-post.js
 * Generates a LinkedIn post draft and adds it to the shared queue.
 *
 * Usage:
 *   node linkedin-create-post.js --topic "..." --type "tactical" --content "..."
 *
 * Self-contained: resolves the data directory the same way linkedin-post.js
 * does (see resolveDataDir below), with no shared code dependency between the
 * two skills. Works whether the skill is installed globally in
 * ~/.claude/skills/ or locally in a project's .claude/skills/.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

// Resolve where skill data (.env, brand-voice.md, queue) lives, in priority:
//   1. AI_MARKETING_SKILLS_DIR env var (explicit override)
//   2. nearest .ai-marketing-skills/ found walking up from the current dir
//      (keeps data project-local for a project-local install)
//   3. ~/.ai-marketing-skills/ in the home directory (default)
function resolveDataDir() {
  const override = process.env.AI_MARKETING_SKILLS_DIR;
  if (override) {
    return override.startsWith('~')
      ? path.join(os.homedir(), override.slice(1))
      : path.resolve(override);
  }
  let dir = process.cwd();
  while (true) {
    const candidate = path.join(dir, '.ai-marketing-skills');
    if (fs.existsSync(candidate)) return candidate;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return path.join(os.homedir(), '.ai-marketing-skills');
}

const DATA_DIR = resolveDataDir();

const envFile = path.join(DATA_DIR, '.env');
if (fs.existsSync(envFile)) {
  fs.readFileSync(envFile, 'utf8').split('\n').forEach(line => {
    const [key, ...val] = line.split('=');
    if (key && val.length) process.env[key.trim()] = val.join('=').trim();
  });
}

function resolveQueuePath() {
  const override = process.env.LINKEDIN_QUEUE_PATH;
  if (!override) return path.join(DATA_DIR, '.linkedin_queue.json');
  return override.startsWith('~') ? path.join(os.homedir(), override.slice(1)) : override;
}

const QUEUE_FILE = resolveQueuePath();

function loadQueue() {
  if (!fs.existsSync(QUEUE_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveQueue(queue) {
  fs.mkdirSync(path.dirname(QUEUE_FILE), { recursive: true });
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(queue, null, 2));
}

const args = process.argv.slice(2);
const get = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
};

const topic = get('--topic') || 'Untitled';
const type = get('--type') || 'thought-leadership';
const content = get('--content');

if (!content) {
  // Output generation prompt for the Claude skill
  console.log(JSON.stringify({
    action: 'generate',
    topic,
    type,
    prompt: `Generate a LinkedIn post about: "${topic}" using content type: "${type}"`,
  }));
  process.exit(0);
}

try {
  const queue = loadQueue();
  const post = {
    id: crypto.randomUUID(),
    topic,
    content,
    type,
    status: 'approved',
    hasImage: false,
    createdAt: new Date().toISOString(),
    scheduledTime: null,
    postId: null,
  };
  queue.push(post);
  saveQueue(queue);

  console.log(`\n✓ Post added to queue (ID: ${post.id})`);
  console.log('--- POST PREVIEW ---');
  console.log(content);
  console.log('--------------------');
  console.log(`\n  Queue now has ${queue.filter(p => p.status !== 'published').length} pending post(s).`);
  console.log('To view the queue or publish: use the linkedin-post skill');
} catch (err) {
  console.error('Error adding to queue:', err.message);
  process.exit(1);
}
