(function(root){
 class Guard{
  constructor(){this.tracks=new Map()}
  reset(){this.tracks.clear()}
  geometry(l,width,height,edgeOn=false){
   if(!Array.isArray(l)||l.length!==21||l.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)||p.x<-.1||p.x>1.1||p.y<-.1||p.y>1.1))return false;
   const d=(a,b)=>Math.hypot((l[a].x-l[b].x)*width,(l[a].y-l[b].y)*height),palm=d(0,9),span=d(5,17);
   if(palm<(edgeOn?8:16)||span<(edgeOn?4:14)||palm>height*.8||span/palm<(edgeOn?.08:.35)||span/palm>2.8)return false;
   const area=Math.abs((l[5].x-l[0].x)*(l[17].y-l[0].y)-(l[5].y-l[0].y)*(l[17].x-l[0].x))*width*height;
   if(!edgeOn&&area/(palm*span)<.1)return false;
   let plausible=0;for(const chain of [[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20]]){const bones=chain.slice(1).map((id,i)=>d(chain[i],id));if(bones.every(n=>n<palm*1.65)&&bones.filter(n=>n>palm*.025).length>=3)plausible++}
   return plausible>=4;
  }
  indexTip(l,width,height){
   if(!Array.isArray(l)||l.length!==21)return false;
   const ids=[5,6,7,8];if(ids.some(i=>!Number.isFinite(l[i]?.x)||!Number.isFinite(l[i]?.y)||(l[i].z!==undefined&&!Number.isFinite(l[i].z))))return false;
   const tip=l[8];if(tip.x<0||tip.x>1||tip.y<0||tip.y>1)return false;
   const d=(a,b)=>Math.hypot((l[a].x-l[b].x)*width,(l[a].y-l[b].y)*height,((l[a].z||0)-(l[b].z||0))*width),base=d(5,6),reach=d(5,8),length=base+d(6,7)+d(7,8);
   return base>3&&reach>10&&reach>base*1.15&&reach>length*.65&&length<Math.max(width,height)*1.5;
  }
  pointing(l,width,height){
   if(!this.geometry(l,width,height))return false;
   const d=(a,b)=>Math.hypot((l[a].x-l[b].x)*width,(l[a].y-l[b].y)*height),length=d(5,6)+d(6,7)+d(7,8);
   // Ninja permits a real extended index in front of the face; grabbing retains its face exclusion.
   return d(5,8)>length*.85&&d(5,8)>d(5,6)*1.7;
  }
  nearFace(l,faces){const c={x:(l[0].x+l[9].x+l[5].x+l[17].x)/4,y:(l[0].y+l[9].y+l[5].y+l[17].y)/4};return faces.some(f=>c.x>f.x-f.w*.4&&c.x<f.x+f.w*1.4&&c.y>f.y-f.h*.2&&c.y<f.y+f.h*1.15)}
  update({id,landmarks,width,height,faces=[],time,open,closed}){
   if(!this.geometry(landmarks,width,height)||this.nearFace(landmarks,faces)){this.tracks.delete(id);return{valid:false,canGrab:false}}
   const center={x:(landmarks[0].x+landmarks[9].x)/2,y:(landmarks[0].y+landmarks[9].y)/2};let track=this.tracks.get(id);
   if(!track||time-track.time>250||Math.hypot(center.x-track.x,center.y-track.y)>.22){track={armed:false,openFrames:0,closedFrames:0,openAt:-Infinity};this.tracks.set(id,track)}
   Object.assign(track,{time,x:center.x,y:center.y});
   if(open){track.openFrames++;track.closedFrames=0;if(track.openFrames>=2){track.armed=true;track.openAt=time}}
   else if(closed){track.closedFrames++;track.openFrames=0}else{track.closedFrames=0}
   if(time-track.openAt>1800)track.armed=false;
   const canGrab=closed&&track.armed&&track.closedFrames>=2;if(canGrab)track.armed=false;
   return{valid:true,canGrab};
  }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={Guard};else root.HandSafety={Guard};
})(globalThis);
