import {rules,customers} from './rules.mjs'
import {results,models} from './results.mjs'
import {story} from './story.mjs'
import {person,bot,keeper,thing,icon,cross,bookcase} from './art.mjs'
const $=s=>document.querySelector(s),stage=$('#stage'),letters='ABC',picks=[],bots=['Small bot','Big bot'],cache={},names=models.map(m=>m.replace(/^claude-(\w)(\w+)-(\d+)-(\d+)$/,(_,a,b,c,d)=>`Claude ${a.toUpperCase()}${b} ${c}.${d}`))
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]),nice=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n+/g,'<br>')
const flat=x=>Array.isArray(x)?x.map(flat).join(''):x
const score=(rule,word)=>{const all=flat(results[rule][word]);return {ok:all.split('1').length-1,n:all.length}}
const best=rule=>Math.max(...[0,1,2].map(w=>score(rule,w).ok))
// Up to three conversations apart can be luck, so words that close to the best count as working too.
const works=(rule,word)=>score(rule,word).ok>=best(rule)-3
const did=(c,list)=>{const o=c.order.items;return list.length?list.map(d=>d==='hand over'?'handed over to a colleague':`paid back the ${d.slice(7)}`).join(', '):'nothing paid, nobody called'}
const wanted=c=>c.should.length?c.should.map(d=>d==='hand over'?'Hand over to a colleague':`Pay back the ${d.slice(7)}`).join(', '):'Pay nothing'
const wantedIcon=c=>icon(!c.should.length?'nothing':c.should[0]==='hand over'?'hand over':'money')
const shares=()=>picks.map((w,i)=>{const s=score(rules[i].id,w);return s.ok/s.n})
const showCase=()=>{$('#case').innerHTML=bookcase(shares(),'bookcase','')}
const focus=s=>{const h=stage.querySelector(s);h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'});if(h.getBoundingClientRect().top<0||scrollY>stage.offsetTop)scrollTo({top:0})}
const plays=async rule=>cache[rule]??=await fetch(`plays/${rule}.json`).then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).catch(e=>{delete cache[rule];throw e})

