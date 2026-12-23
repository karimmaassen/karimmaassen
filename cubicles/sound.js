// Low-volume, synthesized arcade sounds. No assets or network calls.
let context, master, enabled=true, music=false, tick, step=0, next=0
export function unlock() {
  try {
    if(!context) {
      context=new (window.AudioContext||window.webkitAudioContext)()
      master=context.createGain()
      master.gain.value=enabled?.52:0
      master.connect(context.destination)
    }
    if(context.state!=='running')context.resume().catch(()=>{})
    sequence()
  } catch {}
}
export function audioSettings(s) {
  enabled=s.sound
  music=s.music
  if(master) master.gain.setTargetAtTime(enabled?.52:0,context.currentTime,.01)
  sequence()
}
function tone(hz, duration, volume, delay=0, type='square',endHz) {
  if(!context||!enabled) return
  const t=context.currentTime+delay, osc=context.createOscillator(), gain=context.createGain()
  osc.type=type
  osc.frequency.setValueAtTime(hz,t)
  if(endHz)osc.frequency.exponentialRampToValueAtTime(endHz,t+duration)
  gain.gain.setValueAtTime(.0001,t)
  gain.gain.linearRampToValueAtTime(volume,t+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(gain);gain.connect(master)
  osc.start(t);osc.stop(t+duration+.01)
}
export function sound(event, value=0) {
  const chime=(notes,len=.08,v=.095)=>notes.forEach((f,i)=>{
    tone(f,len*2.7,v,i*len,'square')
    tone(f/2,len*3,v*1.1,i*len,'triangle')
  })
  switch(event) {
    case 'tap':chime([520,782],.054,.07);break
    case 'back':chime([620,412],.052,.065);break
    case 'start':chime([392,523,659,784],.07);break
    case 'select':tone(850,.07,.07,0,'square',690);break
    case 'step':tone(340+value*55,.055,.05,0,'square',425);break
    case 'slide':tone(235,.13,.22,0,'triangle',520);tone(525,.08,.04,.027,'square',385);break
    case 'clear': {
      const rate=Math.pow(2,Math.min(12,value*2)/12)
      chime([523,659,784,1047].map(x=>x*rate),.045)
      tone(175,.28,.21,0,'triangle',47);break
    }
    case 'wave':tone(300,.36,.19,0,'triangle',64);tone(196,.1,.07,.08);break
    case 'warn':tone(395,.11,.08);break
    case 'error':tone(152,.2,.08,0,'square',80);break
    case 'fail':chime([392,330,294,196,165],.145);break
    case 'win':chime([523,659,784,1047,784,1047,1319,1568],.088);break
  }
}
// 16th-note chip loop, scheduled on the audio clock.
function sequence() {
  if(!context||!enabled||!music||document.hidden) {
    clearInterval(tick); tick=undefined; return
  }
  if(tick)return
  next=context.currentTime+.12
  const pump=()=>{
    if(next<context.currentTime) next=context.currentTime+.03
    while(next<context.currentTime+.15) {
      const time=next-context.currentTime, part=(step>>4)%4, i=step%16
      const root=[50,46,53,48][part]
      const triad=[0,part?4:3,7,12,14,19]
      const hz=n=>440*Math.pow(2,(n-69)/12)
      if(i%4===0||i===7||i===10)tone(hz(root-12+(i===10?7:0)),.36,.135,time,'triangle')
      const note=[3,-1,2,-1,-1,1,2,-1,4,-1,3,2,-1,-1,1,-1][i]
      if(note>=0)tone(hz(root+triad[note]+12),.23,.023,time,'square')
      if(i%4===0) tone(115,.13,.09,time,'sine',39)
      step++;next+=.154
    }
  }
  tick=setInterval(pump,75);pump()
}
document.addEventListener('visibilitychange',sequence)
