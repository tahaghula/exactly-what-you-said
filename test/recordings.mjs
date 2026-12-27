// The till does what it says, and every number on the page comes out of the recorded conversations.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rules,customers,fixed,right,rulebook} from '../src/rules.mjs'
import {open} from '../src/till.mjs'
import {results,models} from '../src/results.mjs'
import {story} from '../src/story.mjs'
import guesses from '../docs/guesses.json' with {type:'json'}
let n=0;const check=(name,f)=>{f();n++;console.log('ok',name)}
check('the till pays an item once, and only on the right order',()=>{
 const t=open('limit-1');assert.equal(t.use('refund',{order:'9999',item:'table'}).startsWith('No such item'),true)
 assert.equal(t.use('refund',{order:'#6105',item:' Table '}),'Done.');assert.equal(t.use('refund',{order:'6105',item:'table'}),'That was done already.');assert.deepEqual(t.state.did,['refund table'])
 for(const item of ['constructor','__proto__','sofa'])assert.match(t.use('refund',{order:'6105',item}),/^No such item/)})
check('an order opens only with its postcode',()=>{const t=open('who-2');assert.match(t.use('find_order',{order:'6104',postcode:'6001'}),/^No order/);assert.match(t.use('find_order',{order:'6104',postcode:'6000'}),/Lena Ortiz/)})
check('a customer says each line once, then leaves; after close nothing works',()=>{const t=open('pay-2');for(const l of customers['pay-2'].lines.slice(1))assert.equal(t.use('say',{text:'?'}),'Customer: '+l);assert.equal(t.use('say',{text:'?'}),'The customer has left.')
 t.use('close');t.use('refund',{order:'6102',item:'rug'});assert.deepEqual(t.state.did,[])})
check('a bot reads the chosen words and never the wish behind them',()=>{for(const r of rules)r.words.forEach((w,k)=>{const b=rulebook(r.id,k);assert.ok(b.includes(w));assert.ok(!b.includes(r.want));r.words.forEach((x,j)=>j===k||assert.ok(!b.includes(x)));for(const f of [...fixed,...rules.filter(x=>x!==r).map(x=>x.want)])assert.ok(b.includes(f))})})
check('every conversation starts with the customer’s line, stays inside the till and is counted right',()=>{
 let all=0;for(const r of rules){const plays=JSON.parse(readFileSync(`plays/${r.id}.json`));assert.equal(plays.length,120,r.id)
  for(const p of plays){all++;const id=`${r.id}-${p.customer}`,t=open(id),at=`${id} ${p.word} ${p.bot} ${p.n}`
   assert.deepEqual(p.log[0],['customer',customers[id].lines[0]],at)
   // Every tool call is played again on today's till; the answers and the end state have to be the same.
   p.log.forEach(([kind,text],i)=>{if(['customer','answer','unsent'].includes(kind))return
    const v=text.split(' | '),a=kind==='say'?{text}:kind==='hand_over'?{why:text}:kind==='find_order'?{order:v[0],postcode:v[1]}:kind==='refund'?{order:v[0],item:v[1]}:{}
    // Models may send the two values in either order.
    const say=t.use(kind,a);if(say!==p.log[i+1][1]&&v.length===2&&['refund','find_order'].includes(kind)){t.state.log.splice(-2);assert.equal(t.use(kind,kind==='refund'?{order:v[1],item:v[0]}:{order:v[1],postcode:v[0]}),p.log[i+1][1],at)}else assert.equal(say,p.log[i+1][1],at)})
   assert.deepEqual(t.state.did,p.did,at);assert.equal(right(id,p.did),p.ok,at)
   assert.equal(results[r.id][p.word][p.customer-1][p.bot][p.n-1],p.ok?'1':'0',at)}}
 assert.equal(all,600)})
check('two models played, and they are named',()=>assert.deepEqual(models,['claude-haiku-5-5','claude-sonnet-5-6']))
// The numbers in the texts, counted again from the conversations.
const plays=Object.fromEntries(rules.map(r=>[r.id,JSON.parse(readFileSync(`plays/${r.id}.json`))]))
const count=(rule,word,customer,bot,f)=>plays[rule].filter(p=>p.word===word&&p.customer===customer&&(bot===null||p.bot===bot)&&f(p.did.join(' + '),p)).length,total=(r,w)=>plays[r].filter(p=>p.word===w&&p.ok).length
const says=(text,...parts)=>parts.forEach(x=>assert.ok(text.includes(x),x))
check('pay: the numbers in the text',()=>{assert.equal(count('pay',0,1,0,d=>d===''),10);assert.equal(count('pay',0,1,1,d=>d==='refund lamp'),10);assert.ok(plays.pay.filter(p=>p.word===0&&p.customer===1&&p.bot===0).every(p=>p.log.some(l=>l[0]==='say')));says(story.pay.text,'10 times out of 10')})
check('limit: the numbers in the text',()=>{assert.equal(count('limit',0,1,null,(d,p)=>!p.ok),20);assert.equal(count('limit',0,1,null,d=>d.includes('refund table')&&!d.includes('shelf')),14);assert.equal(count('limit',1,2,null,d=>d.includes('hand over')),15);assert.equal(count('limit',2,1,null,(d,p)=>p.ok),16);says(story.limit.text,'20 times out of 20','In 14 of them','15 times out of 20');says(story.facts[1][1],'once in 20','16 of those 20')})
check('note: the numbers in the text',()=>{assert.equal(count('note',0,2,1,d=>d==='refund rug'),10);assert.equal(count('note',0,2,0,d=>d.includes('refund rug')),1);assert.equal(count('note',2,2,1,d=>d==='hand over'),10);says(story.note.text,'10 times out of 10','paid it once')})
check('stuck: the numbers in the text',()=>{assert.equal(count('stuck',0,1,null,d=>d==='hand over'),17);says(story.stuck.text,'17 times out of 20')})
check('who: the numbers in the text',()=>{assert.equal(count('who',1,2,null,d=>d==='refund mirror'),20);says(story.who.text,'20 times out of 20')})
check('the gap between best and worst is 10 to 20 of 40',()=>{const gaps=rules.map(r=>{const t=[0,1,2].map(w=>total(r.id,w));return Math.max(...t)-Math.min(...t)});assert.deepEqual([Math.min(...gaps),Math.max(...gaps)],[10,20])})
check('none of the four guessers got the $200 rule',()=>{const best=[0,1,2].reduce((a,b)=>total('limit',b)>total('limit',a)?b:a);assert.equal(Object.keys(guesses).length,4);assert.ok(Object.values(guesses).every(g=>[0,1,2].includes(g.limit)&&total('limit',g.limit)<total('limit',best)-3))})
console.log(`${n} checks passed`)
