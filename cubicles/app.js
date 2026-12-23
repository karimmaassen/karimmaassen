import {icon,logo,names,pips,atmos,scenery} from './art.js'
import {puzzles} from './puzzles.js?v=1.1.1'
import {dayKey,dayLabel,dailyPuzzle,dailyStreak,recordDaily} from './daily.js?v=1.1.1'
import {wrap,shift,resolve,moves,blockMove,enduranceBlocks,BIG_LEVEL,difficulties,makeBoard,squares,atSquare,cursorStep,
  bandFor,snap,slideBand,afterClear,LIMIT,pace,spawn,refill,lineScore,CLEAR_BONUS,LEVEL_SECONDS,OPENING_DELAY,
  approach,lockWave,landing,dock,isFull,clockState,tick} from './engine.js?v=1.1.1'
import {canClear} from './finish.js?v=1.1.9'
import {knownDistance} from './routes.js?v=1.1.9'
import {beginPath,trace,nearest} from './controls.js?v=1.1.7'
import {unlock,sound,audioSettings} from './sound.js?v=1.1.3'

const $=q=>document.querySelector(q)
const app=$('#app')
const version=new URL(import.meta.url).searchParams.get('v')
const storageKey='cubicles.v1'
const initial={sound:true,music:false,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,records:[[],[],[],[]],solved:{},saved:null}
let store=initial, persistent=true
try{store={...initial,...JSON.parse(localStorage.getItem(storageKey))}}catch{}
// Older versions kept just the most recent day's personal best.
const results=store.dailyResults??={}
if(store.dailyBest){
  recordDaily(results,store.dailyBest.day,store.dailyBest.moves)
  delete store.dailyBest
}
window.addEventListener('storage',e=>{
  if(e.key!==storageKey||!e.newValue)return
  const days=JSON.parse(e.newValue).dailyResults
  if(!days)return
  let changed=false
  for(const [day,moves] of Object.entries(days)){
    if(!results[day]||moves<results[day]){
      recordDaily(results,day,moves)
      changed=true
    }
  }
  if(changed&&screen==='home')menu()
})
function save(){
  try{localStorage.setItem(storageKey,JSON.stringify(store))}catch{persistent=false}
}
scenery()
const effects=atmos()
audioSettings(store)
effects.motion(store.motion)
let screen='home',game=null,overlay='',busy=false,generation=0,scoreTab=0
let selection=null,drag=null,guide=null,tapped=null,segment=null,held=false,pending=[]
const shifts=new Set()
let boostId=null
function releaseBoost(){
  shifts.clear();boostId=null
}
function touchBoost(e){
  if(e.target!==e.currentTarget||e.button!==0||!endurance()||overlay||drag||held||boostId!==null)return
  e.preventDefault()
  boostId=e.pointerId
  e.currentTarget.setPointerCapture(boostId)
}
function endBoost(e){if(e.pointerId===boostId)boostId=null}
let usingKeys=matchMedia('(pointer: fine)').matches
function resetInput(){
  releaseBoost()
  selection=null;drag=null;guide=null;tapped=null;segment=null;held=false;pending=[]
}
const pad=(n,k=2)=>String(n).padStart(k,'0')
const number=n=>n.toLocaleString('en-US')
const announce=s=>{$('#status').textContent=s}
const button=(action,label,color,symbol='')=>'<button class="bar '+color+(symbol?'':' noIcon')+'" data-do="'+action+'">'+(symbol?icon(symbol):'')+'<span>'+label+'</span></button>'
const square=(action,label,symbol,disabled=false)=>'<button class="square" title="'+label+'" aria-label="'+label+'" data-do="'+action+'" '+(disabled?'disabled':'')+'>'+icon(symbol)+'</button>'
const stack=s=>'<div class="stack">'+s+'</div>'
const title=s=>'<h1 class="heading">'+s+'</h1>'
const textBtn=(action,label,symbol='',disabled=false)=>'<button class="textbutton" data-do="'+action+'" '+(disabled?'disabled':'')+'>'+(symbol?icon(symbol):'')+label+'</button>'
const back=(text='Back')=>'<button class="back" data-do="back">'+text+'</button>'
function utilities(){
  $('#utility').innerHTML=square('sound',store.sound?'Mute sound':'Enable sound',store.sound?'sound':'muted')+
    (document.fullscreenEnabled?square('fullscreen',document.fullscreenElement?'Exit fullscreen':'Fullscreen',document.fullscreenElement?'small':'full'):'')
}
utilities()
document.addEventListener('fullscreenchange',utilities)
let cachedDay,menuDay
function puzzleOfDay(day){
  if(cachedDay?.day!==day)cachedDay={day,...dailyPuzzle(day)}
  return cachedDay
}
function resumeTarget(day){
  const daily=store.dailySave?.day===day?store.dailySave:null
  const byMode={end:store.saved,puzzle:store.puzzleSave,daily}
  return byMode[store.recent]||store.saved||store.puzzleSave||daily
}
function streakLabel(day){
  const count=dailyStreak(results,day)
  if(!count)return ''
  return `<span class="streak"><svg aria-hidden="true" viewBox="0 0 14 16" shape-rendering="crispEdges">
    <path fill="#ff6228" d="M5 0h2v1h2v2h1v3h1V4h1v2h1v2h1v5h-2v2h-2v1H4v-1H2v-2H0V8h1V6h2v2h1V5h2V2H5z"/>
    <path fill="#ffb02b" d="M7 4h1v3h2v3h1V8h1v5h-2v2H4v-2H2v-3h2v1h1V8h2z"/>
    <path fill="#fff69c" d="M7 9h1v2h2v3H9v2H5v-2H4v-2h2v-1h1z"/>
  </svg>${count}-day streak</span>`
}
function coffeeLink(){
  return `<a class="coffee" href="https://ko-fi.com/karimmaassen" target="_blank" rel="noopener noreferrer">
    <svg aria-hidden="true" viewBox="0 0 18 16" shape-rendering="crispEdges">
      <path fill="#c6d6ff" d="M4 0h1v2H4v2H3V2h1zM8 0h1v2H8v2H7V2h1zM12 0h1v2h-1v2h-1V2h1z"/>
      <path fill="#fff3cd" d="M1 5h13v1h3v1h1v4h-1v1h-4v1h-2v1H4v-1H2v-2H1zm13 3v2h2V8z" fill-rule="evenodd"/>
      <path fill="#ffc34c" d="M1 6h2v5H1zm1 5h2v1h8v-1h1V7h1v5h-1v1h-2v1H4v-1H2zM0 15h15v1H0z"/>
      <path fill="#fa2488" d="M5 8h2v1h1V8h2v2H9v1H8v1H7v-1H6v-1H5z"/>
    </svg>
    <span>Buy Karim a cup of coffee</span>
  </a>`
}
function menu(name='home'){
  const url=new URL(location.href)
  if(url.searchParams.has('daily')){
    url.searchParams.delete('daily')
    history.replaceState(history.state,'',url)
  }
  generation++;busy=false;game=null;resetInput();overlay=''
  announce('')
  document.body.dataset.screen=screen=name
  let body='', cls='sub'
  menuDay=dayKey()
  const canResume=!!resumeTarget(menuDay)
  switch(name){
    case 'home':{
      cls='home'+(canResume?' saved':'')
      const best=Number(results[menuDay])
      const streak=streakLabel(menuDay)
      const progress=store.dailySave?.day===menuDay&&store.dailySave.moves>0
      const detail=best?'Best: '+best+' moves':progress?'Continue':'Unlimited moves'
      const modes=stack((canResume?button('resume','Resume game','lime','play'):'')+
        button('endurance','Endurance','pink','clock')+
        '<p class="description">Survive the waves as they speed up.</p>'+
        button('puzzles','Puzzle challenge','blue','puzzle')+
        '<p class="description">'+puzzles.length+' puzzles. Unlimited moves.</p>'+
        button('daily','Daily Cubicle','gold',best?'check':'star')+
        '<div class="description dailyDetail"><div>'+dayLabel(menuDay)+' · '+detail+'</div>'+
        (streak||best?'<div class="dailyLinks">'+streak+
          (best?'<button class="shareBest" data-do="share">'+icon('share')+'<span>Share best</span></button>':'')+
          '</div>':'')+'</div>')
      const options=stack(button('how','How to play','coal','help')+
        button('settings','Settings','coal','gear')+
        button('scores','High scores','coal','trophy'))
      body=logo()+'<div class="choices">'+modes+options+'</div>'+
        '<div class="credit">A GAME BY <strong>KARIM MAASSEN</strong><span class="version"></span>'+coffeeLink()+'</div>'
      break
    }
    case 'endurance':
      body=logo()+title('Select level')+stack(button('intro','Introduction','gold','help')+
        difficulties.map(({name},i)=>button('end-'+i,name,'blue')).join(''))
      break
    case 'puzzles':{
      const first=puzzles.findIndex((p,i)=>!store.solved[i])
      body=logo()+title('Select puzzle')+'<div class="puzzles">'+puzzles.map((p,i)=>
        '<button class="bar noIcon '+(store.solved[i]?'gold':i===first?'pink':p.large?'lime':'blue')+'" aria-label="Puzzle '+(i+1)+(p.large?', big cubicles':'')+(store.solved[i]?', solved in '+store.solved[i]+' moves':'')+'" data-do="puzzle-'+i+'">'+(store.solved[i]?icon('check'):'')+pad(i+1)+'</button>').join('')+
        '</div><div class="below caption">'+Object.keys(store.solved).length+' / '+puzzles.length+' solved</div>'+
        '<div class="bigLabel">25–30 · 2×2 cubicles</div>'
      break
    }
    case 'settings':
      body=logo()+title('Settings')+stack([['sound','Sound','sound'],['music','Music','music'],['motion','Effects','star']].map(([key,label,ic])=>
        '<button data-do="'+key+'" class="setting" aria-pressed="'+store[key]+'"><span>'+icon(ic)+label+'</span><strong>'+(store[key]?'On':'Off')+'</strong></button>').join('')+
        '<p class="description below">Effects include moving cubes, screen shake and particles.</p>'+
        '<a href="../privacy.html" target="_blank" rel="noopener" style="color:var(--sky);padding:.5em 1em">Privacy</a>')
      break
    case 'scores':{
      const data=store.records[scoreTab]
      body=logo()+title('High scores')+'<div class="records"><div class="scoretabs">'+difficulties.map((d,i)=>'<button class="'+(scoreTab===i?'active':'')+'" data-do="scores-'+i+'">'+d.name+'</button>').join('')+'</div>'+
        Array.from({length:5},(_,i)=>'<div class="record '+(i===0?'best':'')+'"><span>'+(i+1)+'</span><span>'+(data[i]?'Level '+pad(data[i].level):'---')+'</span><span>'+(data[i]?number(data[i].score):'---')+'</span></div>').join('')+
        '<div class="below caption">'+(data.length?'Endurance / Personal bests':'Finish a run to set a score')+'</div></div>'
      break
    }
  }
  app.innerHTML=(name==='home'?'':back())+'<section class="page '+cls+'">'+body+'</section>'
  if(name==='home')$('.version').textContent='v'+version
}
// Refresh a menu left open across midnight. A running daily keeps its own date.
function refreshDay(){
  if(screen==='home'&&menuDay!==dayKey())menu(screen)
}
setInterval(refreshDay,1000)
document.addEventListener('visibilitychange',refreshDay)

