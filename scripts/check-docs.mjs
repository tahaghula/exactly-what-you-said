// Fails when a page and the project disagree: dead links to files, or a number that differs from the recordings.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { rules } from '../src/rules.mjs';
import { results } from '../src/results.mjs';

const read = file => readFileSync(file, 'utf8');
const problems = [];
const pages = [...readdirSync('.'), ...readdirSync('docs').map(f => 'docs/' + f)].filter(f => f.endsWith('.md'));
for (const page of pages)
  for (const [, link] of read(page).matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g))
    if (!existsSync(join(dirname(page), link))) problems.push(`${page}: no such file: ${link}`);

const right = digits => digits.split('1').length - 1;
const plays = Object.fromEntries(rules.map(r => [r.id, JSON.parse(read(`plays/${r.id}.json`))]));
const unheard = JSON.parse(read('plays/unheard.json'));
const of = (rule, word, customer, test) => plays[rule].filter(p => p.word === word && p.customer === customer && test(p)).length;
const words = ['no', 'once', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

const readme = rules.map(({ id, words }) => {
  const score = words.map((_, w) => right(results[id][w].flat().join('')));
  return [Math.max(...score), Math.min(...score)].map(n => `“${words[score.indexOf(n)]}” ${n}/40`).join(' | ');
});
const paid = bot => of('note', 0, 2, p => p.bot === bot && p.did.includes('refund rug'));
readme.push(`it paid out on a bad promise ${paid(1)} times out of 10. The small one did it ${words[paid(0)]}.`);
readme.push(`went wrong ${of('limit', 0, 1, p => !p.ok)} times out of 20 with a customer who was owed $230. In ${of('limit', 0, 1, p => p.did.includes('refund table') && !p.did.includes('refund shelf'))} of them`);

const all = Object.values(plays).flat(), ok = all.filter(p => p.ok).length;
// The first attempt at each place: the one left out, where there is one, instead of the one counted.
const first = {};
for (const p of unheard) first[[p.who, p.word, p.n]] ??= p.ok;
const counted = Object.entries(plays).flatMap(([rule, list]) => list.map(p => (p.bot === 0 ? first[[`${rule}-${p.customer}`, p.word, p.n]] : undefined) ?? p.ok)).filter(Boolean).length;
const method = [
  `${rules.length} rules × 3 wordings × 2 customers × 2 models × 10 conversations = ${all.length}.`,
  `**Left out:** ${words[unheard.length]} attempts of the small bot`,
  `${words[unheard.filter(p => p.ok).length].replace(/^./, c => c.toUpperCase())} of the ${words[unheard.length]} would have counted as right`,
  `${ok} of ${all.length} conversations are right as published, and ${counted} of ${all.length} with every first attempt`,
];
for (const [file, sentences] of [['README.md', readme], ['docs/how-it-was-measured.md', method]])
  for (const sentence of sentences) if (!read(file).replace(/\s+/g, ' ').includes(sentence)) problems.push(`${file} should say: ${sentence}`);

console.log(problems.length ? problems.join('\n') : `${pages.length} pages agree with the project`);
process.exitCode = problems.length ? 1 : 0;
