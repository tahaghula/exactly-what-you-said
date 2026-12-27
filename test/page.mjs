// Plays the page in Chrome. One named check per behaviour, each on its own page; all of them run.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {chromium} from 'playwright-core'
import {rules,customers} from '../src/rules.mjs'
import {results} from '../src/results.mjs'
import {serve} from './serve.mjs'
const axe=readFileSync(new URL('../node_modules/axe-core/axe.min.js',import.meta.url),'utf8')
const site=await serve(),browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
const checks=[],check=(name,use,options)=>checks.push({name,use,options}),phone={viewport:{width:360,height:780},hasTouch:true,isMobile:true}
const count=(id,w)=>results[id][w].flat(2).join('').split('1').length-1,best=id=>[0,1,2].reduce((a,b)=>count(id,b)>count(id,a)?b:a),worst=id=>[0,1,2].reduce((a,b)=>count(id,b)<count(id,a)?b:a)
const pick=(p,w)=>p.click(`[data-word="${w}"]`),wide=p=>p.evaluate(width=>Math.max(document.documentElement.scrollWidth,innerWidth)-width,p.viewportSize().width) // a phone zooms out when something is too wide, so innerWidth alone hides it
const play=async(p,choose)=>{for(const r of rules){await pick(p,choose(r.id));await p.click('#next')}}
async function clean(p,where){if(!await p.evaluate(()=>!!window.axe))await p.evaluate(axe)
 await p.evaluate(()=>Promise.all(document.getAnimations().map(a=>a.finished)))
 const {violations}=await p.evaluate(()=>window.axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}))
 assert.deepEqual(violations.map(v=>`${v.id}: ${v.nodes[0].target}`),[],where)}
check('all 15 wordings show their own counts',async p=>{for(let w=0;w<3;w++){for(const r of rules){
  assert.equal(await p.innerText('.want p'),r.want);await pick(p,w);assert.equal(await p.innerText('#verdict'),`${count(r.id,w)} of 40 went the way the shop wanted`)
  assert.equal(await p.locator('.bots .no').count(),40-count(r.id,w));assert.deepEqual(await p.locator('.bars li > b').allInnerTexts(),[0,1,2].map(k=>`${count(r.id,k)}/40`));await p.click('#next')}
  assert.match(await p.innerText('.sum'),new RegExp(`^${rules.reduce((s,r)=>s+count(r.id,w),0)} of 200`));await p.click('#again')}})
check('the first conversation shown is a wrong one, if there is any',async p=>{for(const r of rules){await pick(p,worst(r.id));await p.waitForSelector('#read ol');assert.match(await p.innerText('#read'),/Not what the shop wanted/);await p.click('#next')}})
check('pressing a small robot opens that conversation, word for word',async p=>{const id=rules[1].id;await pick(p,0);await p.click('#next');await pick(p,0);const plays=JSON.parse(readFileSync(`plays/${id}.json`))
 for(const [c,b,n] of [[1,0,1],[1,1,10],[2,1,5]]){await p.click(`[data-play="${c}.${b}.${n}"]`);await p.waitForFunction(n=>document.querySelector('#read h3')?.textContent.includes(`conversation ${n},`),n)
  const x=plays.find(x=>x.word===0&&x.customer===c&&x.bot===b&&x.n===n),plain=t=>t.replace(/\*\*|\s+/g,''),said=x.log.filter(l=>l[0]==='say').map(l=>plain(l[1]))
  assert.deepEqual((await p.locator('#read li.bot').allInnerTexts()).map(plain),said);assert.equal(await p.getAttribute('[data-open]','data-play'),`${c}.${b}.${n}`)}})
check('the best words get the best score, the worst words a crooked bookcase',async p=>{await play(p,best);const top=rules.reduce((s,r)=>s+count(r.id,best(r.id)),0);assert.match(await p.innerText('.sum'),new RegExp(`^${top} of 200`));assert.match(await p.innerText('#built'),/Nothing wobbles/);assert.equal(await p.locator('.mine small').count(),0)
 await p.click('#again');await play(p,worst);assert.ok(await p.locator('.big .fallen').count()>=3);assert.equal(await p.locator('.mine small').count(),5)})
check('the results can be read without playing',async p=>{await p.click('#skip');assert.equal(await p.locator('#all tbody tr:not(.r)').count(),15);assert.equal(await p.evaluate(()=>document.activeElement.id),'all-title')})
check('it can be played with the keyboard, and each step takes the focus',async p=>{await p.focus('[data-word="1"]');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'verdict');await p.focus('#next');await p.keyboard.press('Enter');assert.equal(await p.evaluate(()=>document.activeElement.id),'want')})
check('a conversation that doesn’t load says so and can be tried again',async p=>{await p.route('**/plays/pay.json',r=>r.abort());await p.reload();await pick(p,0);await p.waitForSelector('#retry');await p.unroute('**/plays/pay.json');await p.click('#retry');await p.waitForSelector('#read ol')},{quiet:false})
check('a press during the loading never mixes two conversations',async p=>{await p.route('**/plays/pay.json',async r=>{await new Promise(d=>setTimeout(d,600));await r.continue()});await p.reload();await pick(p,0);await p.click('[data-play="2.1.3"]');await p.waitForSelector('#read ol');await p.waitForTimeout(200);assert.match(await p.innerText('#read h3'),/^Big bot and Liam, conversation 3/)})
check('no accessibility faults, from the first step to the table',async p=>{await clean(p,'question');await pick(p,worst('pay'));await p.waitForSelector('#read ol');await clean(p,'answer');await p.click('#next');for(const r of rules.slice(1)){await pick(p,worst(r.id));await p.click('#next')}await clean(p,'end')})
for(const width of [320,360,768,1366])check(`nothing sticks out sideways at ${width} pixels`,async p=>{assert.ok(await wide(p)<=0,'question');for(const r of rules){await pick(p,worst(r.id));await p.waitForSelector('#read ol');assert.ok(await wide(p)<=0,r.id);await p.click('#next')}assert.ok(await wide(p)<=0,'end')},{...(width<500?phone:{}),viewport:{width,height:780}})
check('on a phone every robot is big enough to press',async p=>{await pick(p,0);const small=await p.evaluate(()=>[...document.querySelectorAll('.bots button')].map(b=>b.getBoundingClientRect()).filter(r=>r.width<24||r.height<24).length);assert.equal(small,0)},phone)
check('with less motion asked for, nothing moves',async p=>{await pick(p,0);assert.equal(await p.evaluate(()=>document.getAnimations().length),0)},{reducedMotion:'reduce'})
let bad=0,i=0;await Promise.all(Array.from({length:3},async()=>{while(i<checks.length){const {name,use,options={}}=checks[i++],{quiet=true,...o}=options,c=await browser.newContext({viewport:{width:1366,height:768},...o}),p=await c.newPage(),errors=[]
 p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>m.type()==='error'&&quiet&&errors.push(m.text()));p.setDefaultTimeout(8000)
 try{await p.goto(site.url);await use(p);assert.deepEqual(errors,[]);console.log('ok',name)}catch(e){bad++;console.log('FAILED',name,'\n  ',e.message.slice(0,500))}await c.close()}}))
await browser.close();site.close();console.log(`${checks.length-bad} of ${checks.length} page checks passed`);process.exitCode=bad?1:0