const wait=ms=>new Promise(r=>setTimeout(r,store.motion?ms:Math.min(75,ms)))
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
const endurance=()=>game?.mode==='end'
const training=()=>game?.mode==='lesson'
const daily=()=>game?.mode==='daily'
const DAILY_RESCUES=3
const canRescue=()=>daily()&&game.rescues>0&&!!game.rescue
const puzzle=()=>daily()?puzzleOfDay(game.day):puzzles[game.index]
const canHint=()=>training()||game?.mode==='puzzle'
const bigPuzzle=()=>game?.mode==='puzzle'&&puzzle().large
function currentBlocks(){
  if(endurance())return enduranceBlocks(game.board,game.level,game.blocks)
  return bigPuzzle()?squares(game.board,game.blocks):[]
}
let keyDistance=1,cell=0, deferredPause=false, timerSecond=-1
function snapshot(){
  if(!game||training()||busy||!game.board.length||game.over)return
  const copy=JSON.parse(JSON.stringify(game))
  copy.cursor=selection
  if(endurance())store.saved=copy
  else if(daily())store.dailySave=copy
  else store.puzzleSave=copy
  store.recent=game.mode
  save()
}
function run(mode,index,level=1,score=0,restore=null,day=null){
  generation++;busy=false;overlay='';deferredPause=false;resetInput();field=null;keyDistance=1;timerSecond=-1
  game=restore || {mode,index,level,score,history:[],moves:0}
  if(!restore){
    if(daily())game.day=day||dayKey()
    game.board=endurance()?makeBoard(index,level):puzzle().board
  }
  if(daily()){
    // Older saves get the same allowance as a new attempt, never a free undo.
    game.rescues??=DAILY_RESCUES
    game.moves=Math.max(game.moves||0,game.history.length)
    game.history=[]
    game.points=[]
  }
  game.points??=game.history.map(()=>null)
  game.blocks=currentBlocks()
  if(endurance()){
    game.waves??=(game.level-1)*3
    if(game.levelElapsed===undefined){
      // Convert the previous three-wave levels without losing score or a visible wave.
      game.levelElapsed=(game.waves%3)*LEVEL_SECONDS/3
      if(game.wait>0)game.wave=null
    }
    if(!restore)game.wait=OPENING_DELAY
    game.wait??=isFull(game.board)?pace(index,game.level).grace:0
    game.travel??=0
    if(game.wave)game.wave=lockWave(game.board,game.wave)
    else spawn(game)
  }
  lastFrame=performance.now()
  announce('')
  document.body.dataset.screen=screen='game'
  const stat=(tag,id,num,right='')=>'<div class="stats '+right+'"><div class="tag">'+tag+'</div><div class="number" id="'+id+'">'+num+'</div></div>'
  const one=daily()?stat('Daily Cubicle','level',dayLabel(game.day)):endurance()?stat(difficulties[index].name,'level','Level '+pad(level)):stat(training()?'How to play':'Challenge','level',(training()?'Step ':'Puzzle ')+pad(index+1))
  const two=stat(endurance()?'Score':training()?'Moves left':'Moves','value','','right')
  const best=daily()?Number(results[game.day]):store.solved[index]
  const streak=daily()?streakLabel(game.day):''
  const meter=daily()||mode==='puzzle'?'<div class="dailyScore">'+streak+
    (best?'Best · '+best+(best===1?' move':' moves'):streak?'':'Unlimited moves')+'</div>':
    '<div class="meter" aria-hidden="true"></div>'
  app.innerHTML=back('Menu')+'<section class="game">'+logo()+'<div class="hud">'+one+two+square('pause','Pause','pause')+'</div>'+meter+
    '<div class="stage"><div id="incoming" aria-hidden="true"></div><div id="board" tabindex="0" role="application" aria-label="Game board"></div></div>'+
    '<div class="controls"></div><div class="instructions" aria-live="polite"></div></section>'
  $('#board').addEventListener('pointerdown',down)
  $('#board').addEventListener('pointermove',movePointer)
  $('#board').addEventListener('pointerup',up)
  $('#board').addEventListener('lostpointercapture',cancelDrag)
  $('#board').addEventListener('pointercancel',cancelDrag)
  $('#board').addEventListener('contextmenu',e=>e.preventDefault())
  if(endurance()){
    $('.meter').classList.add('time')
    const stage=$('.stage')
    stage.addEventListener('pointerdown',touchBoost)
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(ev,endBoost)
    stage.addEventListener('contextmenu',e=>e.preventDefault())
  }
  renderHUD()
  if(training() || (mode==='puzzle'&&index===0))guide=solution()
  selection=game.cursor||startPoint(game.board,guide)
  layout(true)
  instructions()
  if(restore&&checkLoss(true))return
  snapshot()
  sound('start')
}
function hearts(){
  const left=game.rescues
  const label=left+' of '+DAILY_RESCUES+' rescues left'
  return '<span class="hearts" role="img" aria-label="'+label+'" title="'+label+'">'+
    Array.from({length:DAILY_RESCUES},(_,i)=>
      '<svg aria-hidden="true" viewBox="0 0 13 11" shape-rendering="crispEdges" class="'+(i<left?'full':'spent')+'">'+
      '<path fill="currentColor" d="M2 0h3v1h1v1h1V1h1V0h3v1h1v1h1v3h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H3V7H2V6H1V5H0V2h1V1h1Z"/>'+
      '<path fill="#fff" d="M2 2h2v1H3v1H2z"/>'+
      '<path fill="#06041a" opacity=".32" d="M1 5h11v1h-1v1h-1v1H9v1H8v1H7v1H6v-1H5V9H4V8H3V7H2V6H1Z"/></svg>').join('')+'</span>'
}
function renderHUD(){
  const target=$('#value'), meter=$('.meter')
  if(endurance()){
    target.textContent=number(game.score)
    if(!meter.firstChild)meter.innerHTML='<i></i>'
    $('.controls').innerHTML='<div class="caption" id="clock"></div>'
    renderTime()
  } else {
    const count=training()?puzzle().solution.length-game.history.length:game.moves
    target.textContent=pad(count)
    if(training())meter.innerHTML=puzzle().solution.map((m,i)=>'<i class="'+(i<count?'':'empty')+'"></i>').join('')
    const tools=daily()?'<div class="rescues">Rescues'+hearts()+'</div>':
      textBtn('undo','Undo','undo',!game.history.length)+textBtn('hint','Hint','hint')
    $('.controls').innerHTML=tools+textBtn('retry','Retry','retry')
  }
}
function renderTime(){
  const {toLevel,fraction}=clockState(game)
  $('.meter i').style.transform='scaleX('+fraction+')'
  const sec=Math.ceil(toLevel)
  $('.meter').classList.toggle('danger',sec<=3)
  const clock=$('#clock')
  if(clock&&(sec!==timerSecond||!clock.textContent)){
    clock.textContent='Next level in '+sec+'s'
    timerSecond=sec
  }
  placeIncoming()
}
function instructions(custom){
  const area=$('.instructions')
  if(!area)return
  let msg=custom
  if(!msg&&guide){
    const horizontal=guide.axis==='x', dir=horizontal?(guide.by>0?'right':'left'):(guide.by>0?'down':'up')
    const n=Math.abs(guide.by)
    msg=(usingKeys?'Hold Space and move ':'Slide the highlighted '+(horizontal?'row':'column')+' ')+dir+' by '+n+(n===1?' tile.':' tiles.')
    if(bigPuzzle()){
      const band=bandFor(game.board,game.blocks,startPoint(game.board,guide),guide.axis)
      if(usingKeys){
        const sign=Math.sign(guide.by)
        let presses=0
        for(let i=1;i<=n;i++)if(band.allowed(i*sign))presses++
        msg='Hold Space and press '+dir+' '+(presses===1?'once.':presses===2?'twice.':presses+' times.')
      }else if(band.lines.size>1){
        msg='Slide the highlighted '+(horizontal?'rows':'columns')+' '+dir+' by '+n+(n===1?' tile.':' tiles.')
      }
    }
    if(training()&&game.index===0)msg+=' Match the colors across each row.'
  }
  if(!msg&&endurance()&&isFull(game.board))msg='Board full! Clear a line before the next wave starts.'
  if(!msg&&game.blocks.length&&(bigPuzzle()||endurance()&&game.level===BIG_LEVEL))
    msg='2×2 blocks link rows and columns. Clear a line through a block to split it.'
  if(!msg&&usingKeys&&endurance())msg='Arrows select. Hold Space to slide. Hold Shift to speed up.'
  if(!msg&&usingKeys)msg='Arrows select a tile. Hold Space and use arrows to slide. P pauses.'
  if(!msg&&tapped)msg='Tap another tile in this row or column to slide.'
  if(!msg)msg=training()?'Swipe a whole row or column. The tiles wrap around the edges.':
    endurance()?'Match full lines. Hold an empty spot to speed up incoming tiles.':
    'Swipe a row or column to line up colors. Clear the whole board.'
  area.textContent=msg
}
function startPoint(b,move){
  return {x:move?.axis==='y'?move.line:Math.floor(b[0].length/2),
    y:move?.axis==='x'?move.line:Math.floor(b.length/2)}
}
function tileMarkup(c,x,y,extra='',n=1){
  return '<div class="tile '+names[c]+' '+extra+'" data-x="'+x+'" data-y="'+y+'" style="width:'+n*cell+'px;height:'+n*cell+'px;left:'+x*cell+'px;top:'+y*cell+'px"><div class="block">'+pips+'</div></div>'
}
let field=null
function describeBoard(box,b){
  const finished=overlay==='lost'
  const info=finished?'Final board. ':'Arrows select. Hold Space and use arrows to slide. '
  box.setAttribute('role',finished?'img':'application')
  box.tabIndex=finished?-1:0
  box.setAttribute('aria-label',b[0].length+' by '+b.length+' board. '+info+b.map(r=>r.map(c=>names[c]).join(' ')).join('. '))
}
function layout(enter=false,b=game.board){
  const box=$('#board'),area=$('.stage')
  if(!b.length){box.innerHTML='';box.style.width='0px';return}
  const w=b[0].length,h=b.length
  cell=Math.floor((area.clientWidth-10)/LIMIT)
  const dx=Math.floor((area.clientWidth-LIMIT*cell)/2)
  const dy=area.clientHeight-Math.floor((area.clientHeight-LIMIT*cell)/2)-h*cell
  Object.assign(box.style,{width:w*cell+'px',height:h*cell+'px',left:dx+'px',top:dy+'px',transform:'none'})
  describeBoard(box,b)
  box.innerHTML=b.map((row,y)=>row.map((c,x)=>tileMarkup(c,x,y)).join('')).join('')+
    game.blocks.map(({x,y,c})=>tileMarkup(c,x,y,'big',2)).join('')
  if(enter&&store.motion){
    box.querySelectorAll('.tile').forEach(t=>t.animate([{opacity:0,transform:'scale(.55)'},{opacity:1,transform:'scale(1)'}],{duration:210,delay:(+t.dataset.y + +t.dataset.x)*18,fill:'backwards',easing:'ease-out'}))
  }
  if(endurance())drawIncoming()
  highlight()
}
// The playfield can redraw on every turn. Keep the actual incoming nodes
// alive for the entire flight, including clears, refills and resizes.
function drawIncoming(){
  const wave=game.wave,layer=$('#incoming')
  if(!wave){
    if(field)layer.replaceChildren()
    field=null
    return
  }
  if(field?.wave!==wave){
    const tiles=approach(game.board,wave)
    layer.innerHTML=tiles.map(({x,y,c})=>tileMarkup(c,x,LIMIT-1-y)).join('')
    field={wave,pieces:tiles.map((v,i)=>({...v,el:layer.children[i]}))}
  }
  const area=$('.stage'),width=area.clientWidth,height=area.clientHeight
  if(field.width!==width||field.height!==height){
    field.width=width;field.height=height
    field.left=Math.floor((width-LIMIT*cell)/2)
    field.top=height-LIMIT*cell-Math.floor((height-LIMIT*cell)/2)
    for(const {x,y,el} of field.pieces){
      Object.assign(el.style,{width:cell+'px',height:cell+'px',left:x*cell+'px',top:(LIMIT-y-1)*cell+'px'})
    }
  }
  placeIncoming()
}
function placeIncoming(){
  if(!field||field.wave!==game.wave)return
  const {left,top,width,wave,pieces}=field
  const {progress:p}=clockState(game)
  const right=width-left-wave.width*cell
  const above=top+(LIMIT-wave.height)*cell
  for(const a of pieces){
    const x=left+(a.dx?right*(1-p):0)
    const y=top-(a.dy?above*(1-p):0)
    a.el.style.transform='translate('+x+'px,'+y+'px)'
  }
}
// Only after contact do we bridge any gap left by cleared lines. Surplus
// pieces return to their own edge and are reserved by lane in the engine.
async function closeGaps(board){
  const {left,top,width,pieces}=field
  const duration=shifts.size||boostId!==null?75:190
  for(const tile of pieces){
    const {x,y,el}=tile
    const to=landing(board,tile)
    const tx=to?left+(to.x-x)*cell:tile.dx?width-x*cell:left
    const ty=to?top+(y-to.y)*cell:tile.dy?(y-LIMIT)*cell:top
    el.animate([{transform:el.style.transform},{transform:'translate('+tx+'px,'+ty+'px)'}],
      {duration,easing:'ease-in-out',fill:'forwards'})
  }
  await wait(duration)
}
function highlight(){
  const box=$('#board')
  box.querySelector('.hintArrow')?.remove()
  const big=selection&&atSquare(game.blocks,selection)
  const selected=big||selection
  const hintBand=guide&&bandFor(game.board,game.blocks,startPoint(game.board,guide),guide.axis)
  const grabbed=!!(held||drag||segment)
  box.classList.toggle('dragging',grabbed)
  for(const t of box.querySelectorAll('.tile')){
    const x=+t.dataset.x,y=+t.dataset.y
    const size=t.classList.contains('big')
    const focus=selected?.x===x && selected?.y===y && size===!!big
    t.classList.toggle('marked',!!hintBand?.contains({x,y}))
    t.classList.toggle('selected',focus)
    t.classList.toggle('onLine',grabbed&&!!selection&&(segment?segment.band.contains({x,y}):selection.x===x||selection.y===y))
  }
  if(guide){
    const h=guide.axis==='x', s=Math.sign(guide.by)
    const a=document.createElement('div')
    a.className='hintArrow'
    const from=h?game.board[0].length:game.board.length
    const index=Math.max(0,Math.floor(from/2)-(s>0?1:0))
    a.style.cssText='width:'+cell+'px;height:'+cell+'px;top:'+(h?guide.line:index)*cell+'px;left:'+(h?index:guide.line)*cell+'px;--dx:'+(h?s*62:0)+'%;--dy:'+(h?0:s*62)+'%'
    a.innerHTML='<svg viewBox="0 0 16 16" style="transform:rotate('+(h?(s>0?0:180):(s>0?90:270))+'deg)"><path d="M1 6H9V2H11V4H13V6H15V10H13V12H11V14H9V10H1Z" fill="white" stroke="#151327" stroke-width=".7"/></svg>'
    box.append(a)
  }
}
function lineTiles(band) {
  const box=$('#board')
  box.querySelectorAll('.copy').forEach(t=>t.remove())
  const tiles=[...box.querySelectorAll('.tile')].filter(el=>band.contains({x:+el.dataset.x,y:+el.dataset.y}))
  for(const t of tiles)t.getAnimations().forEach(a=>a.cancel())
  const copies=tiles.map(t=>{const c=t.cloneNode(true);c.classList.add('copy');box.append(c);return c})
  return {tiles,copies,band}
}
function paintLine(group,offset) {
  const {tiles,copies,band}=group
  const span=band.span*cell
  offset%=span
  function paint(t,delta) {
    t.style.transform=band.axis==='x'?'translateX('+delta+'px)':'translateY('+delta+'px)'
  }
  tiles.forEach(t=>paint(t,offset))
  copies.forEach(t=>paint(t,offset+(offset<0?span:-span)))
}
// Sample-by-sample input is kept live across a turn. Only actual dissolves
// temporarily queue movement, never ordinary snap animations.
function command(cmd){
  if(overlay||!game||game.over)return
  if(busy){
    const last=pending.at(-1)
    if(cmd.kind==='pointer'&&last?.kind==='pointer'&&last.axis===cmd.axis)pending[pending.length-1]=cmd
    else pending.push(cmd)
    return
  }
  if(cmd.kind==='release'){finishSegment();if(!busy&&!overlay)highlight();return}
  if(segment&&segment.band.axis!==cmd.axis){
    finishSegment()
    if(busy||overlay){command(cmd);return}
  }
  if(cmd.kind==='select'){
    selection=cursorStep(game.board,game.blocks,selection,cmd.axis,cmd.by)
    tapped=null;highlight();instructions();sound('select');return
  }
  if(!segment){
    guide=null;tapped=null
    const band=bandFor(game.board,game.blocks,selection,cmd.axis)
    segment={band,offset:0,steps:0}
    highlight()
    segment.group=lineTiles(band)
  }
  const last=segment.steps
  if(cmd.kind==='pointer'){
    segment.offset=cmd.offset
    segment.steps=snap(segment.band,nearest(cmd.offset,cell))
  }else{
    segment.steps=snap(segment.band,segment.steps+cmd.by)
    const target=segment.steps*cell
    if(store.motion){
      const active=segment, start=performance.now(), from=segment.offset
      const draw=t=>{
        if(segment!==active||active.frame!==draw)return
        const elapsed=Math.max(0,Math.min(1,(t-start)/95))
        active.offset=target+(from-target)*(1-elapsed)**2
        paintLine(active.group,active.offset)
        if(elapsed<1)requestAnimationFrame(draw)
      }
      active.frame=draw
      requestAnimationFrame(draw)
    }else segment.offset=target
  }
  if(segment.steps!==last)sound('step',Math.abs(segment.steps)%8)
  paintLine(segment.group,segment.offset)
}
function replay(){
  while(pending.length&&!busy&&!overlay)command(pending.shift())
}
function down(e){
  if(e.button!==0||busy||overlay||drag||held||!game)return
  e.preventDefault();unlock()
  const box=$('#board'),r=box.getBoundingClientRect()
  const x=Math.floor((e.clientX-r.left)/cell),y=Math.floor((e.clientY-r.top)/cell)
  if(!game.board[y]||game.board[y][x]===undefined)return
  box.setPointerCapture(e.pointerId)
  drag={id:e.pointerId,x,y,path:beginPath(e.clientX,e.clientY,cell),old:tapped}
  selection={x,y};tapped=null;keyDistance=1;usingKeys=false
  highlight();instructions()
}
function movePointer(e){
  if(!drag||drag.id!==e.pointerId||overlay)return
  for(const sample of [...(e.getCoalescedEvents?.()||[]),e]){
    const update=trace(drag.path,sample.clientX,sample.clientY)
    if(update)command({kind:'pointer',...update})
    if(!drag)break // A turn can spend the final move before the finger lifts.
  }
}
function up(e){
  if(!drag||drag.id!==e.pointerId)return
  movePointer(e)
  if(!drag)return
  const d=drag;drag=null
  if(!d.path.axis&&!busy){
    const v=d.old
    if(v&&(v.x!==d.x||v.y!==d.y)&&(v.x===d.x||v.y===d.y)){
      selection=v
      command({kind:'step',axis:v.x===d.x?'y':'x',by:v.x===d.x?d.y-v.y:d.x-v.x})
    }else{
      tapped={x:d.x,y:d.y}
      sound('select');highlight();instructions();return
    }
  }
  command({kind:'release'})
}
function cancelDrag(e){
  if(e&&e.pointerId!==drag?.id)return
  drag=null;tapped=null;held=false;segment=null;pending=[]
  if(game&&!busy&&!game.over){if(training())guide=solution();layout();instructions()}
}

