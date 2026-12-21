import {BatchPlans} from './BatchPlans';
import {renderCopy} from './renderCopy';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Container,Points,Faq} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';

export default function PricingPage({config,route,content}:NativeRouteProps){
 const u=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside">
 <Container><div className="insideTitle"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></div></Container>
 {content.sections.map(s=><Section key={s.id} id={s.id} title={s.title}>{s.body}
{s.items&&<BatchPlans><div className="freePlan"><strong>{u.freeCost}</strong><ul>{s.items.map(p=><li key={p.title}><b>{p.title}</b> {renderCopy(p.body)}</li>)}</ul><a className="ss-primary" href="/">{u.back}</a></div></BatchPlans>}
{s.table&&<div className="ss-scroll"><table><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{s.table.rows.map((r,i)=><tr key={i}>{r.cells.map((c,j)=>j?<td key={j}>{c}</td>:<th key={j}>{c.replace(/ and /g,'\u00a0and ')}</th>)}</tr>)}</tbody></table></div>}
{s.id==='faq'&&content.faq&&<Faq items={content.faq}/>}</Section>)}
 </main><SiteFooter config={config}/></>;
}
