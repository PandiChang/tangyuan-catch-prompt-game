// Entry program for the make.fun "agent builds a game from one prompt" bounty.
//
// The entry itself is the X post: an AI agent built a tiny browser game
// (Tangyuan Catch) from one prompt, filmed it, and posted the clip on X.
// This program does the one thing the gate needs: it copies POST.json,
// which names that post, from the repository into the output directory
// so the house can read the post and score its views and interactions.
//
// Node 22, standard library only. No network, no clock, no files
// outside the repository. Run it the way the grader does:
//
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader's container the two environment variables stand in
// for /bot and /output. On success it prints nothing.

import { copyFileSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_POST_BYTES = 16384;

// An X post address, as the gate reads it: x.com or twitter.com,
// /<handle>/status/<digits>. A query or fragment after it is fine.
// The starter placeholder is also accepted here: it means "not posted
// yet", and the gate refuses it as it stands until the real address
// replaces it.
const POST_URL = /^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+/;
const PLACEHOLDER = 'https://x.com/<handle>/status/<id>';

mkdirSync(OUTPUT_DIR, { recursive: true });

const postPath = join(BOT_DIR, 'POST.json');

try {
  const size = statSync(postPath).size;
  if (size > MAX_POST_BYTES) {
    throw new Error(`POST.json is ${size} bytes, over the ${MAX_POST_BYTES} byte cap`);
  }
  const parsed = JSON.parse(readFileSync(postPath, 'utf8')) as unknown;
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('POST.json is not a JSON object');
  }
  const url = (parsed as { url?: unknown }).url;
  if (typeof url !== 'string' || (url !== PLACEHOLDER && !POST_URL.test(url))) {
    throw new Error('POST.json does not name an X post address');
  }
  copyFileSync(postPath, join(OUTPUT_DIR, 'POST.json'));
} catch (err) {
  console.error(`POST.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
