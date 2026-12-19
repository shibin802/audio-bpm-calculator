'use client';
import {useState,useRef,useEffect} from 'react';
import {Dropzone,ToolFrame,PrimaryAction} from '@/components/Layout';
import type {uiStringsFor} from '@/lib/ui-strings';
type Labels=ReturnType<typeof uiStringsFor>;
type Candidate={bpm:number;phase:number;weak:boolean};
type Answer={buffer:AudioBuffer; candidates:Candidate[]};
const clock=(time:number)=>`${Math.floor(time/60)}:${String(Math.floor(time%60)).padStart(2,'0')}`;

function Result({answer,u}:{answer:Answer;u:Labels}){
 const {buffer,candidates}=answer;
 const [pick,setPick]=useState(0),[factor,setFactor]=useState(1),[playing,setPlaying]=useState(false),[position,setPosition]=useState(0),[copy,setCopy]=useState(''),[error,setError]=useState(false);
 const live=useRef<{ctx:AudioContext;start:number;frame:number}|null>(null);
 const c=candidates[pick], speed=+(c.bpm*factor).toFixed(2), interval=60/speed;
 function stop(){
   const old=live.current; live.current=null;
   if(old){cancelAnimationFrame(old.frame);void old.ctx.close().catch(()=>{});}
   setPlaying(false);
 }
 useEffect(()=>()=>{const p=live.current;if(p){cancelAnimationFrame(p.frame);void p.ctx.close();}},[]);
 async function play(offset:number,period=interval,phase=c.phase){
   stop(); setError(false);
   if(offset>=buffer.duration) offset=0;
   let run;
   try{
     const ctx=new AudioContext();
     const session={ctx,start:0,frame:0};run=session;live.current=session;
     setPlaying(true);
     await ctx.resume();if(live.current!==session)return;
     const src=ctx.createBufferSource(),gain=ctx.createGain();src.buffer=buffer;gain.gain.value=.65;src.connect(gain).connect(ctx.destination);
     const click=ctx.createBuffer(1,Math.ceil(.045*ctx.sampleRate),ctx.sampleRate), data=click.getChannelData(0);
     for(let i=0;i<data.length;i++){const t=i/ctx.sampleRate;data[i]=.32*Math.sin(t*2*Math.PI*1500)*Math.exp(-t*120);}
     const begin=ctx.currentTime+.05; session.start=begin-offset;
     src.onended=()=>{if(live.current===session){stop();setPosition(0);}};
     src.start(begin,offset);
     // Schedule from the original timeline, not setInterval, so seeking and background tabs stay in sync.
     for(let beat=phase+Math.ceil((offset-phase)/period)*period;beat<buffer.duration;beat+=period){
       const tick=ctx.createBufferSource();tick.buffer=click;tick.connect(ctx.destination);tick.start(session.start+beat);
     }
     const update=()=>{if(live.current!==session)return;setPosition(Math.min(buffer.duration,Math.max(0,ctx.currentTime-session.start)));session.frame=requestAnimationFrame(update);};update();
   } catch {if(live.current===run||!run){stop();setError(true);}}
 }
 function change(n:number,f:number){setCopy('');setPick(n);setFactor(f);if(playing)void play(position,60/(candidates[n].bpm*f),candidates[n].phase);}
 async function confirm(){try{await navigator.clipboard.writeText(String(speed));setCopy('ok');}catch{setCopy('manual');}}
 return <section className="answer" data-tool-output="tempo" aria-label={u.result}>
  <div className="equation" key={speed}><span>60 ÷ {+interval.toFixed(4)} {u.seconds} {Math.abs(+interval.toFixed(4)-interval)<1e-8?'=':'≈'}</span> <strong>{speed} <small>{u.bpm}</small></strong></div>
  {c.weak&&<p>{u.weak}</p>}
  <div className="listen">
   {candidates.length>1&&<label>{u.candidate}<select value={pick} onChange={e=>change(+e.target.value,1)}>{candidates.map(({bpm},i)=><option key={i} value={i}>{bpm} {u.bpm}</option>)}</select></label>}
   <label>{u.tempo}<select value={factor} onChange={e=>change(pick,+e.target.value)}>{[1,.5,2].map((f,i)=><option value={f} key={f}>{[u.normal,u.half,u.double][i]}: {+(c.bpm*f).toFixed(2)} {u.bpm}</option>)}</select></label>
   <button className="ss-secondary" type="button" aria-pressed={playing} onClick={()=>playing?stop():void play(position)}>{playing?u.pause:u.play}</button>
  </div>
  <div className="seek"><output>{clock(position)}</output><input type="range" aria-label={u.seek} min="0" max={buffer.duration} step="0.1" value={position} onChange={e=>{const t=+e.target.value;setPosition(t);if(playing)void play(t);}}/><span>{clock(buffer.duration)}</span></div>
  {error&&<p role="alert">{u.playError}</p>}
  <PrimaryAction onClick={confirm}>{copy==='ok'?u.copied:u.copy}</PrimaryAction>
  {copy==='manual'&&<label>{u.manual}<input type="text" value={speed} readOnly onFocus={e=>e.target.select()}/></label>}
  {copy&&<details><summary>{u.more}</summary><a href="/pricing/">{u.plans}</a></details>}
 </section>;
}
function Mark(){return <svg viewBox="0 0 404 124" width="404" height="124" fill="none" stroke="currentColor" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {[24,48,24,56,98,56,24,48,24].map((height,i)=>[1,-1].map(side=>{const x=202+side*(66+i*16);return <path key={x} d={`M${x} ${62-height/2}v${height}`}/>;}))}
 <path d="M202 73V18m-24 24 24-24 24 24m-62 36v14q0 10 10 10h56q10 0 10-10V78"/></svg>;}
