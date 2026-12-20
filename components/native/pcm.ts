// Local playback for browsers that can play WAV but lack Web Audio.
export type Recording = Pick<AudioBuffer,'duration'|'getChannelData'|'sampleRate'>;
export function decodeWave(bytes:ArrayBuffer):Recording {
 const view=new DataView(bytes), tag=(i:number)=>view.getUint32(i,false);
 if(tag(0)!==0x52494646||tag(8)!==0x57415645)throw Error();
 let fmt=0;
 for(let i=12;i+8<=bytes.byteLength;){
  const length=view.getUint32(i+4,true),start=i+8;
  if(start+length>bytes.byteLength)throw Error();
  if(tag(i)===0x666d7420&&length>=16)fmt=start;
  if(fmt&&tag(i)===0x64617461){
   const format=view.getUint16(fmt,true),channels=view.getUint16(fmt+2,true),rate=view.getUint32(fmt+4,true),size=view.getUint16(fmt+14,true)/8;
   if(!channels||channels>64||rate<8000||rate>384000||!(format===1&&[1,2,3,4].includes(size)||format===3&&size===4))throw Error();
   const samples=new Float32Array(Math.floor(length/(channels*size)));
   for(let j=0;j<samples.length;j++){
    const loc=start+j*size*channels;
    samples[j]=format===3?view.getFloat32(loc,true):size===1?(view.getUint8(loc)-128)/128:size===2?view.getInt16(loc,true)/32768:size===3?(view.getInt16(loc+1,true)*256+view.getUint8(loc))/8388608:view.getInt32(loc,true)/2147483648;
   }
   return {duration:samples.length/rate,sampleRate:rate,getChannelData:()=>samples};
  }
  i=start+length+(length%2);
 }
 throw Error();
}
export function clickMix(buffer:Recording,period:number,phase:number){
 const rate=buffer.sampleRate,src=buffer.getChannelData(0);
 const bytes=new ArrayBuffer(44+2*src.length),v=new DataView(bytes);
 v.setUint32(0,0x52494646);v.setUint32(4,bytes.byteLength-8,true);v.setUint32(8,0x57415645);v.setUint32(12,0x666d7420);v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);v.setUint32(36,0x64617461);v.setUint32(40,2*src.length,true);
 for(let i=0;i<src.length;i++){
  const t=((i/rate-phase)%period+period)%period;
  const click=t<.045?.32*Math.sin(t*2*Math.PI*1500)*Math.exp(-t*120):0;
  v.setInt16(44+2*i,Math.round(32767*(Math.min(1,Math.max(-1,src[i]))*.65+click)),true);
 }
 return URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));
}

export async function decodeLocal(bytes:ArrayBuffer):Promise<Recording>{
 const head=new Uint8Array(bytes);
 if(head[0]===82&&head[1]===73)return decodeWave(bytes);
 const {MPEGDecoder}=await import('mpg123-decoder').catch(cause=>{
  const error=new Error('Decoder unavailable',{cause});error.name='DecoderLoadError';throw error;
 });
 const decoder=new MPEGDecoder();
 try {
  await decoder.ready;
  const {channelData,sampleRate,samplesDecoded}=decoder.decode(head);
  if(!samplesDecoded||!sampleRate)throw new Error('unreadable');
  return {sampleRate,duration:samplesDecoded/sampleRate,getChannelData:(i:number)=>new Float32Array(channelData[i])};
 }finally{decoder.free()}
}