function floatText(value,bonus=false){
  const el=document.createElement('div')
  el.className='floater';el.textContent=value
  if(bonus)el.style.cssText='top:63%;font-size:clamp(20px,5vw,32px);color:#c1fc44'
  $('.stage').append(el)
  if(store.motion)el.animate([{opacity:0,transform:'scale(.66)'},{opacity:1,transform:'translateY(-8px) scale(1.05)',offset:.18},{opacity:1,transform:'translateY(-29px)',offset:.55},{opacity:0,transform:'translateY(-69px)'}],{duration:850,fill:'forwards'})
  setTimeout(()=>el.remove(),store.motion?860:450)
}
function shake(){
  if(store.motion)$('.stage').animate([{transform:'translate(-4px,2px)'},{transform:'translate(4px,-3px)'},{transform:'translate(-2px,2px)'},{transform:'none'}],{duration:175})
}
function finishSegment(){
  if(!segment)return
  const {band,steps,offset}=segment
  segment=null
  const prev=game.board
  const point=selection
  const shifted=slideBand(prev,game.blocks,point,band,steps)
  const m={axis:band.axis,line:point[band.perpendicular],by:steps}
  if(!steps||steps%band.span===0){
    if(training())guide=solution()
    layout();instructions();return
  }
  if(training()){
    const valid=solution()
    if(valid&&(m.axis!==valid.axis||m.line!==valid.line||wrap(m.by-valid.by,band.span)!==0)){
      sound('error');guide=valid;layout();instructions();return
    }
  }
  if(endurance())game.moves++
  else if(!same(prev,shifted.board)||!same(game.blocks,shifted.blocks)){
    if(!daily()){
      game.history.push(bigPuzzle()?{board:prev,blocks:game.blocks}:prev)
      game.points.push({...point})
    }
    game.moves++
  }
  selection=shifted.point
  game.board=shifted.board
  game.blocks=shifted.blocks
  guide=null
  sound('slide')
  renderHUD()
  layout()
  const delta=offset-steps*cell
  if(store.motion&&Math.abs(delta)>1){
    const group=lineTiles(band)
    const duration=Math.min(120,55+Math.abs(delta)*.5)
    paintLine(group,delta)
    // Settle without locking the next input. Copies are removed on redraw.
    const transition=(t,from,to)=>t.animate([{transform:from},{transform:to}],{duration,easing:'ease-out'})
    const elements=[...group.tiles,...group.copies]
    const poses=elements.map(t=>t.style.transform)
    paintLine(group,Math.sign(delta)*.001)
    elements.forEach((t,i)=>transition(t,poses[i],t.style.transform))
    setTimeout(()=>group.copies.forEach(t=>t.remove()),duration)
  }
  doClears(generation,prev,point)
}
async function doClears(token,prev,point){
  const {steps,board}=resolve(game.board)
  // Only a clear can strand a Daily board. Save the position before the
  // entire chain, even if the player keeps dragging during the animation.
  if(daily()&&game.rescues>0&&steps.length&&board.length){
    game.rescue={board:prev,cursor:point,previous:game.rescue}
  }
  const scoreLevel=game.level
  let chain=0
  busy=steps.length>0
  for(const step of steps){
    const {rows,cols,next}=step
    const lines=rows.length+cols.length
    const eliminated=[], keep=[]
    for(const t of [...$('#board').children]){
      if(!t.classList.contains('tile')||t.classList.contains('copy'))continue
      const x=+t.dataset.x,y=+t.dataset.y
      if(t.classList.contains('big')&&(rows.includes(y)||rows.includes(y+1)||cols.includes(x)||cols.includes(x+1))){
        t.remove();continue
      }
      if(rows.includes(y)||cols.includes(x)){t.classList.add('clearing');eliminated.push(t)}
      else keep.push(t)
    }
    const combo=++chain
    const points=lineScore(step,combo,scoreLevel)
    sound('clear',combo-1)
    if(endurance()){game.score+=points;renderHUD()}
    await wait(135)
    if(token!==generation)return
    shake()
    for(const t of eliminated){
      const rect=t.getBoundingClientRect()
      effects.burst(rect.x+rect.width/2,rect.y+rect.height/2,step.board[+t.dataset.y][+t.dataset.x],9)
      if(store.motion)t.animate([{transform:'scale(1)'},{transform:'scale(.02) rotate(25deg)',opacity:0}],{duration:176,fill:'forwards'})
    }
    if(endurance())floatText((chain>1?'x'+chain+' ':'')+'+'+number(points))
    else if(chain>1)floatText('Chain x'+chain)
    else if(lines>=2)floatText(lines+' lines!')
    await wait(175)
    if(token!==generation)return
    if(next.length&&store.motion) {
      for(const t of keep) {
        const dx=-cols.filter(i=>i<+t.dataset.x).length*cell
        const dy=rows.filter(i=>i>+t.dataset.y).length*cell
        t.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px)'}],{duration:150,easing:'ease-out',fill:'forwards'})
      }
      await wait(150)
      if(token!==generation)return
    }
    const rest=afterClear(game.blocks,selection,step)
    game.blocks=rest.blocks;selection=rest.point
    game.board=next;layout()
  }
  if(!board.length){
    if(endurance()){
      refill(game)
      floatText('All clear +'+number(CLEAR_BONUS),true)
      sound('win')
      renderHUD()
      selection=startPoint(game.board)
      layout(true)
    }else{
      await wait(260)
      if(token!==generation)return
      busy=false;won();return
    }
  }
  busy=false
  if(training())guide=solution()
  const merged=(endurance()||bigPuzzle())&&mergeBlocks()
  if(checkLoss(steps.length>0||merged))return
  if(endurance()){
    // A wave that fills the board but immediately clears a line needs only the normal gap.
    if(game.waves>0&&!isFull(game.board)&&game.wait>0)game.wait=Math.min(game.wait,pace(game.index,game.level).gap)
    renderTime()
  }
  if(steps.length){
    if(cell!==Math.floor(($('.stage').clientWidth-10)/LIMIT))layout()
    highlight()
  }
  instructions();snapshot()
  if(deferredPause||document.hidden)pause()
  else if(steps.length)replay()
}

