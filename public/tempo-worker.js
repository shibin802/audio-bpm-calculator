// Fixed-rate onset envelope, with independent low, mid and high frequency attacks.
// The main thread sends PCM in chunks to avoid a second copy of a long track.
let onset, rate, last, slow, mid, prev, energy, hop, head, index;
self.onmessage = ({data}) => {
  if(data.rate){
    rate=data.rate; onset=new Float32Array(Math.ceil(data.length*200/rate)+1);
    last=slow=mid=hop=head=index=0; prev=[0,0,0]; energy=[0,0,0]; return;
  }
  if(data.pcm){
    const a=1-Math.exp(-900/rate), b=1-Math.exp(-10500/rate);
    for(let x of data.pcm){
      slow+=a*(x-slow); mid+=b*(x-mid);
      energy[0]+=slow**2; energy[1]+=(mid-slow)**2; energy[2]+=(x-mid)**2;
      if(++head*200 >= (index+1)*rate){
        let flux=0;
        for(let k=0;k<3;k++){
          const compressed=Math.log1p(100*Math.sqrt(energy[k]*200/rate));
          flux+=Math.max(0,compressed-prev[k])*(k===0?1.6:1);
          prev[k]=compressed; energy[k]=0;
        }
        onset[index++]=flux;
      }
    }
    self.postMessage({more:true});return;
  }
  const windows=Math.max(1,Math.ceil(index/3200)), sums=new Float64Array(401), winners=[];
  // Remove the local noise floor so sustained notes don't dominate percussion.
  const clean=new Float32Array(index+1);
  let floor=0;
  for(let i=-24;i<index;i++){
    floor+=(onset[i+24]||0)-(onset[i-25]||0);
    if(i>=0)clean[i]=Math.max(0,onset[i]-floor/49);
  }
  const smooth=new Float32Array(index);
  for(let i=0;i<index;i++) smooth[i]=clean[i]+.8*((clean[i-1]||0)+clean[i+1])+.5*((clean[i-2]||0)+(clean[i+2]||0));
  for(let w=0;w<windows;w++){
    const start=w*3200, end=Math.min(index,start+3200), corr=new Float64Array(811);
    let norm=0;
    for(let j=start;j<end;j++) norm+=smooth[j]**2;
    if(norm>0.01){
      for(let lag=39;lag<=800;lag++){
        let dot=0;
        for(let j=start+lag;j<end;j++) dot+=smooth[j]*smooth[j-lag];
        corr[lag]=dot/norm;
      }
      let best=0, peak=0;
      for(let lag=50;lag<=240;lag++){
        // Reward repetitions across whole bars: a syncopated riff may have
        // a much stronger 8-beat cycle than its quarter-note onsets.
        let bars=0;
        for(const beats of [4,8,16]){
          if(lag*beats>end-start-320)continue;
          let peakDot=0;
          for(let k=lag*beats-beats/2;k<=lag*beats+beats/2;k++){
            let dot=0;for(let j=start+k;j<end;j++)dot+=smooth[j]*smooth[j-k];
            peakDot=Math.max(peakDot,dot);
          }
          bars+=peakDot/norm;
        }
        const base=corr[lag], score=(base + .52*corr[lag*2]+.24*corr[lag*3]+.64*bars)*Math.exp(-.43*Math.log(lag/107)**2);
        sums[lag]+=score;
        if(score>peak){peak=score;best=lag;}
      }
      if(best)winners.push(best);
    }
    self.postMessage({window:w+1,windows});
  }
  const peaks=[];
  for(let lag=50;lag<=240;lag++) if(sums[lag]>sums[lag-1]&&sums[lag]>=sums[lag+1])peaks.push(lag);
  peaks.sort((a,b)=>sums[b]-sums[a]);
  const candidates=[];
  for(const lag of peaks){
    if(candidates.length===3 || sums[lag]<sums[peaks[0]]*.45)break;
    const l=sums[lag-1], r=sums[lag+1], top=sums[lag];
    let period=lag+.5*(l-r)/(l+r-2*top);
    if(candidates.some(c=>Math.abs(12000/period-c.bpm)<2))continue;
    // Refine the period over longer multiples, without bias toward integer BPM.
    for(let n=4;n<=32 && n*period<index*.6;n*=2){
      let best=0, delay=0;
      for(let k=Math.round(period*n)-4;k<=Math.round(period*n)+4;k++){
        let dot=0;for(let j=k;j<index;j++)dot+=smooth[j]*smooth[j-k];
        if(dot>best){delay=k;best=dot;}
      }
      if(best)period=delay/n;
    }
    const raw=12000/period, bpm=Math.abs(raw-Math.round(raw))<.08?Math.round(raw):Math.round(raw*10)/10;
    period=12000/bpm;
    const bins=new Float64Array(128);
    for(let j=0;j<index;j++)bins[Math.floor((j%period)*128/period)%128]+=smooth[j];
    let high=0, pos=0;
    for(let k=0;k<128;k++){
      let area=0;for(let j=-4;j<=4;j++)area+=bins[(128+k+j)%128]*(5-Math.abs(j));
      if(area>high){pos=k;high=area;}
    }
    const agreement=winners.filter(x=>Math.abs(x/lag-1)<.035).length/Math.max(1,winners.length);
    candidates.push({bpm,phase:pos*period/25600,weak:agreement<.6||index<1600||top/winners.length<.28});
  }
  self.postMessage({candidates});
};
