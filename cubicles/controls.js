// Feed pointer samples into a sequence of straight runs. Perpendicular intent
// is measured locally, so a long first stroke never makes it harder to turn.
export function beginPath(x,y,size){
  return {x,y,size,axis:null,offset:0,cross:0,dx:0,dy:0}
}
export function trace(path,x,y) {
  const dx=x-path.x,dy=y-path.y
  path.x=x;path.y=y
  if(!dx&&!dy)return null
  const slop=Math.min(8,Math.max(4,path.size*.11))
  if(!path.axis){
    path.dx+=dx;path.dy+=dy
    if(Math.max(Math.abs(path.dx),Math.abs(path.dy))<slop)return null
    path.axis=Math.abs(path.dx)>Math.abs(path.dy)?'x':'y'
    path.offset=path.axis==='x'?path.dx:path.dy
  }else{
    const along=path.axis==='x'?dx:dy
    const cross=path.axis==='x'?dy:dx
    // Let diagonal jitter fade quickly. A clear turn can still start mid-tile.
    if(Math.abs(cross)>Math.abs(along)*1.55){
      if(cross*path.cross<0)path.cross=0
      path.cross+=cross
    }else{
      path.cross*=.15
    }
    const turn=Math.min(24,Math.max(12,path.size*.4))
    if(Math.abs(path.cross)>=turn){
      path.axis=path.axis==='x'?'y':'x'
      path.offset=path.cross
      path.cross=0
    }else path.offset+=along
  }
  return {axis:path.axis,offset:path.offset}
}
export function nearest(offset,size){
  const n=Math.abs(offset)
  if(n<Math.min(13,size*.26))return 0
  return Math.sign(offset)*Math.max(1,Math.round(n/size))
}
