import {shift,findLines,moves} from './engine.js?v=1.1.0'

// A calendar date, independent of the player's locale and daylight saving time.
const calendar=new Intl.DateTimeFormat('en-US',{
  timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'
})
export function dayKey(now=new Date()){
  const parts=Object.fromEntries(calendar.formatToParts(now).map(({type,value})=>[type,value]))
  return parts.year+'-'+parts.month+'-'+parts.day
}
export function dayLabel(key){
  const [,month,day]=key.split('-')
  return 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[Number(month)-1]+' '+day
}

// Keys are New York calendar dates. Step through them in UTC so spring
// and autumn clock changes never skip or double-count a calendar day.
function yesterday(key){
  return new Date(Date.parse(key+'T00:00:00Z')-86400000).toISOString().slice(0,10)
}
export function dailyStreak(results,today){
  let day=results[today]?today:yesterday(today), count=0
  while(results[day]){
    count++
    day=yesterday(day)
  }
  return count
}
export function recordDaily(results,day,moves){
  results[day]=Math.min(results[day]??Infinity,moves)
}

// Local, integer-only PRNG. The only seed is the New York calendar day.
// Random animation, Endurance, input times and player progress have no influence.
function randomFor(seed){
  let state=seed
  return n=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0
    return Math.floor(state*n/4294967296)
  }
}
const transpose=b=>b[0].map((_,x)=>b.map(row=>row[x]))
function stable(b){
  const {rows,cols}=findLines(b)
  return !rows.length&&!cols.length
}
export function dailyPuzzle(key){
  const day=Date.parse(key+'T00:00:00Z')/86400000
  const random=randomFor(Math.imul(day,0x9e3779b1))
  const shuffle=items=>{
    for(let i=items.length-1;i>0;i--){
      const j=random(i+1)
      ;[items[i],items[j]]=[items[j],items[i]]
    }
    return items
  }
  const width=6+(day&1),height=6+random(2)
  for(;;){
    const puzzle=generate(width,height,random,shuffle)
    if(puzzle)return puzzle
  }
}

// A single slide changes at most one tile in each perpendicular line.
// Requiring at least two missing tiles rules out an instant first clear.
function needsSetup(board){
  const mixed=line=>{
    const counts=[0,0,0,0,0]
    for(const c of line)if(++counts[c]>=line.length-1)return false
    return true
  }
  return board.every(mixed)&&transpose(board).every(mixed)
}

function generate(width,height,random,shuffle){
  const colors=shuffle([0,1,2,3,4])
  const base=colors.slice(0,4).map(c=>Array(4).fill(c))
  const vertical=random(2)
  const last={axis:vertical?'x':'y',line:random(4),by:random(2)?1:-1}
  let board=shift(vertical?transpose(base):base,{...last,by:-last.by})
  const solution=[last]
  // Reverse a legal clear. Insert a solid line into a stable board, then
  // displace one tile with a perpendicular slide. Reject any new full lines.
  // Undoing this slide removes precisely the inserted line, so the existing
  // solution is valid on the remaining board. Width alternates on every date.
  const axes=shuffle([...Array(width-4).fill('x'),...Array(height-4).fill('y')])
  for(const axis of axes){
    const src=axis==='x'?transpose(board):board
    const n=src.length,m=src[0].length
    const indices=len=>shuffle(Array.from({length:len},(_,i)=>i))
    const offsets=shuffle([1,-1,2,-2])
    const lines=indices(m)
    const positions=indices(n+1)
    // Avoid retracing a slide when two successive moves share an axis.
    if(solution[0].axis===axis){
      const prev=solution[0].line
      lines.push(...lines.splice(lines.indexOf(prev),1))
    }
    let inserted=false
    outer:for(const c of shuffle(colors.slice()))for(const line of lines)for(const at of positions){
      const rows=src.slice()
      rows.splice(at,0,Array(m).fill(c))
      const target=axis==='x'?transpose(rows):rows
      for(const by of offsets){
        const move={axis,line,by}
        const before=shift(target,{...move,by:-by})
        if(!stable(before))continue
        board=before
        solution.unshift(move)
        inserted=true
        break outer
      }
    }
    if(!inserted)return null
  }
  if(new Set(board.flat()).size!==5)return null
  for(const move of shuffle([...moves(board)])){
    if(move.axis===solution[0].axis&&move.line===solution[0].line)continue
    const start=shift(board,{...move,by:-move.by})
    if(needsSetup(start))return {board:start,solution:[move,...solution]}
  }
  return null
}