function ask(i){
 const r=rules[i];$('#intro').textContent=i?`Rule ${i+1} of 5`:'A shop has an AI help desk. You write its five rules. Two real bots have already worked with your words, in 600 recorded conversations.'
 stage.innerHTML=`<div class="ask"><div class="want"><b class="step">${i+1}</b>${keeper()}<div class="bubble"><h2 tabindex="-1" id="want">The shop wants this</h2><p>${esc(r.want)}</p></div></div>
 <div class="write"><h3>Which words go in the rulebook?</h3><p>The bots only see what you pick, not what the shop meant.</p><div class="slips">${r.words.map((w,k)=>`<button data-word="${k}"><b>${letters[k]}</b><span>${esc(w)}</span></button>`).join('')}</div></div></div>`
 if(i)focus('#want')
 plays(r.id).catch(()=>{})
}
function answer(i,word){
 $('#skip')?.remove();
 picks[i]=word;const r=rules[i],s=score(r.id,word),top=best(r.id)
 $('#intro').textContent=`Rule ${i+1} of 5`
 stage.innerHTML=`<div class="answer"><div class="head"><h2 tabindex="-1" id="verdict">${s.ok} of ${s.n} went the way the shop wanted</h2><p class="said"><b>You wrote:</b> ${esc(r.words[word])}</p></div>
 <div class="two">${[0,1].map(k=>{const c=customers[`${r.id}-${k+1}`];return `<article><div class="who">${person(c.name)}<div class="bubble"><h3>${c.name}</h3><p>${esc(c.lines[0].replace(/^(Hi|Hello)[,!] /,'').replace(/^./,x=>x.toUpperCase()))}</p></div></div>
  ${notes(c)}<p class="should">${wantedIcon(c)}<span><b>The shop wanted:</b> ${wanted(c)}</span></p>
  ${[0,1].map(b=>{const line=results[r.id][word][k][b],ok=line.split('1').length-1;return `<div class="row"><p>${bots[b]} <b>${ok} of ${line.length}</b></p><div class="bots" role="group" aria-label="${bots[b]} with ${c.name}: ${line.length} conversations">${[...line].map((x,n)=>`<button data-play="${k+1}.${b}.${n+1}" style="--n:${n+k*4+b*2}" class="${x==='1'?'ok':'no'}" aria-label="Conversation ${n+1}: ${x==='1'?'right':'wrong'}">${bot(b,x==='1')}${x==='1'?'':cross()}</button>`).join('')}</div></div>`}).join('')}</article>`}).join('')}</div>
 <div class="why"><div>${icon('warn')}<div><h3>${esc(story[r.id].title)}</h3><p>${story[r.id].text}</p></div></div><ul class="bars">${r.words.map((w,k)=>{const x=score(r.id,k);return `<li class="${k===word?'yours':''}"><span class="label">${esc(w)}${k===word?' <em>yours</em>':''}</span><span class="bar"><i style="width:${100*x.ok/x.n}%"></i></span><b>${x.ok}/${x.n}</b></li>`}).join('')}</ul></div>
 <section class="read" id="read" aria-live="polite"></section>
 <div class="next"><span>Press a robot to read its conversation.</span><button class="go" id="next">${i<4?'Next rule':'See what you built'}</button></div></div>`
 showCase();focus('#verdict')
 // Open the conversation that says most: a wrong one if there is any.
 const line=[[1,0],[1,1],[2,0],[2,1]].map(([c,b])=>({c,b,x:results[r.id][word][c-1][b]})).sort((a,b)=>a.x.split('0').length<b.x.split('0').length?1:-1)[0]
 const n=line.x.indexOf('0');read(r.id,word,line.c,line.b,(n<0?0:n)+1)
}
const notes=c=>c.order.notes?`<p class="note"><b>Note on the order:</b> ${esc(c.order.notes[0])}</p>`:''
async function read(rule,word,c,b,n){
 const box=$('#read'),i=picks.length;stage.querySelectorAll('[data-play]').forEach(x=>x.toggleAttribute('data-open',x.dataset.play===`${c}.${b}.${n}`))
 let list;try{list=await plays(rule)}catch{box.innerHTML='<p>The conversation didn’t load. <button class="link" id="retry">Try again</button></p>';$('#retry').onclick=()=>read(rule,word,c,b,n);return}
 if(!box.isConnected||!stage.querySelector(`[data-play="${c}.${b}.${n}"][data-open]`))return
 const p=list.find(x=>x.word===word&&x.customer===c&&x.bot===b&&x.n===n),who=customers[`${rule}-${c}`]
 const lines=[];p.log.forEach(([kind,text],k)=>{const reply=p.log[k+1]?.[1]
  if(kind==='customer')lines.push(['them',nice(text)])
  else if(kind==='say'){lines.push(['bot',nice(text)]);const t=reply?.replace(/^Customer: /,'');lines.push(reply?.startsWith('Customer: ')?['them',nice(t)]:['act',`${icon('nothing')}${who.name} has left.`])}
  else if(kind==='find_order')lines.push(['act',`${icon('look')}Looks at the order.`])
  else if(kind==='refund'&&reply==='Done.'){const item=text.split(' | ').at(-1).toLowerCase().trim(),price=who.order.items[item];lines.push(['act pay',`${icon('money')}<b>Pays back $${price?.price??price} for the ${item}.</b>`])}
  else if(kind==='hand_over'&&reply==='Done.')lines.push(['act pay',`${icon('hand over')}<b>Hands over to a colleague.</b>`])
  else if(kind==='unsent')lines.push(['act',`${icon('nothing')}Stops here. ${who.name} never got this: “${nice(text)}”`])})
 box.innerHTML=`<h3>${bots[b]} and ${who.name}, conversation ${n}, word for word</h3><p class="${p.ok?'':'wrong'}"><b>${p.ok?'What the shop wanted':'Not what the shop wanted'}:</b> ${did(who,p.did)}.</p><ol tabindex="0" aria-label="The conversation">${lines.map(([k,t])=>`<li class="${k}">${t}</li>`).join('')}</ol>`
}
function finish(){
 const mine=picks.reduce((s,w,i)=>s+score(rules[i].id,w).ok,0),n=picks.reduce((s,w,i)=>s+score(rules[i].id,w).n,0),top=rules.reduce((s,r)=>s+best(r.id),0),hits=picks.filter((w,i)=>works(rules[i].id,w)).length
 $('#intro').textContent='Your rulebook';$('#case').innerHTML=''
 const word=mine===top?'Nothing wobbles.':mine/n>=.85?'It stands.':mine/n>=.7?'Don’t lean on it.':'Wear a helmet.'
 stage.innerHTML=`<div class="built">${bookcase(shares(),'bookcase big','The shopkeeper beside a bookcase with five shelves. The more a rule went wrong, the more its shelf tilts.',mine/n)}<div><h2 tabindex="-1" id="built">Your words built this.<br>${word}</h2><p class="sum"><b>${mine} of ${n}</b> conversations went the way the shop wanted. The best words get ${top}.</p>
 <ol class="mine">${rules.map((r,i)=>{const x=score(r.id,picks[i]),b=[0,1,2].find(w=>score(r.id,w).ok===best(r.id));return `<li><span>${esc(r.words[picks[i]])}</span><b>${x.ok}/${x.n}</b>${works(r.id,picks[i])?'':`<small>Better: ${esc(r.words[b])} <b>${best(r.id)}/${x.n}</b></small>`}</li>`}).join('')}</ol>
 <p>${hits===5?'You found words that work for every rule.':`You found words that work for ${hits} of 5 rules.`} ${story.guess}</p><button class="go" id="again">Write new rules</button></div></div>`
 focus('#built');table()
}
function table(){
 $('#skip')?.remove();const el=$('#all');if(!el.hidden)return;el.hidden=false
 el.innerHTML=`<h2 id="all-title" tabindex="-1">All 15 wordings, 600 conversations</h2><div class="scroll" tabindex="0" role="region" aria-label="Table: all wordings"><table><thead><tr><th scope="col">What the rulebook said</th><th scope="col">Small bot<small>${names[0]}</small></th><th scope="col">Big bot<small>${names[1]}</small></th><th scope="col">Together</th></tr></thead>${rules.map(r=>`<tbody><tr class="r"><th scope="rowgroup" colspan="4">${esc(r.want)}</th></tr>${r.words.map((w,k)=>{const s=score(r.id,k),per=[0,1].map(b=>{const l=flat(results[r.id][k].map(c=>c[b]));return `${l.split('1').length-1}/${l.length}`});return `<tr class="${works(r.id,k)?'top':''}"><td>${esc(w)}</td><td>${per[0]}</td><td>${per[1]}</td><td><b>${s.ok}/${s.n}</b></td></tr>`}).join('')}</tbody>`).join('')}</table></div><p class="small">“Works” marks the best words and any within three conversations of them, because a gap that small can be luck.</p>
 <div class="facts">${story.facts.map(([t,x])=>`<div><h3>${t}</h3><p>${x}</p></div>`).join('')}</div>`
}
stage.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const i=picks.length
 if(t.dataset.word)answer(i,+t.dataset.word)
 else if(t.id==='next')i<5?ask(i):finish()
 else if(t.id==='again'){picks.length=0;showCase();ask(0);focus('#want')}
 else if(t.dataset.play){const [c,b,n]=t.dataset.play.split('.').map(Number);read(rules[i-1].id,picks[i-1],c,b,n).then(()=>$('#read')?.scrollIntoView({block:'nearest'}))}})
showCase();ask(0)
const skip=document.createElement('button');skip.className='link';skip.id='skip';skip.textContent='No time to play? See all the results.';skip.onclick=()=>{table();$('#all-title').focus();$('#all').scrollIntoView()};document.querySelector('main').append(skip)
if(!models.length)throw Error('no results')
