const paths={
  share:'M7 0H9V2H11V4H13V6H10V5H9V11H7V5H6V6H3V4H5V2H7ZM1 8H5V10H3V14H13V10H11V8H15V16H1Z',
  play:'M3 1H5V2H7V3H9V4H11V5H13V6H15V10H13V11H11V12H9V13H7V14H5V15H3Z',
  help:'M4 1H12V2H14V7H12V8H10V10H6V7H8V6H10V4H6V6H2V3H4ZM6 12H10V15H6Z',
  gear:'M6 0H10V2H12V1H14V2H15V4H14V6H16V10H14V12H15V14H14V15H12V14H10V16H6V14H4V15H2V14H1V12H2V10H0V6H2V4H1V2H2V1H4V2H6ZM6 5V6H5V10H6V11H10V10H11V6H10V5Z',
  trophy:'M3 1H13V2H16V7H15V8H14V9H12V10H10V11H9V13H12V15H4V13H7V11H6V10H4V9H2V8H1V7H0V2H3ZM2 4V7H4V6H3V4ZM13 4V6H12V7H14V4Z',
  music:'M5 2H15V12H14V13H11V12H10V10H11V9H13V5H7V14H6V15H3V14H2V12H3V11H5Z',
  sound:'M0 6H3V5H4V4H5V3H6V2H8V14H6V13H5V12H4V11H3V10H0ZM10 5H11V6H12V10H11V11H10ZM12 2H13V3H14V4H15V6H16V10H15V12H14V13H13V14H12V12H13V10H14V6H13V4H12Z',
  muted:'M0 6H3V5H4V4H5V3H6V2H8V14H6V13H5V12H4V11H3V10H0ZM10 5H12V6H14V5H16V7H15V9H16V11H14V10H12V11H10V9H11V7H10Z',
  full:'M1 1H7V3H3V7H1ZM9 1H15V7H13V3H9ZM1 9H3V13H7V15H1ZM13 9H15V15H9V13H13Z',
  small:'M5 1H7V7H1V5H5ZM9 1H11V5H15V7H9ZM1 9H7V15H5V11H1ZM9 9H15V11H11V15H9Z',
  pause:'M3 2H7V14H3ZM10 2H14V14H10Z',
  close:'M2 2H5V4H7V6H9V4H11V2H14V5H12V7H10V9H12V11H14V14H11V12H9V10H7V12H5V14H2V11H4V9H6V7H4V5H2Z',
  clock:'M6 0H10V2H9V3H12V4H13V5H14V7H15V12H14V13H13V14H12V15H4V14H3V13H2V12H1V7H2V5H3V4H4V3H7V2H6ZM5 5V6H4V7H3V11H4V12H5V13H11V12H12V11H13V7H12V6H11V5ZM7 6H9V9H11V11H7Z',
  puzzle:'M1 3H5V1H6V0H9V1H10V3H13V6H15V7H16V10H15V11H13V15H9V13H8V12H6V13H5V15H1V11H3V10H4V8H3V7H1Z',
  retry:'M5 1H11V2H13V3H14V4H15V6H12V5H11V4H5V5H4V6H3V10H4V11H5V12H11V11H12V10H10V8H16V14H14V13H13V14H11V15H5V14H3V13H2V12H1V10H0V6H1V4H2V3H3V2H5Z',
  undo:'M6 1V5H12V6H14V7H15V9H16V12H15V13H14V14H8V12H12V11H13V9H12V8H6V12H5V11H4V10H3V9H2V8H1V7H0V6H1V5H2V4H3V3H4V2H5V1Z',
  hint:'M5 0H11V1H13V3H14V8H13V9H12V10H11V12H5V10H4V9H3V8H2V3H3V1H5ZM5 13H11V15H10V16H6V15H5ZM5 3V4H4V7H6V5H8V3Z',
  check:'M0 7H3V9H5V11H6V9H8V7H10V5H12V3H14V1H16V6H14V8H12V10H10V12H8V14H6V15H4V13H2V11H0Z',
  star:'M7 0H9V3H10V5H16V7H14V9H12V11H13V14H14V16H12V15H10V14H9V13H7V14H6V15H4V16H2V14H3V11H4V9H2V7H0V5H6V3H7Z',
  home:'M7 1H9V2H11V4H13V6H15V7H16V9H14V15H10V10H6V15H2V9H0V7H1V6H3V4H5V2H7Z',
  grid:'M1 1H7V7H1ZM9 1H15V7H9ZM1 9H7V15H1ZM9 9H15V15H9Z'
}
export const icon=name=>'<svg class="icon" aria-hidden="true" viewBox="0 0 16 16" fill="currentColor"><path fill-rule="evenodd" d="'+paths[name]+'"/></svg>'

