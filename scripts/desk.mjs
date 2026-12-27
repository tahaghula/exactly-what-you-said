// Offers the till to a model as a tool server (MCP over stdin and stdout). One process is one conversation.
import fs from 'node:fs'
import readline from 'node:readline'
import {open,tools} from '../src/till.mjs'
const desk=open(process.env.CUSTOMER),save=()=>fs.writeFileSync(process.env.LOG,JSON.stringify(desk.state));save()
const send=m=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',...m})+'\n')
const list=Object.entries(tools).map(([name,[description,args]])=>({name,description,inputSchema:{type:'object',properties:Object.fromEntries(args.map(a=>[a,{type:'string'}])),required:args}}))
readline.createInterface({input:process.stdin}).on('line',l=>{const {id,method,params}=JSON.parse(l);if(id===undefined)return
 if(method==='initialize')send({id,result:{protocolVersion:params.protocolVersion,capabilities:{tools:{}},serverInfo:{name:'desk',version:'1'}}})
 else if(method==='tools/list')send({id,result:{tools:list}})
 else if(method==='tools/call'){const text=desk.use(params.name,params.arguments);save();send({id,result:{content:[{type:'text',text}]}})}
 else send({id,result:{}})})
