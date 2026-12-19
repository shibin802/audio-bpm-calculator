import {chromium,webkit} from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
const {SHIPSITE_BROWSER:engine,SHIPSITE_URL:url,SHIPSITE_FIXTURES:manifest}=process.env;
const report={controls:[],overflow:[],consoleErrors:[],failedRequests:[],realInput:[]};
const browser=await (engine==='webkit'?webkit:chromium).launch();
const check=(name,ok,detail='')=>{report.controls.push({name,ok:!!ok,detail}); if(!ok)process.exitCode=1};
function beat(){
 const rate=22050,n=rate*32,b=Buffer.alloc(44+2*n);
 b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);
 for(let i=0;i<n;i++){const t=i/rate%.5;b.writeInt16LE(Math.round(26000*Math.sin(660*t)*Math.exp(-45*t)),44+2*i)}
 return {name:'practice.wav',mimeType:'audio/wav',buffer:b};
}
async function run(phone){
 const width=phone?390:1440;
 const p=await browser.newPage({viewport:{width,height:phone?844:900},isMobile:phone,hasTouch:phone});
 if(phone)await p.addInitScript(()=>{delete Navigator.prototype.gpu});
 await p.addInitScript(()=>{window.sessions=[]; if(!window.AudioBufferSourceNode||!window.OfflineAudioContext){
  const play=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...args){const media=this;window.sessions.push({get currentTime(){return media.currentTime},get state(){return media.paused?'closed':'running'}});return play.apply(media,args)};return
 } const connect=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.duration>1)window.sessions.push(this.context);return connect.apply(this,args)}});
 p.on('console',m=>{if(m.type()==='error'&&!/report.only/i.test(m.text()))report.consoleErrors.push(m.text())});
 p.on('pageerror',e=>report.consoleErrors.push(e.message));
 const bad=(r,m)=>{if(new URL(r.url()).origin===new URL(url).origin)report.failedRequests.push([r.url(),m])};
 p.on('requestfailed',r=>bad(r,r.failure()?.errorText));p.on('response',r=>{if(r.status()>=400)bad(r,r.status())});
 const overflow=async()=>{if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))report.overflow.push([width,p.url()])};
 const go=async route=>{await p.goto(new URL(route,url).href);await p.waitForTimeout(450);await overflow()};
 await go('/');
 const upload=p.locator('.pick input'), read=async()=>parseFloat(await p.locator('.equation strong').innerText());
 const within=async()=>check('first screen '+width,await p.locator('.pick,.answer button,.answer select,.equation,.seek').evaluateAll(nodes=>nodes.every(n=>n.getBoundingClientRect().bottom<=innerHeight&&n.getBoundingClientRect().top>=0)));
 if(engine==='chromium'){
  const m=JSON.parse(fs.readFileSync(manifest,'utf8')), key=m.assignments.find(a=>a.tool==='tempo').fixture, f=m.fixtures[key];
  const start=Date.now();await upload.setInputFiles(path.join(process.cwd(),m.dir,f.file));
  await p.locator('.answer,.ss-tool [role=alert]').first().waitFor({timeout:480000});
  const bpm=await read(),expected=[f.truth.bpm].flat().map(Number);
  const ok=expected.some(n=>[n,n/2,n*2].some(x=>Math.abs(bpm-x)<=2));
  if(!phone)report.realInput.push({tool:'tempo',fixtures:[key],finished:true,ok,seconds:(Date.now()-start)/1000,detail:`${bpm} BPM vs ${expected}`});
  check('recording '+width,ok,String(bpm));await within();await overflow();
 }
 await go('/');await p.locator('[data-shipsite-example]').click();await p.locator('.answer').waitFor();
 const sample=await read();check('example '+width,Math.abs(sample-104)<=2,String(sample));await within();await overflow();
 await upload.setInputFiles(beat());await p.getByText('practice.wav',{exact:true}).waitFor();await p.locator('.answer').waitFor();
 check('pulse '+width,(await read())===120);await within();await overflow();
 const candidates=p.locator('.listen select').first(),factor=p.locator('.listen select').last();
 if(await p.locator('.listen select').count()>1){await candidates.selectOption('1');check('alternative',await read()===parseFloat(await candidates.locator('option:checked').innerText()));await candidates.selectOption('0')}
 for(const f of [.5,2,1]){await factor.selectOption(String(f));check('factor '+f,await read()===120*f)}
 const btn=p.locator('.listen button'), slider=p.locator('.seek input');await btn.click();
 await p.waitForFunction(()=>window.sessions.at(-1)?.currentTime>.3&&+document.querySelector('.seek input').value>.1);
 check('play',await btn.innerText()==='Pause'&&await p.evaluate(()=>window.sessions.at(-1).state==='running'));
 await slider.press('Home');await slider.press('ArrowRight');await slider.click({position:{x:Math.round((await slider.boundingBox()).width*.55),y:20}});
 await p.waitForFunction(()=>+document.querySelector('.seek input').value>14&&window.sessions.at(-1)?.currentTime>.15);
 check('seek',+await slider.inputValue()<23);await btn.click();await p.waitForFunction(()=>window.sessions.at(-1).state==='closed');
 const stopped=await slider.inputValue();await p.waitForTimeout(250);check('pause',stopped===await slider.inputValue()&&/Play/.test(await btn.innerText()));
 const copy=p.locator('.answer .ss-primary');await copy.click();await p.locator('.answer details').waitFor();check('copy',await copy.innerText()==='Copied'||await p.locator('.answer input[readonly]').inputValue()==='120');
 await p.locator('.answer summary').click();check('pricing link',await p.locator('.answer a').isVisible());
 await upload.setInputFiles({name:'broken.wav',mimeType:'audio/wav',buffer:Buffer.from('bad')});await p.locator('.ss-tool [role=alert]').waitFor();check('replace invalid',!await p.locator('.answer').count());
 await go('/contact/');for(const [id,value] of Object.entries({email:'check@example.com',subject:'Calculator verification',message:'Testing tempo support form. No reply required.'}))await p.fill('#'+id,value);
 await p.locator('form[data-shipsite-contact] button').click();await p.getByText('Message saved. Thank you.').waitFor();check('contact',await p.inputValue('#message')==='');
 for(const name of ['pricing','cookies','terms','refund','privacy'])await go('/'+name+'/');
 await p.close();
}
try{await run(false);if(engine==='chromium')await run(true)}catch(e){check('journey',false,String(e).slice(0,400))}finally{await browser.close()}
if(report.consoleErrors.length||report.failedRequests.length||report.overflow.length)process.exitCode=1;
console.log('VERIFY_LIVE '+JSON.stringify(report));