// The logo uses five-unit lettering, with the original breaks in its corners.
const letters = [
  [[1,0,4,1],[0,1,1,3],[1,4,4,1]],
  [[0,0,1,4],[4,0,1,4],[1,4,3,1]],
  [[0,0,4,1],[0,1,1,1],[4,1,1,1],[0,2,4,1],[0,3,1,1],[4,3,1,1],[0,4,4,1]],
  [[0,0,5,1],[2,1,1,3],[0,4,5,1]], null,
  [[0,0,1,4],[0,4,5,1]],
  [[0,0,5,1],[0,1,1,1],[0,2,5,1],[0,3,1,1],[0,4,5,1]],
  [[1,0,4,1],[0,1,1,1],[1,2,3,1],[4,3,1,1],[0,4,4,1]]
]
letters[4]=letters[0]
export function logo() {
  let face='', outline=''
  letters.forEach((blocks,i)=>blocks.forEach(([a,b,w,h])=>{
    const x=i*54+a*10,y=b*10,r=x+10*w-.4,d=y+10*h-.35
    outline+='<path d="M'+x+' '+y+'H'+r+'V'+d+'H'+x+'Z"/>'
    face+='<path fill="url(#chrome)" d="M'+x+' '+y+'H'+r+'V'+d+'H'+x+'Z"/>'+
      '<path fill="white" opacity=".8" d="M'+x+' '+y+'H'+r+'l-1 1H'+x+'Z"/>'+
      '<path fill="#fff" opacity=".45" d="M'+x+' '+y+'l1 1V'+d+'h-1Z"/>'+
      '<path fill="#303352" opacity=".8" d="M'+r+' '+y+'v'+(h*10-.35)+'H'+x+'l1 -1H'+(r-1)+'V'+(y+1)+'Z"/>'
  }))
  return '<div class="brand"><svg viewBox="-4 -5 445 65" role="img" aria-label="Cubicles"><defs>'+
    '<linearGradient id="chrome" x1="0" x2="0" y1="0" y2="50" gradientUnits="userSpaceOnUse">'+
    ['0 #ffffff','0.16 #fafbff','0.42 #b3bbd1','0.49 #949eb8','0.5 #67728d','0.61 #909bb5','0.87 #f1f5ff','1 #bec6da'].map(s=>'<stop offset="'+s.split(' ')[0]+'" stop-color="'+s.split(' ')[1]+'"/>').join('')+
    '</linearGradient><g id="form">'+outline+'</g></defs>'+
    '<g fill="#030510" stroke="#030510" stroke-width="4"><use href="#form" y="5"/><use href="#form"/></g>'+
    '<use href="#form" y="3" fill="#404663"/><use href="#form" y="1.5" fill="#61687f"/>'+face+
    '<path fill="#dee3f8" d="M430 0h5v1.5h-1.7V6h-1.6V1.5H430ZM436 0h1.7l1.5 2.5L440.7 0h1.6v6h-1.5V2.3l-1.6 2.4-1.7-2.4V6H436Z"/></svg>'+
    '<i class="glint"></i><i class="glint other"></i></div>'
}
export const pips='<i class="dots"></i>'
export const names=['blue','pink','gold','lime','coal']
const sides=['front','top','east','west','bottom','rear']
export function scenery() {
  document.querySelector('#cubes').innerHTML=[0,1,3,2,1,0,2,3].map((c,i)=>
    '<div class="satellite s'+i+' '+names[c]+'"><div class="cube">'+sides.map(s=>'<div class="face block '+s+'">'+pips+'</div>').join('')+'</div></div>').join('')
}
export function atmos() {
  const bg=document.getElementById('stars'), fg=document.getElementById('effects')
  const s=bg.getContext('2d'), f=fg.getContext('2d')
  let w,h, stars=[], particles=[], prev=0, lastStars=0, wasStatic=false
  const colors=['#40c6ff','#ff3cac','#ffb332','#aaff25','#b8c2e9']
  let fx=true
  function resize(){
    w=innerWidth;h=innerHeight
    const ratio=Math.min(2,devicePixelRatio||1)
    for(const canvas of [bg,fg]){
      canvas.width=w*ratio;canvas.height=h*ratio
      canvas.getContext('2d').scale(ratio,ratio)
    }
    let seed=779
    const rand=()=>(seed=seed*16807%2147483647)/2147483647
    stars=Array.from({length:Math.min(360,w*h/4300)},(_,i)=>({
      x:rand()*w,y:rand()*h,size:i%11===0?2:rand()*1.7+.55, plus:i%11===0,phase:rand()*6.28,
      color:i%4===0?'#cbc6ff':colors[i%5]
    }))
    wasStatic=false
  }
  window.addEventListener('resize',resize)
  resize()
  function frame(t){
    const dt=Math.min(.04,(t-prev)/1000);prev=t
    if(t-lastStars>65 && (fx||!wasStatic)){
      wasStatic=!fx;lastStars=t;s.clearRect(0,0,w,h)
      for(const a of stars){
        const x=Math.floor(a.x),y=Math.floor(a.y+(fx?3*Math.sin(t*.00065+a.phase):0))
        const size=a.size
        s.fillStyle=a.color
        s.globalAlpha=.5+.36*Math.sin(a.phase+t*.0015)
        s.fillRect(x,y,size,size)
        if(a.plus){
          s.fillRect(x-2*size,y,5*size,size)
          s.fillRect(x,y-2*size,size,5*size)
        }
      }
    }
    if(particles.length){
      f.clearRect(0,0,w,h)
      for (const p of particles){
        p.life-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=620*dt
        const k=Math.max(0,Math.min(1,p.life*4))
        f.save();f.translate(p.x,p.y);f.rotate(p.turn*(1-p.life))
        f.fillStyle=p.color;f.globalAlpha=k
        f.fillRect(-p.size*.5,-p.size*.5,p.size*k,p.size*k)
        f.restore()
      }
      particles=particles.filter(p=>p.life>0)
    }
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
  return {
    motion(v){fx=v;wasStatic=false;document.body.classList.toggle('still',!v)},
    burst(x,y,c,count=10,force=1){
      if(!fx)return
      for(let i=0;i<count && particles.length<450;i++){
        const a=Math.random()*Math.PI*2, power=(Math.random()*240+40)*force
        particles.push({x,y,dx:Math.cos(a)*power,dy:Math.sin(a)*power-115,
          size:3+Math.random()*7,turn:(Math.random()-.5)*8,life:.35+Math.random()*.55,
          color:i%5===0?'white':colors[c]})
      }
    },
    celebrate(){for(let i=0;i<10;i++)this.burst(Math.random()*w,h*(.12+Math.random()*.45),i%5,25,1.3)}
  }
}
