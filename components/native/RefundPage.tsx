import {renderCopy} from './renderCopy';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Container,Points,Faq} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';

export default function RefundPage({config,route,content}:NativeRouteProps){
 const u=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside"><article>
 <Container><div className="insideTitle"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></div></Container>
 {content.sections.map(s=><Section key={s.id} title={s.title} id={s.id} band={!!s.items}>{s.body}{s.items&&<Points items={s.items.map(p=>({title:p.title,text:p.body}))}/>}</Section>)}
 </article></main><SiteFooter config={config}/></>;
}
