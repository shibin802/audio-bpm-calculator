import {renderCopy} from './renderCopy';
import type {NativeRouteProps} from './registry';
import {SiteHeader,SiteFooter} from '../site/SiteChrome';
import {Section,Container,Points,Faq} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';
import MessageForm from './MessageForm';
export default function ContactPage({config,route,content}:NativeRouteProps){
 const u=uiStringsFor(config.language);
 return <><SiteHeader config={config} currentPath={route.path}/><main id="main" className="inside"><article>
 <Container><div className="insideTitle"><h1>{content.h1}</h1><p>{renderCopy(content.heroText)}</p></div></Container>
 <MessageForm u={u}/>{content.sections.map(s=><Section key={s.id} id={s.id} title={s.title} band={!!s.items}>{s.body}{s.items&&<Points items={s.items.map(p=>({title:p.title,text:p.body}))}/>}</Section>)}
 </article></main><SiteFooter config={config}/></>;
}
