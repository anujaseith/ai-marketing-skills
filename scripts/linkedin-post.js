#!/usr/bin/env node
/**
 * linkedin-post.js
 * Publishes a post from the queue or directly via text.
 *
 * Usage:
 *   node linkedin-post.js --id <uuid>         # publish specific post from queue
 *   node linkedin-post.js --next              # publish next approved post in queue
 *   node linkedin-post.js --text "..."        # post text directly (bypasses queue)
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

// Load .env
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  fs.readFileSync(envFile, 'utf8').split('\n').forEach(line => {
    const [key, ...val] = line.split('=');
    if (key && val.length) process.env[key.trim()] = val.join('=').trim();
  });
}

const TOKEN = process.env.LINKEDIN_ACCESS_TOKEN;
const AUTHOR_URN = process.env.LINKEDIN_MEMBER_URN;
const QUEUE_FILE = path.join(__dirname, '.linkedin_queue.json');

const args = process.argv.slice(2);
const hasFlag = (f) => args.includes(f);
const get = (flag) => {
  const i = args.indexOf(flag);
  return i !== -1 ? args[i + 1] : null;
};

if (!TOKEN || !AUTHOR_URN) {
  console.error('Error: LINKEDIN_ACCESS_TOKEN and LINKEDIN_MEMBER_URN must be set in .env');
  process.exit(1);
}

function loadQueue() {
  if (!fs.existsSync(QUEUE_FILE)) return [];
  return JSON.parse(fs.readFileSync(QUEUE_FILE, 'utf8'));
}

function saveQueue(queue) {
  fs.writeFileSync(QUEUE_FILE, JSON.stringify(queue, null, 2));
}

// Resolve post content and queue index
let postText = get('--text');
let queueIdx = -1;

if (!postText) {
  const queue = loadQueue();
  const id = get('--id');

  if (id) {
    queueIdx = queue.findIndex(p => p.id === id);
  } else if (hasFlag('--next')) {
    queueIdx = queue.findIndex(p => p.status === 'approved');
  }

  if (queueIdx === -1 && !postText) {
    // Show queue and exit
    const pending = queue.filter(p => p.status === 'approved');
    if (pending.length === 0) {
      console.error('No approved posts in queue. Run the linkedin-create-post skill first.');
      process.exit(1);
    }
    console.log('\nApproved posts in queue:\n');
    pending.forEach((post, i) => {
      console.log(`[${i + 1}] ID: ${post.id}`);
      console.log(`    Type: ${post.type}`);
      console.log(`    Preview: ${post.content.split('\n')[0].slice(0, 80)}...`);
      console.log();
    });
    console.log('Use --id <uuid> to publish a specific post, or --next for the first in queue.');
    process.exit(0);
  }

  const queue2 = loadQueue();
  postText = queue2[queueIdx].content;
  console.log('\n--- PUBLISHING POST ---');
  console.log(postText);
  console.log('-----------------------\n');
}

// Build UGC Posts payload
const payload = JSON.stringify({
  author: AUTHOR_URN,
  lifecycleState: 'PUBLISHED',
  specificContent: {
    'com.linkedin.ugc.ShareContent': {
      shareCommentary: { text: postText },
      shareMediaCategory: 'NONE',
    },
  },
  visibility: {
    'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
  },
});

function postToLinkedIn(data) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'api.linkedin.com',
      path: '/v2/ugcPosts',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${TOKEN}`,
        'Content-Type': 'application/json',
        'X-Restli-Protocol-Version': '2.0.0',
        'Content-Length': Buffer.byteLength(data),
      },
    };

    const req = https.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body }));
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

(async () => {
  console.log('Posting to LinkedIn...');
  try {
    const result = await postToLinkedIn(payload);

    if (result.status === 201 || result.status === 200) {
      const postId = result.headers['x-restli-id'] || result.headers['location'] || 'unknown';
      console.log(`\n✓ Post published successfully!`);
      console.log(`  Post ID: ${postId}`);
      console.log(`  View at: https://www.linkedin.com/feed/`);

      // Update queue status
      if (queueIdx !== -1) {
        const queue = loadQueue();
        queue[queueIdx].status = 'published';
        queue[queueIdx].postId = postId;
        saveQueue(queue);
        console.log('  Queue updated — post marked as published.');
      }
    } else {
      console.error(`\n✗ Failed to post (HTTP ${result.status})`);
      console.error(result.body);
      process.exit(1);
    }
  } catch (err) {
    console.error('✗ Request failed:', err.message);
    process.exit(1);
  }
})();
