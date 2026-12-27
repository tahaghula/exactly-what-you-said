// node scripts/pack.mjs <folder of recordings>   writes plays/<rule>.json (every conversation) and src/results.mjs (the counts)
import fs from 'node:fs'
import {rules,customers,right} from '../src/rules.mjs'
const dir=process.argv[2]+'/',models=['haiku','sonnet'],results={},names=new Set();let all=0
for(const {id} of rules){const plays=[]
 results[id]=[0,1,2].map(word=>[1,2].map(c=>models.map((m,bot)=>{const customer=`${id}-${c}`;let line=''
  for(let n=1;fs.existsSync(`${dir}${m}.${customer}.${word}.${n}.done`);n++){const p=`${dir}${m}.${customer}.${word}.${n}`,{did,log}=JSON.parse(fs.readFileSync(p+'.json')),{model,end}=JSON.parse(fs.readFileSync(p+'.done'));model.forEach(x=>names.add(x))
   // What a bot wrote outside "say" never reached the customer. It is kept, marked as such.
   if(log.at(-1)[0]!=='answer'||!log.some(l=>l[0]==='close'))log.push(['unsent',end])
   const ok=right(customer,did);line+=+ok;all++;plays.push({word,customer:c,bot,n,ok,did,log})}
  return line})))
 fs.writeFileSync(`plays/${id}.json`,JSON.stringify(plays))}
fs.writeFileSync('src/results.mjs',`// Written by scripts/pack.mjs from the recordings in plays/. 1 = the shop got what it wanted, one digit per conversation.\n// results[rule][wording][customer][bot]\nexport const models=${JSON.stringify([...names])}\nexport const results=${JSON.stringify(results,null,1)}\n`)
console.log(all,'conversations',[...names])
