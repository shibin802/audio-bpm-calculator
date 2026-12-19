import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const code=readFileSync('public/tempo-worker.js','utf8');
for (const bpm of [74,98.5,120,137,162]) {
 const rate=22050, length=rate*55, pcm=new Float32Array(length);
 for(let i=0; i<length;i++){
   const time=i/rate, t=time%(60/bpm);
   pcm[i]=.8*Math.sin(t*400)*Math.exp(-t*40)+.08*Math.sin(time*1700);
 }
 let candidates;
 const self={postMessage:m=>{if(m.candidates)candidates=m.candidates}};
 vm.runInNewContext(code,{self});
 for(const data of [{rate,length},{pcm},{end:true}])self.onmessage({data});
 const value=candidates[0]?.bpm;
 const ok=Math.abs(value-bpm)<=.5;
 console.log('MEASURE '+JSON.stringify({name:`Detected tempo for ${bpm} BPM`,ok,value,unit:'BPM',detail:'within 0.5 BPM of sample spacing'}));
 if(!ok)process.exitCode=1;
}
