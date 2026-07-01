#!/usr/bin/env node
/**
 * linkedin-queue.js
 * Standalone CLI utility for inspecting/managing the shared post queue.
 * Not required by either skill — they each resolve the queue path
 * independently using the same convention (see resolveQueuePath below).
 *
 * CLI usage:
 *   node linkedin-queue.js list                  — list all queued posts
 *   node linkedin-queue.js add --topic "..." --content "..." --type "..."
 *   node linkedin-queue.js remove --id <uuid>
 *   node linkedin-queue.js update --id <uuid> --status scheduled --scheduledTime <iso>
 *   node linkedin-queue.js get --id <uuid>
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

// Resolve where skill data (.env, queue) lives, in priority:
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

// Load .env for LINKEDIN_QUEUE_PATH override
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

function printQueue(queue) {
  const pending = queue.filter(p => p.status !== 'published');
  if (pending.length === 0) {
    console.log('Queue is empty. Run the linkedin-create-post skill to add posts.');
    return;
  }
  console.log(`\n📋 LinkedIn Post Queue (${pending.length} post${pending.length > 1 ? 's' : ''})\n`);
  pending.forEach((post, i) => {
    const preview = post.content.split('\n')[0].slice(0, 80);
    const scheduled = post.scheduledTime
      ? new Date(post.scheduledTime).toLocaleString()
      : 'not scheduled';
    console.log(`[${i + 1}] ID: ${post.id}`);
    console.log(`    Type: ${post.type} | Status: ${post.status} | Scheduled: ${scheduled}`);
    console.log(`    Preview: ${preview}...`);
    console.log();
  });
}

const args = process.argv.slice(2);
const command = args[0];
const get = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
};

const queue = loadQueue();

switch (command) {
  case 'list': {
    printQueue(queue);
    break;
  }

  case 'add': {
    const topic = get('--topic') || 'Untitled';
    const content = get('--content');
    const type = get('--type') || 'thought-leadership';

    if (!content) {
      console.error('Error: --content is required');
      process.exit(1);
    }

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
    console.log(`  Queue now has ${queue.filter(p => p.status !== 'published').length} pending post(s).`);
    break;
  }

  case 'get': {
    const id = get('--id');
    const post = queue.find(p => p.id === id);
    if (!post) {
      console.error(`Error: Post with ID ${id} not found.`);
      process.exit(1);
    }
    console.log(JSON.stringify(post, null, 2));
    break;
  }

  case 'remove': {
    const id = get('--id');
    const idx = queue.findIndex(p => p.id === id);
    if (idx === -1) {
      console.error(`Error: Post with ID ${id} not found.`);
      process.exit(1);
    }
    queue.splice(idx, 1);
    saveQueue(queue);
    console.log(`✓ Post ${id} removed from queue.`);
    break;
  }

  case 'update': {
    const id = get('--id');
    const idx = queue.findIndex(p => p.id === id);
    if (idx === -1) {
      console.error(`Error: Post with ID ${id} not found.`);
      process.exit(1);
    }
    const status = get('--status');
    const scheduledTime = get('--scheduledTime');
    const postId = get('--postId');

    if (status) queue[idx].status = status;
    if (scheduledTime) queue[idx].scheduledTime = scheduledTime;
    if (postId) queue[idx].postId = postId;

    saveQueue(queue);
    console.log(`✓ Post ${id} updated.`);
    break;
  }

  default: {
    printQueue(queue);
  }
}