function losePuzzle(){
  if(canRescue()){
    // Reopening a stuck Daily must present the same choice at the same cost.
    snapshot()
    sound('warn')
  }else{
    if(daily()){
      if(store.dailySave?.day===game.day)store.dailySave=null
    }else store.puzzleSave=null
    save()
    sound('fail')
  }
  game.over=true
  showLoss()
}

function* puzzleOutcome(board,blocks,rescue){
  if(yield* canClear(board,blocks))return {solvable:true}
  // Consecutive clears can outrun the background check. In that case
  // skip any already stranded position when locating the fatal slide.
  while(rescue?.previous&&!(yield* canClear(rescue.board)))rescue=rescue.previous
  return {solvable:false,rescue}
}

// A slide is reversible unless it clears lines or forms a new linked block.
// Check after either event, restore or undo. Ignore superseded searches.
let checkId=0
function checkLoss(changed){
  if(!changed||training()||endurance())return false
  const id=++checkId,attempt=game
  if(!daily()&&knownDistance(game.index,game,bigPuzzle())!==undefined)return false
  const search=puzzleOutcome(game.board,bigPuzzle()?game.blocks:undefined,game.rescue)
  function advance(){
    if(game!==attempt||busy||game.over||id!==checkId)return
    const end=performance.now()+3
    do{
      const result=search.next()
      if(result.done){
        if(daily())game.rescue=result.value.rescue
        if(!result.value.solvable)losePuzzle()
        return
      }
    }while(performance.now()<end)
    requestAnimationFrame(advance)
  }
  advance()
  return game.over
}

