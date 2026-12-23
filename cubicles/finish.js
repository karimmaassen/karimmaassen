import {moves,shift,resolve} from './engine.js?v=1.1.1'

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

const keyOf=board=>board.map(row=>row.join('')).join('.')

function distance(board,goal){
  const h=board.length,w=board[0].length
  let best=Math.max(h,w)
  const cols=Array.from({length:w},()=>[0,0,0,0,0])
  for(const row of board){
    const freq=[0,0,0,0,0]
    for(let x=0;x<w;x++){
      const c=row[x]
      if(goal.row[c])best=Math.min(best,w-++freq[c])
      if(goal.col[c])best=Math.min(best,h-++cols[x][c])
    }
  }
  return best
}

// Daily has no move budget. A slide that clears nothing is reversible.
// Search each arrangement once, exploring smaller boards first. Yield between
// batches so a long check can be interrupted without blocking touch input.
export function* dailyCheck(board){
  const memo=new Map()
  if(!board.length)return true
  const goal=targets(board,memo)
  if(!goal)return false
  const queue=[{board,goal}],seen=new Set([keyOf(board)])
  while(queue.length){
    const {board:b,goal}=queue.pop()
    const next=[]
    for(const move of moves(b)){
      const result=resolve(shift(b,move))
      if(!result.board.length)return true
      const key=keyOf(result.board)
      if(seen.has(key))continue
      seen.add(key)
      const target=result.steps.length?targets(result.board,memo):goal
      if(target)next.push({board:result.board,goal:target,rank:result.steps.length?-1:distance(result.board,target)})
    }
    next.sort((a,b)=>b.rank-a.rank)
    queue.push(...next)
    yield
  }
  return false
}
