// Draws share.png, the picture for shared links and the README, from the page itself.
import {chromium} from 'playwright-core'
import {serve} from '../test/serve.mjs'
const site=await serve(),browser=await chromium.launch(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})
const p=await browser.newPage({viewport:{width:1200,height:630},reducedMotion:'reduce'})
await p.goto(site.url);for(const word of [0,0,0,0,1]){await p.click(`[data-word="${word}"]`);await p.click('#next')}
await p.addStyleTag({content:'header,#all,footer,.built ol,.built .sum,.built p,.built button{display:none!important}body{padding:22px!important}.sheet{max-width:none!important;height:586px;padding:30px 44px!important;display:grid;align-items:center}.built{grid-template-columns:660px 1fr!important;gap:44px!important}#built{font-size:0!important}#built:before{content:"Exactly\\A what you\\A said";white-space:pre;font-size:82px;line-height:.98;letter-spacing:-.04em}'})
await p.evaluate(()=>scrollTo(0,0));await p.screenshot({path:'share.png'});await browser.close();site.close()
