import {playMedia,stopMedia,mediaLoopPlaying} from './media.js?v=1.1.3'

// Build audio on a user gesture. A saved preference alone can't start playback.
let context, master, enabled=true, music=false, tick, step=0, next=0
let fallback=false, playback=false, clockCheck, pendingEffect

function session(active){
  // Request media playback only after the user explicitly turns sound on.
  try{
    if(playback&&navigator.audioSession)navigator.audioSession.type=active?'playback':'auto'
  }catch{}
}
function stopMusic(){
  clearInterval(tick)
  tick=undefined
}
function cancelCheck(){
  clearTimeout(clockCheck)
  clockCheck=pendingEffect=null
}
function reset(){
  cancelCheck()
  stopMusic()
  stopMedia()
  const old=context
  context=master=null
  fallback=false
  if(old){
    old.onstatechange=null
    if(old.state!=='closed')old.close().catch(()=>{})
  }
}
function useMedia(){
  reset()
  fallback=true
  sequence()
}
// Even a context marked "running" can have a stalled clock. Verify real
// progress after input and interruptions, then retry only the latest sound.
function checkClock(ctx){
  if(clockCheck)return
  const time=ctx.currentTime
  clockCheck=setTimeout(()=>{
    const effect=pendingEffect
    cancelCheck()
    if(document.hidden||ctx!==context||ctx.state==='closed'||(ctx.state==='running'&&ctx.currentTime>time))return
    useMedia()
    if(effect)sound(...effect)
  },400)
}
function resume(){
  const ctx=context
  if(!ctx||document.hidden||!enabled)return
  if(ctx.state==='closed')return
  checkClock(ctx)
  if(ctx.state!=='running')ctx.resume().catch(()=>{}) // checkClock handles a refusal or a hung resume.
  sequence()
}
export function unlock(){
  if(!enabled||document.hidden)return
  if(context?.state==='closed')reset()
  if(fallback){sequence();return}
  try{
    if(!context){
      context=new (window.AudioContext||window.webkitAudioContext)()
      master=context.createGain()
      master.gain.value=.8
      master.connect(context.destination)
      context.onstatechange=sequence
    }
    resume()
  }catch{
    useMedia()
  }
}
export function audioSettings(s){
  const wasEnabled=enabled
  enabled=s.sound!==false
  music=!!s.music
  if(!enabled){
    reset()
    session(false)
    playback=false
    return
  }
  if(!wasEnabled){playback=true;session(true)}
  if(!music)stopMedia()
  sequence()
}
function tone(hz, duration, volume, delay=0, type='square',endHz) {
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
export function sound(event,value=0){
  if(!enabled||document.hidden||(!context&&!fallback))return
  if(!fallback&&context.state!=='closed'){
    try{
      checkClock(context)
      pendingEffect=[event,value]
      effect(event,value,tone)
      return
    }catch{
      useMedia()
    }
  }
  const notes=[]
  effect(event,value,(...args)=>notes.push(args))
  playMedia(notes)
}
function effect(event,value,tone){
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

// Both outputs use the same 16th-note chip loop.
const beat=.154
function musicStep(step,time,tone){
  const part=(step>>4)%4, i=step%16
  const root=[50,46,53,48][part]
  const triad=[0,part?4:3,7,12,14,19]
  const hz=n=>440*Math.pow(2,(n-69)/12)
  if(i%4===0||i===7||i===10)tone(hz(root-12+(i===10?7:0)),.36,.135,time,'triangle')
  const note=[3,-1,2,-1,-1,1,2,-1,4,-1,3,2,-1,-1,1,-1][i]
  if(note>=0)tone(hz(root+triad[note]+12),.23,.023,time,'square')
  if(i%4===0)tone(115,.13,.09,time,'sine',39)
}
function sequence(){
  if(!enabled||!music||document.hidden||(!fallback&&context?.state!=='running')){
    stopMusic()
    return
  }
  if(fallback){
    if(mediaLoopPlaying())return
    const notes=[]
    for(let i=0;i<64;i++)musicStep(i,i*beat,(...args)=>notes.push(args))
    playMedia(notes,64*beat)
    return
  }
  if(tick)return
  next=context.currentTime+.12
  const pump=()=>{
    const now=context.currentTime
    if(next<now)next=now+.03
    try{
      while(next<now+.15){
        musicStep(step++,next-now,tone)
        next+=beat
      }
    }catch{
      useMedia()
    }
  }
  tick=setInterval(pump,75);pump()
}
function background(){
  cancelCheck()
  stopMusic()
  stopMedia()
  if(context?.state==='running')context.suspend().catch(()=>{})
  session(false)
}
function foreground(){
  if(document.hidden||!enabled)return
  session(true)
  if(fallback)sequence()
  else resume()
}
document.addEventListener('visibilitychange',()=>document.hidden?background():foreground())
window.addEventListener('pagehide',background)
window.addEventListener('pageshow',foreground)
window.addEventListener('focus',foreground)
// Touch-down alone need not grant playback. Retry on release, including a
// direct Daily swipe that never generates a button click.
document.addEventListener('touchend',()=>{
  if(context&&context.state!=='running')unlock()
},{capture:true,passive:true})
