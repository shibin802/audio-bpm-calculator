'use client';
import {useState,useRef} from 'react';
import {Field,PrimaryAction} from '../Layout';
import type {UiStrings} from '@/lib/ui-strings';
export default function MessageForm({u}:{u:UiStrings}){
 const [status,setStatus]=useState('');
 const ticket=useRef('');
 const busy=status===u.sendingNote;
 return <form className="message" data-shipsite-contact="" onChange={()=>{ticket.current='';if(!busy)setStatus('')}} onSubmit={async e=>{
  e.preventDefault(); if(busy)return;
  const form=e.currentTarget;
  setStatus(u.sendingNote);
  try{
   ticket.current ||= crypto.randomUUID();
   const response=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':ticket.current},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
   if(!response.ok||!(await response.json()).ok)throw Error();
   form.reset();ticket.current='';setStatus(u.sentNote);
  }catch{setStatus(u.failedNote)}
 }}>
 <Field label={u.replyAddress} htmlFor="email"><input id="email" type="email" name="email" autoComplete="email" required maxLength={254} readOnly={busy}/></Field>
 <Field label={u.subjectText} htmlFor="subject"><input id="subject" name="subject" required maxLength={160} readOnly={busy}/></Field>
 <Field label={u.messageText} htmlFor="message"><textarea id="message" name="message" required maxLength={5000} rows={4} readOnly={busy}/></Field>
 <PrimaryAction type="submit" disabled={busy} aria-busy={busy}>{busy?u.sendingNote:u.sendNote}</PrimaryAction>
 <p data-shipsite-status="" role="status" aria-live="polite">{status}</p></form>;
}
