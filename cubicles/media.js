// Alternate output for browsers without a working Web Audio context.
// Render the same notes as a mono WAV, only when this path is needed.
const rate=22050
const playing=new Set()
let loop
function render(notes,seconds){
  const count=Math.ceil(rate*seconds)
  const mix=new Float32Array(count)
  for(const [hz,duration,volume,delay=0,type='square',endHz=hz] of notes){
    const start=Math.round(rate*delay)
    const sweep=Math.log(endHz/hz)/duration
    const decay=Math.log(.0001/volume)/(duration-.006)
    let phase=0
    for(let i=0;i<duration*rate;i++){
      const t=i/rate
      const env=t<.006?t/.006:Math.exp(decay*(t-.006))
      const wave=type==='sine'?Math.sin(2*Math.PI*phase):
        type==='triangle'?1-4*Math.abs(phase-.5):phase<.5?1:-1
      mix[(start+i)%count]+=wave*volume*env
      phase=(phase+hz*Math.exp(sweep*t)/rate)%1
    }
  }
  const bytes=new ArrayBuffer(44+count*2),data=new DataView(bytes)
  const tag=(i,s)=>{for(const c of s)data.setUint8(i++,c.charCodeAt(0))}
  const u32=(i,n)=>data.setUint32(i,n,true)
  const u16=(i,n)=>data.setUint16(i,n,true)
  tag(0,'RIFF');u32(4,bytes.byteLength-8);tag(8,'WAVEfmt ')
  u32(16,16);u16(20,1);u16(22,1);u32(24,rate);u32(28,rate*2);u16(32,2);u16(34,16)
  tag(36,'data');u32(40,count*2)
  mix.forEach((v,i)=>data.setInt16(44+2*i,Math.max(-1,Math.min(1,v))*32767,true))
  return new Blob([bytes],{type:'audio/wav'})
}
function release(player){
  if(!playing.delete(player))return
  if(player===loop)loop=null
  player.pause()
  URL.revokeObjectURL(player.src)
}
export const mediaLoopPlaying=()=>!!loop
export function stopMedia(){
  for(const player of playing)release(player)
}
export function playMedia(notes,loopSeconds=0){
  if(!notes.length||(loopSeconds&&loop))return
  const length=loopSeconds||Math.max(...notes.map(n=>n[1]+(n[3]||0)))
  let player
  try{
    player=new Audio()
    player.src=URL.createObjectURL(render(notes,length))
    playing.add(player)
    if(loopSeconds){loop=player;player.loop=true}
    player.onended=player.onerror=()=>release(player)
    player.play().catch(()=>release(player))
  }catch{
    if(player)release(player)
  }
}
