// A move is { axis: 'x' | 'y', line: zero-based index, by: signed distance }.
// All operations return new rectangular matrices. The outside edge wraps.
export const wrap = (i, n) => ((i % n) + n) % n
export function shift(board, {axis, line, by}) {
  const h = board.length, w = board[0].length
  return board.map((row,y) => row.map((color,x) =>
    axis==='x' && y===line ? row[wrap(x-by,w)] :
    axis==='y' && x===line ? board[wrap(y-by,h)][x] : color
  ))
}
export function findLines(board) {
  const rows=[], cols=[]
  if (board.length) {
    if(board[0].length>1) board.forEach((row,i) => {if (row.every(v=>v===row[0])) rows.push(i)})
    if(board.length>1) board[0].forEach((v,j) => {if(board.every(r=>r[j]===v)) cols.push(j)})
  }
  return {rows,cols}
}
export function resolve(board) {
  const steps=[]
  while(board.length) {
    const {rows,cols}=findLines(board)
    const n=board.length, m=board[0].length
    if (!rows.length && !cols.length) break
    const next=rows.length===n||cols.length===m?[]:board.filter((r,i)=>!rows.includes(i))
      .map(row=>row.filter((v,j)=>!cols.includes(j)))
    const count=m*n-(n-rows.length)*(m-cols.length)
    steps.push({board,rows,cols,next,count})
    board=next
  }
  return {board,steps}
}
export function* moves(board) {
  for(const axis of ['x','y']) {
    const w=board[0].length,h=board.length
    const n=axis==='x'?w:h
    for(let line=0;line<(axis==='x'?h:w);line++){
      for(let d=1;d<n;d++) yield {axis,line,by:d>n/2?d-n:d}
    }
  }
}
export function bestMove(board) {
  let best=null, max=0
  for(const m of moves(board)){
    const {board:b,steps}=resolve(shift(board,m))
    if(!b.length) return m
    const count=steps.reduce((s,t)=>s+t.count,0)
    if(count>max){best=m;max=count}
  }
  return best
}
export const LIMIT=8
export const difficulties=[
  {name:'Beginner', size:2, colors:3, speed:.62, gap:4,   minFlight:3.3},
  {name:'Normal',   size:3, colors:4, speed:.71, gap:3,   minFlight:2.9},
  {name:'Hard',     size:4, colors:5, speed:.81, gap:2.5, minFlight:2.5},
  {name:'Expert',   size:5, colors:5, speed:.93, gap:2,   minFlight:2.1},
]
export const colorsFor=(d,l)=>Math.min(5,difficulties[d].colors+Math.floor((l-1)/2))
const random=n=>Math.floor(Math.random()*n)
export function makeBoard(d,l) {
  const n=difficulties[d].size, colors=colorsFor(d,l)
  if(n===2){
    // One diagonal pair guarantees a first match and leaves two colors in play.
    const a=random(colors), b=(a+1)%colors, c=(a+2)%colors
    return random(2)?[[a,b],[c,a]]:[[b,a],[a,c]]
  }
  for(;;) {
    const b=Array.from({length:n},()=>Array.from({length:n},()=>random(colors)))
    const r=random(n), c=random(n), k=random(colors)
    b[r].fill(k)
    b[(r+1)%n][c]=(k+1)%colors
    const mixed=shift(b,{axis:'y',line:c,by:-1})
    if(!resolve(mixed).steps.length && !squares(mixed).length) return mixed
  }
}

// Preview colors belong to the wave. Movement, resizing and saves never reroll them.
// The right strip is indexed from the bottom. The board itself is top-to-bottom.
const pick=items=>items[random(items.length)]
const palette=(d,l)=>Array.from({length:colorsFor(d,l)},(_,i)=>i)