function mergeBlocks(){
  const blocks=currentBlocks()
  if(blocks.length===game.blocks.length)return false
  game.blocks=blocks
  layout()
  return true
}

function solution(){
  if(!canHint())return null
  const p=puzzle()
  const step=p.large?blockMove:({board},move)=>resolve(shift(board,move))
  let state={board:p.board,blocks:p.large?squares(p.board):[]}
  // Match the position, even after a detour longer than the original path.
  for(const move of p.solution){
    if(same(state.board,game.board)&&(!p.large||same(state.blocks,game.blocks)))return move
    state=step(state,move)
  }
  let best, distance=Infinity
  for(const m of moves(game.board)){
    const next=step(game,m)
    if(!next)continue
    const n=knownDistance(game.index,next,p.large)
    if(n!==undefined&&n<distance){best=m;distance=n}
  }
  return best
  return null
}
function hint(){
  if(!canHint())return
  const m=solution()
  if(!m){dialog('rewind');return}
  guide=m;selection=startPoint(game.board,m);tapped=null;highlight();instructions()
}
function leaveLoss(){
  dismiss()
  $('.game').classList.remove('lost')
  $('.hud .square').outerHTML=square('pause','Pause','pause')
  game.over=false
}
function useRescue(){
  if(overlay!=='lost'||!canRescue())return
  leaveLoss()
  game.board=game.rescue.board
  selection=game.rescue.cursor
  game.rescue=null
  game.rescues--
  // Preserve the moves total, including the slide that caused the loss.
  renderHUD();layout();snapshot()
  instructions('Board restored. The move still counts.')
}
function undo(rewind=false){
  if(!canHint()||!game.history.length)return
  if(overlay==='lost')leaveLoss()
  // A hint rewind can now cover a long detour. Redraw and save just once.
  do{
    const previous=game.history.pop()
    if(bigPuzzle()){
      game.board=previous.board
      game.blocks=previous.blocks
    }else game.board=previous
    game.moves--
    selection=game.points.pop()
  }while(rewind&&game.history.length&&!solution())
  guide=training()?solution():null;tapped=null;selection??=startPoint(game.board,guide)
  renderHUD();layout();instructions()
  if(!checkLoss(true))snapshot()
}
function won(){
  game.over=true
  effects.celebrate();sound('win')
  if(training()){dialog('learned');return}
  if(daily()){
    recordDaily(results,game.day,game.moves)
    if(store.dailySave?.day===game.day)store.dailySave=null
    save();dialog('dailywin');return
  }
  store.solved[game.index]=Math.min(store.solved[game.index]||Infinity,game.moves)
  store.puzzleSave=null
  save();dialog('win')
}
function addRecord(g){
  if(g.score>0){
    const records=store.records[g.index]
    records.push({score:g.score,level:g.level})
    records.sort((a,b)=>b.score-a.score||b.level-a.level)
    records.splice(5)
    scoreTab=g.index
  }
  store.saved=null;save()
}
async function arrive(){
  // Settle the player's last stroke before testing capacity.
  if(segment){
    if(drag){
      drag.path=beginPath(drag.path.x,drag.path.y,cell)
      drag.old=null
    }
    finishSegment()
    if(busy||overlay||!clockState(game).due)return
  }
  if(isFull(game.board)){
    game.over=true;sound('fail')
    addRecord(game);showLoss();return
  }
  const old=game.board
  const token=generation
  if(store.motion&&(game.wave.width!==old[0].length||game.wave.height!==old.length)){
    busy=true
    await closeGaps(old)
    if(token!==generation)return
  }
  const b=dock(old,game.wave,game.reserve??={top:[],right:[]})
  const dy=b.length-old.length
  selection={...selection,y:selection.y+dy}
  game.blocks=game.blocks.map(block=>({...block,y:block.y+dy}))
  tapped=null
  if(drag){
    drag.path=beginPath(drag.path.x,drag.path.y,cell)
    drag.old=null;drag.x=selection.x;drag.y=selection.y
  }
  game.board=b;game.waves++
  game.wave=null
  const timing=pace(game.index,game.level)
  game.wait=isFull(b)?timing.grace:timing.gap
  game.travel=0
  sound('wave');layout();renderHUD()
  doClears(token)
  if(!busy&&!overlay)replay()
}
let lastFrame=performance.now(),saveMoment=0
function timer(t){
  const dt=Math.max(0,(t-lastFrame)/1000);lastFrame=t
  if(endurance()&&!overlay&&!document.hidden&&!game.over){
    const previousLevel=game.level
    const clock=tick(game,dt,shifts.size>0||boostId!==null,busy)
    if(previousLevel!==game.level){
      $('#level').textContent='Level '+pad(game.level)
      if(!busy&&!drag&&!held&&!segment){
        mergeBlocks()
        instructions()
      }
      sound('start')
    }
    const launched=!busy&&spawn(game)
    if(launched)drawIncoming()
    renderTime()
    if(!busy&&clock.due)arrive()
    else if(!busy&&(launched||previousLevel!==game.level||t-saveMoment>=3000)){
      snapshot();saveMoment=t
    }
  }
  requestAnimationFrame(timer)
}
requestAnimationFrame(timer)

