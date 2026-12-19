import {Fragment} from 'react';
export function renderCopy(text?:string){
 return text?.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((chunk,i)=>{
  const link=chunk.match(/^\[([^\]]+)\]\(((?:https?:\/\/|\/|mailto:|#)[^)]+)\)$/);
  if(link)return <a key={i} href={link[2]}>{link[1]}</a>;
  if(chunk.startsWith('**')&&chunk.endsWith('**'))return <strong key={i}>{chunk.slice(2,-2)}</strong>;
  return <Fragment key={i}>{chunk}</Fragment>;
 });
}
