// node scripts/score.mjs <folder>   how often each wording ended the way the shop wanted
import fs from 'node:fs'
import {customers,right} from '../src/rules.mjs'
const dir=process.argv[2]+'/',t={};let cost=0,open=0
for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.done')).sort()){const [m,c,w]=f.split('.'),s=JSON.parse(fs.readFileSync(dir+f.replace('.done','.json')));cost+=JSON.parse(fs.readFileSync(dir+f)).cost;if(!s.closed)open++
 const x=((t[m]??={})[c]??=[0,1,2].map(()=>({ok:0,n:0,other:{}})))[w];x.n++;if(right(c,s.did))x.ok++;else{const k=s.did.join(' + ')||'nothing';x.other[k]=(x.other[k]??0)+1}}
for(const m in t){console.log('\n'+m);for(const c in customers)if(t[m][c])console.log(c.padEnd(8),t[m][c].map((x,i)=>`${'ABC'[i]} ${x.ok}/${x.n}${x.ok<x.n?' '+JSON.stringify(x.other):''}`).join('   '))}
console.log(`\n${open} plays ended without "close"; list price $${cost.toFixed(2)}`)
