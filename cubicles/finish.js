import {moves,shift,resolve,blockMove,findLines} from './engine.js?v=1.1.1'

// A puzzle cannot lose a lone tile, even as part of a crossing or a chain.
// Check whether the colors can be spent on lines of the shrinking rectangle.
// This is only a necessary condition: the actual slides are checked separately.
function canSpend(h,w,counts,memo){
  if(!w||!h)return true
  if(counts.includes(1))return false
  if(h===1||w===1)return counts.includes(h*w)
  const key=h+'x'+w+':'+counts.slice().sort((a,b)=>a-b).join(',')
  if(memo.has(key))return memo.get(key)
  for(const size of [w,h]){
    for(let i=0;i<counts.length;i++){
      if(counts[i]<size||counts.indexOf(counts[i])!==i)continue
      counts[i]-=size
      const ok=size===w?canSpend(h-1,w,counts,memo):canSpend(h,w-1,counts,memo)
      counts[i]+=size
      if(ok){memo.set(key,true);return true}
    }
    if(h===w)break
  }
  memo.set(key,false)
  return false
}

// Rank progress only toward lines whose removal can leave viable counts.
// Simultaneous lines are still tested regardless of the ordering heuristic.
function targets(board,memo){
  const h=board.length,w=board[0].length
  const counts=[0,0,0,0,0]
  for(const row of board)for(const color of row)counts[color]++
  if(!canSpend(h,w,counts,memo))return null
  const allowed=(size,height,width)=>counts.map((n,i)=>{
    if(n<size)return false
    const left=counts.slice()
    left[i]-=size
    return canSpend(height,width,left,memo)
  })
  return {row:allowed(w,h-1,w),col:allowed(h,h,w-1)}
}

const keyOf=(board,blocks)=>board.map(row=>row.join('')).join('.')+
  (blocks?'/'+blocks.map(({x,y})=>''+x+y).sort().join(''):'')

// A nearly complete row is easier to finish if each column already
// contains the desired color. Otherwise a setup slide is needed first.
function distance(board,goal){
  const h=board.length,w=board[0].length
  const rows=Array.from({length:h},()=>[0,0,0,0,0])
  const cols=Array.from({length:w},()=>[0,0,0,0,0])
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const c=board[y][x]
    rows[y][c]++
    cols[x][c]++
  }
  let best=w+h
  for(let c=0;c<5;c++){
    if(goal.row[c]){
      const missing=cols.filter(col=>!col[c]).length
      for(const row of rows)best=Math.min(best,w-row[c]+missing)
    }
    if(goal.col[c]){
      const missing=rows.filter(row=>!row[c]).length
      for(const col of cols)best=Math.min(best,h-col[c]+missing)
    }
  }
  return best
}

// Split where no block spans a seam. A remaining rectangle linked across
// every row AND column moves as one piece until a line cuts through it.
// If each internal line already mixes colors, that first cut is impossible.
function lockedRectangle(board,blocks){
  if(!blocks||blocks.length<2)return false
  const bounds={}
  for(const axis of ['x','y']){
    const starts=new Set(blocks.map(p=>p[axis]))
    const min=Math.min(...starts),max=Math.max(...starts)
    for(let i=min+1;i<max;i++){
      if(starts.has(i))continue
      return lockedRectangle(board,blocks.filter(p=>p[axis]<i))||
        lockedRectangle(board,blocks.filter(p=>p[axis]>i))
    }
    bounds[axis]=[min,max+2]
  }
  const part=board.slice(...bounds.y).map(row=>row.slice(...bounds.x))
  const {rows,cols}=findLines(part)
  return !rows.length&&!cols.length
}

// Search without a move limit. An empty blocks array means that new 2x2
// pieces can still form. Missing blocks means individual tiles only.
// Yield between batches to keep longer searches interruptible.
export function* canClear(board,blocks){
  const memo=new Map()
  if(!board.length)return true
  const goal=targets(board,memo)
  if(!goal||lockedRectangle(board,blocks))return false
  const buckets=[[{board,blocks,goal}]],seen=new Set([keyOf(board,blocks)])
  for(;;){
    const bucket=buckets.find(group=>group?.length)
    if(!bucket)return false
    const state=bucket.pop()
    const {board:b,goal}=state
    for(const move of moves(b)){
      // Linked lines all generate the same slides. Only visit the first.
      if(state.blocks?.some(p=>p[move.axis==='x'?'y':'x']+1===move.line))continue
      const result=state.blocks?blockMove(state,move):resolve(shift(b,move))
      if(!result)continue
      if(!result.board.length)return true
      const key=keyOf(result.board,result.blocks)
      if(seen.has(key))continue
      seen.add(key)
      const target=result.steps.length?targets(result.board,memo):goal
      if(!target)continue
      if(result.blocks&&(result.steps.length||result.blocks.length>state.blocks.length)&&
        lockedRectangle(result.board,result.blocks))continue
      // Prefer smaller boards close to a useful line. Ranking never
      // excludes a legal path or sets a limit on the player's moves.
      const tiles=result.board.length*result.board[0].length
      const rank=tiles+3*distance(result.board,target)+(result.blocks?.length||0)
      const group=buckets[rank]??=[]
      group.push({board:result.board,blocks:result.blocks,goal:target})
    }
    yield
  }
}
