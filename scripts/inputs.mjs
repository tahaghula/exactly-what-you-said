// A fingerprint of everything a bot could read or hear: all 15 rulebooks and all customers.
// A recording and the page belong together only while it is the same.
import { createHash } from 'node:crypto';
import { rules, customers, rulebook } from '../src/rules.mjs';
export const sha256 = data => createHash('sha256').update(data).digest('hex');
export const inputs = () => sha256(JSON.stringify({ rulebooks: rules.map(r => r.words.map((_, word) => rulebook(r.id, word))), customers }));
