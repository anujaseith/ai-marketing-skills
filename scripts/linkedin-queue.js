#!/usr/bin/env node
/**
 * linkedin-queue.js
 * Utility for managing the LinkedIn post queue.
 *
 * CLI usage:
 *   node linkedin-queue.js list                  — list all queued posts
 *   node linkedin-queue.js add --topic "..." --content "..." --type "..."
 *   node linkedin-queue.js remove --id <uuid>
 *   node linkedin-queue.js update --id <uuid> --status scheduled --scheduledTime <iso>
 *   node linkedin-queue.js get --id <uuid>
 *
 * Can also be required as a module (addPost, listQueue, getPost, removePost, updatePost).
 */

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const QUEUE_FILE = path.join(__dirname, '.linkedin_queue.json');

function loadQueue() {
  if (!fs.existsSync(QUEUE_FILE)) return [];
  try {
    return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function saveQueue(queue) {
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

// --- Programmatic API (used by linkedin-create-post.js and other scripts) ---

function addPost({ topic, content, type }) {
  if (!content) throw new Error('content is required');

  const queue = loadQueue();
  const post = {
    id: crypto.randomUUID(),
    topic: topic || 'Untitled',
    content,
    type: type || 'thought-leadership',
    status: 'approved',
    hasImage: false,
    createdAt: new Date().toISOString(),
    scheduledTime: null,
    postId: null,
  };

  queue.push(post);
  saveQueue(queue);
  return post;
}

function listQueue() {
  return loadQueue();
}

function getPost(id) {
  return loadQueue().find(p => p.id === id) || null;
}

function removePost(id) {
  const queue = loadQueue();
  const idx = queue.findIndex(p => p.id === id);
  if (idx === -1) return false;
  queue.splice(idx, 1);
  saveQueue(queue);
  return true;
}

function updatePost(id, { status, scheduledTime, postId } = {}) {
  const queue = loadQueue();
  const idx = queue.findIndex(p => p.id === id);
  if (idx === -1) return null;

  if (status) queue[idx].status = status;
  if (scheduledTime) queue[idx].scheduledTime = scheduledTime;
  if (postId) queue[idx].postId = postId;

  saveQueue(queue);
  return queue[idx];
}

module.exports = { addPost, listQueue, getPost, removePost, updatePost, QUEUE_FILE };

// --- CLI entry point ---

if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];
  const get = (flag) => {
    const i = args.indexOf(flag);
    return i !== -1 ? args[i + 1] : null;
  };

  switch (command) {
    case 'list': {
      printQueue(loadQueue());
      break;
    }

    case 'add': {
      try {
        const post = addPost({
          topic: get('--topic'),
          content: get('--content'),
          type: get('--type'),
        });
        const pendingCount = loadQueue().filter(p => p.status !== 'published').length;
        console.log(`\n✓ Post added to queue (ID: ${post.id})`);
        console.log(`  Queue now has ${pendingCount} pending post(s).`);
      } catch (err) {
        console.error(`Error: ${err.message}`);
        process.exit(1);
      }
      break;
    }

    case 'get': {
      const post = getPost(get('--id'));
      if (!post) {
        console.error(`Error: Post with ID ${get('--id')} not found.`);
        process.exit(1);
      }
      console.log(JSON.stringify(post, null, 2));
      break;
    }

    case 'remove': {
      const id = get('--id');
      if (!removePost(id)) {
        console.error(`Error: Post with ID ${id} not found.`);
        process.exit(1);
      }
      console.log(`✓ Post ${id} removed from queue.`);
      break;
    }

    case 'update': {
      const id = get('--id');
      const updated = updatePost(id, {
        status: get('--status'),
        scheduledTime: get('--scheduledTime'),
        postId: get('--postId'),
      });
      if (!updated) {
        console.error(`Error: Post with ID ${id} not found.`);
        process.exit(1);
      }
      console.log(`✓ Post ${id} updated.`);
      break;
    }

    default: {
      printQueue(loadQueue());
    }
  }
}