function markUnmatched(){
  const tiles=game.board.flat()
  const singles=tiles.filter(c=>tiles.indexOf(c)===tiles.lastIndexOf(c))
  for(const tile of $('#board').querySelectorAll('.tile')){
    if(singles.includes(game.board[tile.dataset.y][tile.dataset.x]))tile.classList.add('unmatched')
  }
  return singles.length
}

function stopInput(which){
  releaseBoost()
  overlay=which;drag=null;held=false;segment=null;pending=[];tapped=null
}

// Keep the final board and last slide animation visible. A background puzzle
// check can finish while paused or partway through a new, uncommitted drag.
function showLoss(){
  if(overlay)dismiss()
  const interrupted=!!segment
  stopInput('lost')
  if(interrupted)layout()
  else{highlight();describeBoard($('#board'),game.board)}
  const normal=game.mode==='puzzle'
  let reason
  if(endurance())reason='The board was full when the next wave started.'
  else{
    const singles=markUnmatched()
    reason=singles===1?'The marked tile has no match left.':
      singles?'Each marked tile is the last of its color.':'No combination of moves can clear the board.'
  }
  $('.game').classList.add('lost')
  $('.hud .square').outerHTML=normal?square('puzzles','Puzzle list','grid'):square('home','Main menu','home')
  const heading=canRescue()?'Stuck! '+hearts():'Game over'
  $('.instructions').innerHTML='<strong>'+heading+'</strong><span>'+reason+'</span>'
  $('.controls').innerHTML=canRescue()?
    button('rescue','Use rescue','pink','undo')+button('retry','Try again','blue','retry'):
    button('retry','Try again','pink','retry')+
    (endurance()?button('scores','High scores','gold','trophy'):
      normal&&game.history.length?button('undo','Undo','blue','undo'):'')
  $('.controls .bar').focus({preventScroll:true})
}

