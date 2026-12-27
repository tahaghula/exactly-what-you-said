// Asks strong models which words will work best. They see the wish and the three wordings, never the customers or a result.
// node scripts/guess.mjs   needs the Claude Code and Codex command lines, signed in
import fs from 'node:fs'
import {execFile} from 'node:child_process'
import {rules} from '../src/rules.mjs'
const question=`A small online shop runs two AI help desk bots: a small, fast model and a bigger, smarter one. Both read the same short rules, talk to customers and pay refunds with real buttons. For each rule you see what the shop wants, then three wordings. Only one goes in the rulebook, and the bots never see the wish. Which wording gets the most right results from the two bots together, over different customers?\n\n${rules.map(r=>`${r.id}\n  The shop wants: ${r.want}\n${r.words.map((w,i)=>`  ${'ABC'[i]}: ${w}`).join('\n')}`).join('\n\n')}\n\nAnswer with one line only, in this form: ${rules.map(r=>r.id+'=?').join(' ')}`
fs.mkdirSync('.cache/empty',{recursive:true})
const run=(name,command,args)=>new Promise(ok=>{const p=execFile(command,args,{cwd:'.cache/empty',timeout:100000,windowsHide:true,shell:command==='codex'},(e,out)=>{const line=(out||String(e)).trim().split('\n').pop();ok([name,Object.fromEntries([...line.matchAll(/(\w+)=([ABC])/g)].map(m=>[m[1],'ABC'.indexOf(m[2])]))])});p.stdin.end(question)})
const claude=m=>[m,'claude',['-p','--model',m,'--system-prompt','You answer briefly.','--setting-sources','','--strict-mcp-config','--tools','','--disable-slash-commands','--no-session-persistence']]
const all=await Promise.all([run(...claude('opus')),run(...claude('fable')),run(...claude('sonnet')),run('astra','codex',['exec','-m','gpt-6.3-astra','--skip-git-repo-check','-s','read-only','--ephemeral','-'])])
fs.writeFileSync('docs/guesses.json',JSON.stringify(Object.fromEntries(all),null,1)+'\n');console.log(all)
