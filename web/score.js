'use strict';

// Original Sssnake score. Each row is a bar of eighth notes; 0 holds the note.
const {bossMusic,stopBossMusic,finaleMusic}=(()=>{
  const cm=[48,51,55], ab=[44,48,51], eb=[51,55,58], bb=[46,50,53], fm=[41,44,48], g=[43,47,50];
  const chase=[
    [cm,72,0,67,75,0,74,72,0], [ab,68,0,0,72,0,75,0,72],
    [eb,70,0,67,75,0,0,79,0], [bb,77,0,0,74,0,70,72,74],
    [cm,75,0,67,79,0,77,75,0], [fm,77,0,0,72,0,68,0,72],
    [ab,75,0,72,68,0,72,75,0], [g,74,0,0,0,71,0,67,71],
    [cm,72,0,75,79,0,0,75,0], [bb,77,0,74,70,0,0,74,0],
    [ab,75,0,72,68,0,0,72,75], [eb,79,0,0,0,75,0,70,0],
    [fm,72,0,68,77,0,75,72,0], [cm,75,0,67,72,0,0,70,72],
    [ab,68,0,72,75,0,0,77,75], [g,74,0,71,67,0,71,74,71]
  ];
  const victory=[
    [[48,52,55],72,0,67,76,0,74,72,0],
    [[41,45,48],77,0,76,77], [g,79,0,79,83],
    [[48,52,55],84,0,0,0,0,0,0,0]
  ];
  const run=[0,2,1,2,0,1,2,1];
  let band;

  function stopBossMusic() {
    if(!band) return;
    const now=band.audio.currentTime;
    band.mix.gain.setTargetAtTime(0,now,.005);
    for(const osc of band.sources) osc.stop(now+.035);
    band=null;
  }

  // One oscillator per part, not per note. Each envelope returns to silence
  // before the next change of pitch, including at the fastest tempo.
  function start(audio,stage,speaking) {
    stopBossMusic();
    const mix=audio.createGain(), sources=[], now=audio.currentTime;
    mix.gain.value=speaking?.22:1;
    mix.connect(audio.destination);
    let horn;
    if(stage>=4) {
      const harmonics=stage>=7?Float32Array.of(0,1,.48,.27,.12,.06):Float32Array.of(0,1,.29,.12,.04);
      horn=audio.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
    }
    function part(type,attack,sustain) {
      const osc=audio.createOscillator(), level=audio.createGain(), gain=level.gain;
      if(type==='horn') osc.setPeriodicWave(horn);
      else osc.type=type;
      gain.value=0;
      osc.connect(level);level.connect(mix);
      osc.start(now);sources.push(osc);
      return (time,pitch,length,volume)=>{
        const hz=440*2**((pitch-69)/12);
        osc.frequency.setValueAtTime(hz,time);
        if(!sustain) osc.frequency.exponentialRampToValueAtTime(hz*.42,time+length*.68);
        gain.setValueAtTime(0,time);
        gain.linearRampToValueAtTime(volume,time+attack);
        gain.exponentialRampToValueAtTime(volume*(sustain||.02),time+length*.76);
        gain.linearRampToValueAtTime(0,time+length);
      };
    }
    band={audio,stage,speaking,mix,sources,next:now+.02,step:0,
      lead:part(stage>=4?'horn':'triangle',.018,.54), bass:part('triangle',.009,.19),
      harp:stage>=1 && part('sine',.006,.04), drum:stage>=2 && part('sine',.004,0),
      strings:stage>=4 && part('triangle',.065,.8), bell:stage>=6 && part('sine',.006,.08),
      brass:stage>=7 && part('horn',.024,.64)};
    return band;
  }

  function melody(b,row,i,t,d) {
    const pitch=row[i+1];
    if(!pitch) return;
    let span=1;
    while(row[i+1+span]===0) span++;
    b.lead(t,pitch,(span-.12)*d,i===0?.034:.028);
  }

  function playStep(b,d,stars) {
    const {stage,step,next:t}=b, i=step%8, row=chase[Math.floor(step/8)], chord=row[0];
    melody(b,row,i,t,d);
    // The two-beat walk becomes a 3+3+2 chase, then a gallop.
    if(stage<5) {
      if(i%4===0) b.bass(t,chord[i/2],d*3.6,.024);
    } else if(stage<8) {
      if(i%3===0) b.bass(t,chord[i===3?2:0],d*(i===6?1.7:2.7),.027);
    } else if(i%4!==1) b.bass(t,chord[i%4===2?2:0],d*(i%4===0?1.7:.82),.028);

    if(b.harp && (stage>=3 || i%2)) {
      b.harp(t,chord[run[i]]+12,(stage===9?.44:.9)*d,.014);
      if(stage===9) b.harp(t+d/2,chord[(run[i]+1)%3]+24,.44*d,.009);
    }
    if(b.drum) {
      if(!i || i===(stage>=5?3:4)) b.drum(t,52,d*.94,.033);
      if(i===6 && (stage>=5 || stars)) b.drum(t,57,d*.82,.022);
      if(stage===9 && i===7) {
        b.drum(t,59,.43*d,.017);b.drum(t+d/2,60,.43*d,.023);
      }
    }
    if(b.strings && i%4===0) b.strings(t,chord[i?2:1]+12,3.86*d,.012);
    if(b.bell && i%4===2) b.bell(t,chord[i===2?2:1]+24,2.7*d,stars===2?.013:.009);
    if(b.brass && i%3===0) b.brass(t,chord[0]+12,(i===6?1.7:2.6)*d,.016);
  }

  function bossMusic(audio,stage,stars,speaking) {
    if(!band || band.audio!==audio || band.stage!==stage) start(audio,stage,speaking);
    const now=audio.currentTime;
    if(band.speaking!==speaking) {
      band.mix.gain.setTargetAtTime(speaking?.22:1,now,speaking?.012:.16);
      band.speaking=speaking;
    }
    // Keep the beat on the audio clock. After a stalled frame, resume the
    // phrase where it left off rather than playing overdue notes in a burst.
    if(band.next<now) band.next=now+.02;
    if(band.next>now+.16) return;
    const d=30/(88+stage*7+stars*3);
    playStep(band,d,stars);
    band.step=(band.step+1)%(chase.length*8);
    band.next+=d;
  }

  // Turn the opening call from C minor to C major. The whole fanfare runs
  // on the audio clock, even after the game has stopped requesting frames.
  function finaleMusic(audio) {
    const b=start(audio,10,true), d=.21;
    b.mix.gain.setTargetAtTime(1,audio.currentTime,.87);
    let t=b.next;
    for(const row of victory) {
      const chord=row[0], count=row.length-1, length=(count-.12)*d;
      b.bass(t,chord[0],length,.036);
      b.strings(t,chord[1]+12,length,.021);
      b.brass(t,chord[2]+12,length,.022);
      b.drum(t,52,d*1.5,.04);
      for(let i=0;i<count;i++,t+=d) {
        melody(b,row,i,t,d);
        if(i<6) b.harp(t,chord[i%3]+12*(1+Math.floor(i/3)),d*.94,.024);
        if(i===3) b.bell(t,chord[2]+24,d*2.8,.015);
      }
    }
    for(const osc of b.sources) osc.stop(t);
    b.sources[0].onended=()=>{if(band===b) band=null;};
  }
  return {bossMusic,stopBossMusic,finaleMusic};
})();