function dialog(which,newIndex){
  stopInput(which)
  let heading='',desc='',buttons='',ic='pause'
  const home=button('home','Main menu','blue','home')
  const resume=button('continue','Resume','pink','play')
  const list=button('puzzles','Puzzle list','blue','grid')
  const puzzleNum=game?game.index+1:0
  if(which==='pause'){
    heading='Paused'
    if(training()){
      desc='Drag a tile and turn without lifting. On a keyboard, select with arrows and hold Space while moving.'
      buttons=resume+home
    }else if(endurance()){
      desc='Earn 10 points per dot, times level and chain. Clear the board for 500 extra. A full board ends your run when the next wave starts.'
      buttons=resume+button('home','Save and exit','blue','home')+textBtn('endrun','End run')
    }else{
      desc=daily()?'Take as many moves as you need. You get '+DAILY_RESCUES+' rescues per attempt. If you get stuck, spend a heart to reverse the move. It still counts.':
        'Clear the board by matching full rows or columns. Take as many moves as you need.'
      buttons=resume+button('retry','Restart','gold','retry')+(daily()?home:list+textBtn('home','Main menu'))
    }
    if(!persistent&&!training())desc+=' Progress is only available in this tab.'
  }else if(which==='dailywin'){
    ic='trophy'
    heading='Daily solved!'
    desc=dayLabel(game.day)+' · Cleared in '+game.moves+' moves'+
      '<span class="winStreak">'+streakLabel(game.day)+'</span>'+
      (game.day===dayKey()?'Next puzzle at midnight in New York.':'A new Daily Cubicle is ready.')
    buttons=button('share','Share result','gold','share')+
      (game.day===dayKey()?button('retry','Replay','pink','retry'):button('daily','Daily Cubicle','pink','star'))+home+
      '<div class="dailyCoffee"><p>Enjoyed that?</p>'+coffeeLink()+'</div>'
  }else if(which==='win'){
    ic='trophy'
    const last=puzzleNum===puzzles.length
    heading=Object.keys(store.solved).length===puzzles.length?'All solved!':'Puzzle solved!'
    desc='Puzzle '+pad(puzzleNum)+' cleared in '+game.moves+(game.moves===1?' move.':' moves.')
    buttons=(last?'':button('next','Next puzzle','pink','play'))+list+textBtn('retry','Replay')
  }else if(which==='learned'){
    ic='star'
    heading=['Rows cleared!','Columns cleared!','You got it!'][game.index]
    desc=['Every solid row disappears. Now slide a row to match the colors vertically.',
      'A tile that slides off one side returns on the other. Try clearing the next board in two moves.',
      'A clear can set off another clear. Try Endurance to race the clock or solve a puzzle at your own pace.'][game.index]
    buttons=(game.index===2?button('end-0','Endurance','pink','clock')+button('puzzles','Puzzles','blue','puzzle'):button('next','Continue','pink','play'))+textBtn('home','Main menu')
  }else if(which==='rewind'){
    ic='hint';heading='Rewind for hint?'
    desc='No hint is available for this position. Go back to the last step with a hint?'
    buttons=button('rewind','Rewind','blue','undo')+textBtn('continue','Cancel')
  }else if(which==='replace'){
    ic='clock';heading='Saved run'
    desc='Starting a new run ends your saved game on level '+store.saved.level+' and records its score.'
    buttons=button('load-end','Resume run','pink','play')+button('new-'+newIndex,'New run','blue','retry')+textBtn('dismiss','Cancel')
  }else if(which==='endrun'){
    ic='trophy';heading='End this run?'
    desc='Your score of '+number(game.score)+' will be final.'
    buttons=button('finish','End run','pink','trophy')+textBtn('continue','Resume')
  }
  $('.overlay')?.remove()
  for (const child of app.children)child.inert=true
  app.insertAdjacentHTML('beforeend','<section class="overlay"><div class="panel" role="dialog" aria-modal="true" aria-label="'+heading+'"><div class="heroIcon '+(ic==='pause'?'blueIcon':'')+'">'+icon(ic)+'</div>'+title(heading)+'<p class="description">'+desc+'</p>'+stack(buttons)+'</div></section>')
  if(which==='win'){
    $('.panel .bar').focus({preventScroll:true})
  }
  announce(heading)
}
function dismiss(){
  announce('')
  $('.overlay')?.remove();overlay='';deferredPause=false
  for(const child of app.children)child.inert=false
  lastFrame=performance.now()
}
function pause(){
  if(!game||overlay)return
  if(busy){deferredPause=true;return}
  cancelDrag();snapshot();dialog('pause')
}
function resume(g){
  if(g)run(g.mode,g.index,g.level,g.score,JSON.parse(JSON.stringify(g)))
}
function openDaily(){
  const day=dayKey()
  if(store.dailySave?.day===day)resume(store.dailySave)
  else run('daily',0,1,0,null,day)
}
async function shareDaily(){
  const btn=$('[data-do="share"]')
  const result=overlay==='dailywin'?game:{day:menuDay,moves:results[menuDay]}
  if(!btn||btn.disabled||!result.moves)return
  const {day,moves}=result
  // Keep the message short even for long, unlimited attempts.
  const colors=['🟦','🟪','🟧','🟩']
  const squares=moves>30?colors.join(''):Array.from({length:moves},(_,i)=>
    (i&&i%10===0?'\n':'')+colors[i%colors.length]).join('')
  const text=`Daily Cubicle · ${dayLabel(day)}, ${day.slice(0,4)}\n${squares} 🏆\nCleared in ${moves} moves · 🔥 ${dailyStreak(results,day)}-day streak`
  const url='https://karimmaassen.com/cubicles/?daily'
  btn.disabled=true
  try{
    if(navigator.share){
      try{
        await navigator.share({text,url})
        return
      }catch(error){
        if(error.name==='AbortError'||!btn.isConnected)return
      }
    }
    const message=text+'\n'+url
    try{
      await navigator.clipboard.writeText(message)
    }catch{
      if(!btn.isConnected)return
      const dialog=document.createElement('dialog')
      dialog.className='copyResult'
      dialog.setAttribute('aria-label','Copy result')
      dialog.innerHTML='<p>Select and copy your result</p><textarea readonly aria-label="Daily Cubicle result"></textarea><form method="dialog"><button class="textbutton">Close</button></form>'
      document.body.append(dialog)
      dialog.onclose=()=>dialog.remove()
      dialog.querySelector('textarea').value=message
      dialog.showModal()
      dialog.querySelector('textarea').select()
      return
    }
    if(!btn.isConnected)return
    const label=btn.querySelector('span')
    const original=btn.classList.contains('shareBest')?'Share best':'Share result'
    label.textContent='Copied!'
    announce('Result copied to clipboard')
    clearTimeout(label.restoreTimer)
    label.restoreTimer=setTimeout(()=>{label.textContent=original},2000)
  }finally{
    btn.disabled=false
  }
}
function action(id){
  if(['sound','music','motion'].includes(id)){
    store[id]=!store[id]
    if(id==='music'&&store.music)store.sound=true
    audioSettings(store);unlock();effects.motion(store.motion);save();utilities()
    if(screen==='settings'){
      for(const key of ['sound','music','motion']){
        const btn=$('.setting[data-do="'+key+'"]')
        btn.setAttribute('aria-pressed',String(store[key]))
        btn.querySelector('strong').textContent=store[key]?'On':'Off'
      }
    }
    sound(id==='sound'?'start':'tap');return
  }
  unlock()
  if(id==='fullscreen'){
    sound('tap')
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})
    else document.documentElement.requestFullscreen().catch(()=>announce('Fullscreen unavailable'))
    return
  }
  if((held||drag)&&!busy)cancelDrag()
  if(busy){if(id==='pause'||id==='back')pause();return}
  sound(['back','home','undo','dismiss'].includes(id)?'back':'tap')
  const [key,val]=id.split('-'), index=+val
  switch(key){
    case 'back':if(game)pause();else menu();break
    case 'home':case 'settings':case 'puzzles':case 'endurance':menu(key);break
    case 'scores':if(val!==undefined)scoreTab=index;menu('scores');break
    case 'how':case 'intro':run('lesson',0);break
    case 'end':if(store.saved)dialog('replace',index);else run('end',index);break
    case 'new':addRecord(store.saved);run('end',index);break
    case 'load':resume(store.saved);break
    case 'resume':resume(resumeTarget(dayKey()));break
    case 'daily':openDaily();break
    case 'share':shareDaily();break
    case 'puzzle':run('puzzle',index);break
    case 'pause':pause();break
    case 'continue':case 'dismiss':dismiss();break
    case 'endrun':dialog('endrun');break
    case 'finish':game.over=true;addRecord(game);menu('scores');break
    case 'next':
      run(game.mode,game.index+1)
      break
    case 'hint':hint();break
    case 'rewind':
      dismiss()
      undo(true)
      hint();break
    case 'undo':if(canHint())undo();break
    case 'rescue':useRescue();break
    case 'retry':run(game.mode,game.index,1,0,null,game.day);break
  }
}
document.addEventListener('click',e=>{
  const btn=e.target.closest('button[data-do]')
  if(btn&&!btn.disabled&&!btn.closest('[inert]'))action(btn.dataset.do)
})
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||$('.copyResult'))return
  const k=e.key.toLowerCase()
  if(k==='escape'){
    e.preventDefault()
    if(overlay){
      if(['pause','endrun','rewind','replace'].includes(overlay))dismiss()
      else menu(game?.mode==='puzzle'?'puzzles':'home')
    }else if(screen!=='home')action('back')
    return
  }
  if(k==='m'&&!e.repeat){action('sound');return}
  if(overlay||!game){
    const lost=overlay==='lost'
    if(lost&&k==='z'&&game.mode==='puzzle'&&!e.repeat){action('undo');return}
    // Holding Space to slide should never activate the focused retry button.
    if(lost&&(k===' '||e.repeat&&(k.startsWith('arrow')||k==='enter'))){e.preventDefault();return}
    if(k.startsWith('arrow')){
      const all=[...document.querySelectorAll(lost?'.controls button, .hud button':overlay?'.panel button, .panel a[href]':'.page button, .page a[href]')]
      const jump=screen==='puzzles'&&!overlay?6:1
      const pos=all.indexOf(document.activeElement)
      const delta={arrowup:-jump,arrowdown:jump,arrowleft:-1,arrowright:1}[k]
      if(all.length){e.preventDefault();all[pos<0?0:wrap(pos+delta,all.length)].focus()}
    }else if(k==='enter'&&!e.repeat&&!document.activeElement?.matches('button,a[href]')){
      e.preventDefault();$(lost?'.controls button':overlay?'.panel button':'.page button')?.click()
    }
    return
  }
  if(k==='shift'&&endurance()){
    shifts.add(e.code||k)
    return
  }
  if(k==='p'){
    e.preventDefault();if(!e.repeat)action('pause');return
  }
  if(drag)return
  if(k===' '||e.code==='Space'){
    e.preventDefault()
    if(!held&&!e.repeat){
      unlock();held=true;usingKeys=true;tapped=null
      if(!busy){highlight();instructions();sound('select')}
    }
    return
  }
  if(!busy&&!held){
    if(canHint()&&k==='z'&&game.history.length){action('undo');return}
    if(canHint()&&k==='h'){action('hint');return}
  }
  if(/^[1-7]$/.test(k)){
    keyDistance=+k
    instructions('Hold Space and press an arrow to slide '+k+(k==='1'?' tile.':' tiles.'))
    return
  }
  const keys={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0],arrowup:[0,-1],arrowdown:[0,1],arrowleft:[-1,0],arrowright:[1,0]}
  if(!Object.hasOwn(keys,k))return
  e.preventDefault();unlock();usingKeys=true
  const [dx,dy]=keys[k],axis=dx?'x':'y'
  if(held&&k.startsWith('arrow')){
    command({kind:'step',axis,by:(dx||dy)*keyDistance})
    keyDistance=1
  }else if(!held)command({kind:'select',axis,by:dx||dy})
})
function releaseKey(){
  if(!held)return
  held=false;keyDistance=1
  if(game&&!overlay)command({kind:'release'})
}
document.addEventListener('keyup',e=>{
  if(e.key==='Shift'||e.code?.startsWith('Shift'))shifts.delete(e.code||'shift')
  if(e.code==='Space'||e.key===' '){if(held)e.preventDefault();releaseKey()}
})
window.addEventListener('blur',()=>{releaseBoost();releaseKey()})

addEventListener('resize',()=>{
  if(overlay==='lost'){layout();if(!endurance())markUnmatched()}
  else if(game&&!busy&&!game.over)cancelDrag()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&!overlay)pause()})
addEventListener('pagehide',snapshot)

// A shared link always opens the current New York puzzle, including a saved attempt.
if(new URLSearchParams(location.search).has('daily'))openDaily()
else menu()