// A four-tile rectangle is either a strip or a 2x2. The following rim
// patterns use the actual colors in the pile. Each 2x2 pattern lands
// without a free clear or a locked square and has a one-slide solution.
// Order: top left to right, right bottom to top, then the corner.
function squareRim([[a,b],[c,d]],colors){
  if(a===d&&b===c){
    const e=pick(colors.filter(i=>i!==a&&i!==b))
    return pick([[a,a,b,e,e],[a,e,b,b,e],[e,b,a,a,e],[b,b,e,a,e]])
  }
  if(a===d)return pick([[a,a,c,a,b],[b,a,c,a,a],[c,a,a,a,b],[c,a,b,a,a]])
  if(b===c)return pick([[a,b,b,b,d],[b,b,d,b,a]])
  return pick([[a,b,c,d,d],[a,b,d,c,c],[a,c,d,b,c],[b,d,c,a,b],[c,a,d,b,a],[c,d,a,b,a]])
}
function assist(board,wave,colors){
  const w=board[0].length,h=board.length
  if(w*h===1){
    const a=board[0][0],b=pick(colors.filter(i=>i!==a))
    wave.top[0]=wave.right[0]=b
    wave.corner=a
  }else if(w===2&&h===2){
    const [a,b,c,d,corner]=squareRim(board,colors)
    wave.top.splice(0,2,a,b)
    wave.right.splice(0,2,c,d)
    wave.corner=corner
  }else{
    // Match a cyclic rotation of the existing strip, plus a matching end
    // pair. One slide before contact lines up the whole rectangle.
    const strip=board.flat()
    const rotated=random(2)?[strip.at(-1),...strip.slice(0,-1)]:[...strip.slice(1),strip[0]]
    if(h===1){
      wave.top.splice(0,w,...rotated)
      wave.right[0]=wave.corner
    }else{
      wave.right.splice(0,h,...rotated.reverse())
      wave.top[0]=wave.corner
    }
  }
}
export function newWave(d,l,board=null,guard=null){
  const colors=palette(d,l).filter(c=>c!==guard)
  const strip=()=>Array.from({length:LIMIT},()=>pick(colors))
  const wave={top:strip(),right:strip(),corner:pick(colors)}
  if(guard===null&&board?.length&&board.length*board[0].length<=4)assist(board,wave,colors)
  return wave
}
// A launched wave owns its lanes and its flight distance. Old saves only
// contain colors, so pin those to the lanes visible when the run resumes.
export function lockWave(board,wave){
  const w=wave.width??board[0].length,h=wave.height??board.length
  return Object.freeze({
    width:w,height:h,
    top:Object.freeze(h<LIMIT?wave.top.slice(0,w):[]),
    right:Object.freeze(w<LIMIT?wave.right.slice(0,h):[]),
    corner:w<LIMIT&&h<LIMIT?wave.corner:null
  })
}
export function spawn(g){
  if(g.wave||g.wait>0||isFull(g.board))return false
  const wave=newWave(g.index,g.level,g.board,g.guard??null)
  // Reuse surplus tiles only on ordinary waves. Never override an assisted
  // finish or the protected first wave after an all-clear.
  if(g.reserve&&g.guard==null&&g.board.length*g.board[0].length>4){
    for(const side of ['top','right']){
      const length=side==='top'?g.board[0].length:g.board.length
      if((side==='top'?g.board.length:g.board[0].length)===LIMIT)continue
      for(let i=0;i<length;i++){
        const lane=g.reserve[side][i]
        if(lane?.length)wave[side][i]=lane.shift()
      }
    }
  }
  g.wave=lockWave(g.board,wave)
  g.guard=null
  return true
}
export function refill(g){
  g.score+=CLEAR_BONUS
  g.blocks=[]
  const colors=palette(g.index,g.level)
  const incoming=g.wave?[...g.wave.top.slice(0,2),...g.wave.right.slice(0,2),g.wave.corner]:[]
  const unused=colors.filter(c=>!incoming.includes(c))
  // Reserve one singleton in the new pile. No alignment can remove it with
  // the first wave. If a wave is already visible, keep its colors intact.
  let singleton=pick(unused.length?unused:colors)
  if(incoming.length&&!unused.length){
    const spare=pipsPerColor.findIndex((_,c)=>!incoming.includes(c))
    // Five different incoming colors already guarantee a surviving singleton.
    if(spare>=0)singleton=spare
  }
  const a=pick(colors.filter(c=>c!==singleton))
  const c=pick(colors.filter(k=>k!==singleton&&k!==a))
  g.board=random(2)?[[a,singleton],[c,a]]:[[singleton,a],[a,c]]
  g.guard=g.wave?null:singleton
}
export function approach(board,wave){
  if(!wave)return []
  const w=wave.width??board[0].length,h=wave.height??board.length
  const cells=[]
  if(h<LIMIT) for(let x=0;x<w;x++)cells.push({x,y:h,c:wave.top[x],dx:0,dy:1})
  if(w<LIMIT) for(let y=0;y<h;y++)cells.push({x:w,y,c:wave.right[y],dx:1,dy:0})
  if(h<LIMIT&&w<LIMIT)cells.push({x:w,y:h,c:wave.corner,dx:1,dy:1})
  return cells
}
// Adapt to a smaller rectangle at contact only. A tile never switches
// lanes. If its lane is no longer present, keep it for a later arrival.
export function landing(board,{x,y,dx,dy}){
  const w=board[0].length,h=board.length
  if((!dx&&x>=w)||(!dy&&y>=h))return null
  return {x:dx?w:x,y:dy?h:y}
}
export function dock(board,wave,reserve=null){
  if(isFull(board))return null
  const w=board[0].length,h=board.length
  const top=(wave.height??h)<LIMIT,right=(wave.width??w)<LIMIT
  const b=board.map(row=>row.slice())
  if(top)b.unshift(Array(w+Number(right)))
  for(const tile of approach(board,wave)){
    const target=landing(board,tile)
    if(target)b[b.length-1-target.y][target.x]=tile.c
    else if(reserve){
      const lanes=tile.dy?reserve.top:reserve.right
      const lane=tile.dy?tile.x:tile.y
      ;(lanes[lane]??=[]).push(tile.c)
    }
  }
  return b
}
export const OPENING_DELAY=5
export const LEVEL_SECONDS=30
export const FAST_FORWARD=12
export const CLEAR_BONUS=500
// Color order matches the faces in art.js (blue, pink, gold, lime, coal).
export const pipsPerColor=[2,3,1,2,3]
export function lineScore({board,rows,cols},chain=1,level=1){
  let dots=0
  board.forEach((row,y)=>row.forEach((color,x)=>{
    // A tile at a crossing is only removed once.
    if(rows.includes(y)||cols.includes(x))dots+=pipsPerColor[color]
  }))
  return 10*dots*chain*level
}
export const isFull=b=>b.length===LIMIT&&b[0].length===LIMIT
export const distanceFor=b=>LIMIT-Math.min(b.length,b[0].length)
export function pace(d,level){
  const spec=difficulties[d], exponent=Math.max(0,level-1)
  const scale=.95**exponent
  const gap=Math.max(.525,spec.gap*scale)
  return {speed:Math.min(2.5,spec.speed*1.10**exponent),gap,grace:2*gap,
    minFlight:Math.max(1.05,spec.minFlight*scale)}
}
// Keep travel time separate from the pause between waves and the full-board deadline.
function flight(g){
  const {speed,minFlight}=pace(g.index,g.level)
  const distance=g.wave?.width!=null
    ? LIMIT-Math.min(g.wave.width,g.wave.height)
    : distanceFor(g.board)
  return {distance,speed:Math.min(speed,distance/minFlight)}
}
export function clockState(g){
  const {speed,distance}=flight(g)
  const remaining=Math.max(0,distance-g.travel)
  const seconds=Math.max(0,g.wait)+(distance?remaining/speed:0)
  const toLevel=LEVEL_SECONDS-(g.levelElapsed||0)
  return {speed,full:isFull(g.board),seconds,progress:distance?Math.min(1,g.travel/distance):0,
    toLevel,fraction:toLevel/LEVEL_SECONDS,due:seconds<=0}
}
export function tick(g,seconds,fast=false,resolving=false){
  // The level clock runs on unpaused real time. Shift affects only the supply.
  const elapsed=(g.levelElapsed||0)+seconds
  g.level+=Math.floor(elapsed/LEVEL_SECONDS)
  g.levelElapsed=elapsed%LEVEL_SECONDS
  // The opening delay also runs during early line clears. Launch once settled.
  if(!resolving||(g.waves===0&&!g.wave&&g.wait>0)){
    const scaled=seconds*(fast&&!isFull(g.board)?FAST_FORWARD:1)
    const pause=Math.min(g.wait,scaled)
    g.wait-=pause
    if(!resolving)g.travel+=(scaled-pause)*flight(g).speed
  }
  return clockState(g)
}
// Level 6 introduces one big cubicle. Only form more once level 8 starts.
// Earlier saves can already contain blocks. Keep these until a line clears them.
export const BIG_LEVEL=6
export function enduranceBlocks(board,level,existing=[]){
  const limit=level<BIG_LEVEL?0:level<BIG_LEVEL+2?1:Infinity
  return existing.length>=limit?existing:squares(board,existing,limit)
}
// Existing squares have priority, even inside a larger region of the same color.
export function squares(board,existing=[],limit=Infinity) {
  const used=new Set(), result=[]
  const add=(x,y)=>{
    const c=board[y]?.[x]
    const positions=[[y,x],[y,x+1],[y+1,x],[y+1,x+1]]
    if(c!==undefined&&positions.every(([r,k])=>board[r]?.[k]===c&&!used.has(r*LIMIT+k))){
      positions.forEach(([r,k])=>used.add(r*LIMIT+k))
      result.push({x,y,c})
    }
  }
  for(const {x,y} of existing)add(x,y)
  for(let y=0;y<board.length-1;y++)for(let x=0;x<board[0].length-1;x++){
    if(result.length>=limit)return result
    add(x,y)
  }
  return result
}
export const atSquare=(blocks,p)=>blocks.find(b=>p.x>=b.x&&p.x<b.x+2&&p.y>=b.y&&p.y<b.y+2)
export function cursorStep(board,blocks,point,axis,by){
  const n=axis==='x'?board[0].length:board.length
  const block=atSquare(blocks,point)
  const start=block?block[axis]+(by>0?1:0):point[axis]
  return {...point,[axis]:wrap(start+by,n)}
}
// A band expands transitively if the second row touches another big tile.
// A wrap may pass through the seam, but may never stop halfway through a square.
export function bandFor(board,blocks,point,axis){
  const perpendicular=axis==='x'?'y':'x'
  const span=axis==='x'?board[0].length:board.length
  const lines=new Set([point[perpendicular]])
  let old
  do{
    old=lines.size
    for(const block of blocks){
      const start=block[perpendicular]
      if(lines.has(start)||lines.has(start+1)){lines.add(start);lines.add(start+1)}
    }
  }while(old!==lines.size)
  const contains=p=>lines.has(p[perpendicular])
  const carried=blocks.filter(contains)
  const allowed=by=>carried.every(p=>wrap(p[axis]+by,span)!==span-1)
  return {axis,perpendicular,span,lines,contains,allowed}
}
export function snap(band,requested) {
  if(!requested||band.span<2)return 0
  const dir=Math.sign(requested)
  // Prefer a forward wrap to cutting a 2x2 piece in half.
  for(let k=0;k<band.span;k++){
    const d=requested+k*dir
    if(band.allowed(d))return d
  }
  return 0
}
export function slideBand(board,blocks,point,band,by){
  if(!band.allowed(by))throw new Error('Cannot split a large cubicle')
  const {axis,lines,span,contains}=band
  const move=p=>contains(p)?{...p,[axis]:wrap(p[axis]+by,span)}:p
  for(const line of lines)board=shift(board,{axis,line,by})
  return {board,blocks:blocks.map(move),point:move(point)}
}
export function afterClear(blocks,point,{rows,cols,next}){
  if(!next.length)return {blocks:[],point:null}
  const move=p=>({...p,x:Math.min(next[0].length-1,p.x-cols.filter(k=>k<p.x).length),
    y:Math.min(next.length-1,p.y-rows.filter(k=>k<p.y).length)})
  const intact=blocks.filter(b=>!rows.some(r=>r===b.y||r===b.y+1)&&!cols.some(c=>c===b.x||c===b.x+1))
  return {blocks:intact.map(move),point:point?move(point):null}
}

// Simulate hints with the same linked rows, wrap restrictions and clears as play.
export function blockMove({board,blocks},{axis,line,by}){
  const point=axis==='x'?{x:0,y:line}:{x:line,y:0}
  const band=bandFor(board,blocks,point,axis)
  if(!band.allowed(by))return null
  const shifted=slideBand(board,blocks,point,band,by)
  const result=resolve(shifted.board)
  blocks=shifted.blocks
  for(const step of result.steps)blocks=afterClear(blocks,null,step).blocks
  return {...result,blocks:squares(result.board,blocks)}
}