export default function Tempo({u}:{u:Labels}){
 const [file,setFile]=useState<File>(),[step,setStep]=useState(0),[done,setDone]=useState(0),[count,setCount]=useState(''),[error,setError]=useState(''),[answer,setAnswer]=useState<Answer>();
 const [over,setOver]=useState(false);
 const job=useRef<{reader:FileReader;worker?:Worker}|null>(null);
 function terminate(){const prev=job.current;job.current=null;prev?.worker?.terminate();prev?.reader.abort();}
 useEffect(()=>terminate,[]);
 function clear(){terminate();setStep(0);setDone(0);setCount('');setFile(undefined);setAnswer(undefined);setError('');}
 function start(f:File){
  clear();setFile(f);setStep(1);
  const reader=new FileReader(), current:{reader:FileReader;worker?:Worker}={reader};job.current=current;
  const active=()=>job.current===current;
  function fail(message:string){if(!active())return;terminate();setStep(0);setError(message);}
  reader.onerror=()=>fail(u.readError);
  reader.onprogress=e=>{if(active()&&e.total)setDone(25*e.loaded/e.total);};
  reader.onload=async()=>{
   if(!active())return;setStep(2);
   let buffer:AudioBuffer;
   try{buffer=await new OfflineAudioContext(1,1,22050).decodeAudioData(reader.result as ArrayBuffer);}catch{fail(u.decodeError);return;}
   if(!active())return;
   setStep(3);setDone(40);
   try{
    const worker=new Worker('/tempo-worker.js');current.worker=worker;
    const channel=buffer.getChannelData(0);let offset=0;
    function send(){
     if(offset>=channel.length){worker.postMessage({end:true});return;}
     const pcm=channel.slice(offset,offset+220500);offset+=pcm.length;
     worker.postMessage({pcm},[pcm.buffer]);setDone(40+35*offset/channel.length);
    }
    worker.onerror=()=>fail(u.analysisError);
    worker.onmessage=({data})=>{
     if(!active())return;
     if(data.more)send();
     else if(data.window){setDone(75+25*data.window/data.windows);setCount(`${data.window}/${data.windows} ${u.windows}`);}
     else if(data.candidates?.length){terminate();setAnswer({buffer,candidates:data.candidates});setStep(0);}
     else fail(u.silent);
    };
    worker.postMessage({rate:buffer.sampleRate,length:channel.length});send();
   }catch{fail(u.analysisError);}
  };reader.readAsArrayBuffer(f);
 }
 const stages=[u.reading,u.decoding,u.scanning];
 const state=step?'working':error?'error':answer?'result':'idle';
 return <div data-capability="tempo" data-operation="tool-spec" data-state={state} data-error={error?'audio':undefined}>
  <ToolFrame label={u.choose} state={state}>
   <Dropzone over={over}>
    <label className="pick" onDragOver={e=>{e.preventDefault();setOver(true);}} onDragLeave={()=>setOver(false)} onDrop={e=>{e.preventDefault();setOver(false);const files=e.dataTransfer.files;if(files.length>1){clear();setError(u.many);}else if(files[0])start(files[0]);}}>
     {!file&&<Mark/>}
     {file&&<span className="filename">{file.name}</span>}
     <span className={file?'quiet':'ss-primary'}>{file?u.swap:u.choose}</span>
     {!file&&<span>{u.drop}</span>}
     <input type="file" data-tool-input="audio" data-jtbd-action="" accept="audio/*,.mp3,.wav,.m4a,.ogg,.flac,.aac,.opus" aria-label={file?u.swap:u.choose} onChange={e=>{const f=e.target.files?.[0];e.target.value='';if(f)start(f);}}/>
    </label>
   </Dropzone>
   {!!step&&<div className="wait"><p role="status">{stages.map((label,i)=><span key={i} aria-current={i===step-1?'step':undefined}>{i<step-1?'✓ ':''}{label}</span>)}</p><progress aria-label={stages[step-1]} value={step===2?undefined:done} max="100"/>{count}<button type="button" className="quiet" onClick={clear}>{u.cancel}</button></div>}
   {error&&<p role="alert">{error}</p>}
   {answer&&<Result answer={answer} u={u}/>}
   {!file&&<p className="hint">{u.hint}</p>}
  </ToolFrame>
 </div>;
}
