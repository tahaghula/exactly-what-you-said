// Fails when a page and the project disagree: dead links to files, or a wording whose score differs from the recordings.
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {rules} from '../src/rules.mjs'
import {results} from '../src/results.mjs'
const read=file=>readFileSync(file,'utf8'),problems=[]
const pages=[...readdirSync('.'),...readdirSync('docs').map(f=>'docs/'+f)].filter(f=>f.endsWith('.md'))
for(const page of pages)for(const [,link] of read(page).matchAll(/\]\((?!https?:|#)([^)\s]+)\)/g))if(!existsSync(join(dirname(page),link)))problems.push(`${page}: no such file: ${link}`)
for(const {id,words} of rules){const score=words.map((_,w)=>results[id][w].flat().join('').split('1').length-1),most=Math.max(...score),least=Math.min(...score)
 const row=[most,least].map(n=>`“${words[score.indexOf(n)]}” ${n}/40`).join(' | ');if(!read('README.md').includes(row))problems.push(`README.md: the table should have "${row}"`)}
console.log(problems.length?problems.join('\n'):`${pages.length} pages agree with the project`)
process.exitCode=problems.length?1:0
