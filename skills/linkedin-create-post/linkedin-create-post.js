#!/usr/bin/env node
/**
 * linkedin-create-post.js
 * Generates a LinkedIn post draft and adds it to the queue.
 *
 * Usage:
 *   node linkedin-create-post.js --topic "..." --type "tactical" --content "..."
 */

const { addPost } = require('../../scripts/linkedin-queue.js');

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
  const post = addPost({ topic, type, content });
  console.log(`\n✓ Post added to queue (ID: ${post.id})`);
  console.log('--- POST PREVIEW ---');
  console.log(content);
  console.log('--------------------');
  console.log('\nTo view full queue: node ../../scripts/linkedin-queue.js list');
  console.log('To publish a post:  use the linkedin-post skill');
} catch (err) {
  console.error('Error adding to queue:', err.message);
  process.exit(1);
}
