#!/usr/bin/env node
/**
 * linkedin-create-post.js
 * Generates a LinkedIn post draft and adds it to the shared queue.
 *
 * Usage:
 *   node linkedin-create-post.js --topic "..." --type "tactical" --content "..."
 *
 * Self-contained: resolves the queue location the same way linkedin-post.js
 * does (~/.ai-marketing-skills/.linkedin_queue.json, overridable via
 * LINKEDIN_QUEUE_PATH in ~/.ai-marketing-skills/.env), with no shared code
 * dependency between the two skills.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const DATA_DIR = path.join(os.homedir(), '.ai-marketing-skills');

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
