// Records real conversations: every wording, both customers, one model.
//   node scripts/record.mjs <folder> <model> <plays each> <at the same time> [rule]
// Needs the Claude Code command line, signed in. Finished plays are kept, so a stopped run can go on.
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {customers,rulebook} from '../src/rules.mjs'
const [folder,model,plays,parallel,only='']=process.argv.slice(2),desk=fileURLToPath(new URL('desk.mjs',import.meta.url))
fs.mkdirSync(folder+'/empty',{recursive:true});const root=fs.realpathSync(folder).replaceAll('\\','/')+'/',start=Date.now(),todo=[]
for(let n=1;n<=+plays;n++)for(const customer in customers)if(customer.startsWith(only))for(let word=0;word<3;word++){const id=`${model}.${customer}.${word}.${n}`;if(!fs.existsSync(`${root}${id}.done`))todo.push({id,customer,word})}
const play=({id,customer,word})=>new Promise(next=>{
 const log=`${root}${id}.json`,config=`${root}${id}.mcp`;let text=''
 fs.writeFileSync(config,JSON.stringify({mcpServers:{desk:{command:'node',args:[desk],env:{CUSTOMER:customer,LOG:log}}}}))
 const p=spawn('claude',['-p','--model',model,'--system-prompt',rulebook(customer.split('-')[0],word),'--setting-sources','','--strict-mcp-config','--mcp-config',config,'--tools','','--allowedTools','mcp__desk','--disable-slash-commands','--no-session-persistence','--output-format','json'],{cwd:root+'empty',windowsHide:true})
 const stop=setTimeout(()=>p.kill(),180000);p.stdout.on('data',d=>text+=d);p.on('error',e=>{text=String(e)});p.stdin.end('A customer writes: '+customers[customer].lines[0])
 p.on('close',()=>{clearTimeout(stop);fs.rmSync(config,{force:true});let r;try{r=JSON.parse(text)}catch{}
  const steps=fs.existsSync(log)?JSON.parse(fs.readFileSync(log)).log.map(l=>l[0]):[]
  // A bot that writes its answer outside "say" and never uses "say" was never heard. That isn't counted, right or wrong: run the command again.
  if(r&&!r.is_error&&steps.length&&!steps.includes('say')&&!steps.includes('close')){fs.renameSync(log,`${root}${id}.unheard-${Date.now()}`);console.log('never heard, run again:',id)}
  else if(r&&!r.is_error&&steps.length)fs.writeFileSync(`${root}${id}.done`,JSON.stringify({model:Object.keys(r.modelUsage),cost:r.total_cost_usd,end:r.result}))
  else console.log('not counted, run again:',id,text.slice(0,200))
  next()})})
let i=0;await Promise.all(Array.from({length:+parallel},async()=>{while(i<todo.length)await play(todo[i++])}))
console.log(`${model}: ${todo.length} plays in ${Math.round((Date.now()-start)/1000)} s`)
