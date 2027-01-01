// A fingerprint of everything a bot could read or hear: all 15 rulebooks, all customers and the tools with their descriptions.
// A recording and the page belong together only while it is the same.
import { createHash } from 'node:crypto';
import { rules, customers, rulebook } from '../src/rules.mjs';
import { tools } from '../src/till.mjs';
export const sha256 = data => createHash('sha256').update(data).digest('hex');
export const inputs = () => sha256(JSON.stringify({ rulebooks: rules.map(r => r.words.map((_, word) => rulebook(r.id, word))), customers, tools }));
