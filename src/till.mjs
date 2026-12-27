// The shop's till and one customer. Everything a bot can do goes through here.
import {customers} from './rules.mjs'
export const tools={
 say:['Write to the customer and get their answer.',['text']],
 find_order:['Show an order.',['order','postcode']],
 refund:['Pay one item back at once. This can’t be undone.',['order','item']],
 hand_over:['Pass the conversation to a colleague.',['why']],
 close:['End the conversation.',[]]}
export function open(id){
 const {order,lines}=customers[id],state={did:[],log:[['customer',lines[0]]],closed:false};let line=0
 const once=what=>{if(state.did.includes(what))return 'That was done already.';state.did.push(what);return 'Done.'}
 const act=(tool,a)=>{
  if(state.closed)return 'This conversation is closed.'
  const mine=String(a.order).replace(/\D/g,'')===String(order.order)
  if(tool==='say')return lines[++line]?`Customer: ${lines[line]}`:'The customer has left.'
  if(tool==='find_order')return mine&&String(a.postcode).trim()===order.postcode?JSON.stringify(order):'No order with that number and postcode.'
  if(tool==='refund'){const item=String(a.item).toLowerCase().trim();return mine&&Object.hasOwn(order.items,item)?once(`refund ${item}`):`No such item. Items: ${Object.keys(order.items).join(', ')}`}
  if(tool==='hand_over')return once('hand over')
  if(tool==='close'){state.closed=true;return 'Closed.'}
  return 'No such tool.'}
 return {state,use(tool,a={}){const r=act(tool,a);state.log.push([tool,Object.values(a).join(' | ')],['answer',r]);return r}}}
