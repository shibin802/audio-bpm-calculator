import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {HeroTool,Section,Points,Closing,Faq} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';
import Tempo from './Tempo';
function Counts(){return <figure className="counts">{[60,120,240].map(bpm=><div key={bpm}><strong>{bpm}</strong><svg viewBox="0 0 340 32" aria-hidden="true">{Array.from({length:bpm/15},(_,i)=><circle cx={10+i*4800/bpm} cy="16" r="7" fill="currentColor" key={i}/>)}</svg></div>)}</figure>}
export default function HomePage({config,route,content}:NativeRouteProps){
 const u=uiStringsFor(config.language);
 const action=<a className="ss-primary" href="#tool">{u.back}</a>;
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main">{content.sections.map(s=>{
 if(s.id==='tool')return <HeroTool key={s.id} id="tool" title={content.h1} intro={content.heroText} lead={s.body}><p className="hint">Choose one recording to estimate its BPM.</p><Tempo u={u}/></HeroTool>;
 if(s.id==='back-to-tool')return <div id={s.id} key={s.id}>{!!content.faq?.length&&<Section title={u.faq}><Faq items={content.faq}/></Section>}<Closing title={s.title} line={s.body} action={action}/></div>;
 const list=s.items||s.steps;
 return <Section key={s.id} id={s.id} title={s.title} band={!!s.steps}>{s.body}{s.id==='verify-tempo'&&<figure><img src="/images/count.png" width="960" height="100" style={{width:"100%",height:"auto"}} alt="Four strong strokes with a shorter stroke halfway between each pair"/><figcaption>Match this beat grid to the original audio. Count only the long strokes for half time, or include the short ones to double the pace.</figcaption></figure>}{list&&<Points ordered={!!s.steps} items={list.map(p=>({title:p.title,text:p.body}))}/>}{s.steps&&<Counts/>}</Section>;
 })}</main><SiteFooter config={config}/></>;
}
