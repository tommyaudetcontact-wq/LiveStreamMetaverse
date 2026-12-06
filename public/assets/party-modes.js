(function(root){
 const palette=[{color:'#ff728a',symbol:'◆'},{color:'#69ddff',symbol:'●'},{color:'#ffdb69',symbol:'▲'},{color:'#bd98ff',symbol:'✦'},{color:'#b4f975',symbol:'■'}];
 class Board{
  constructor({width=540,radius=22,cols=11,ceiling=260,maxRows=10}={}){Object.assign(this,{width,radius,cols,ceiling,maxRows});this.cells=new Map();this.level=1;this.lost=false}
  key(r,c){return r+':'+c}
  position(r,c){const d=this.radius*2;return{x:(this.width-(this.cols*d+this.radius))/2+this.radius+c*d+(r%2?this.radius:0),y:this.ceiling+this.radius+r*this.radius*Math.sqrt(3)}}
  neighbors(r,c){const side=r%2?1:-1;return [[r,c-1],[r,c+1],[r-1,c],[r-1,c+side],[r+1,c],[r+1,c+side]].filter(([a,b])=>a>=0&&a<=this.maxRows+2&&b>=0&&b<this.cols)}
  generate(level=1,random=Math.random){
   this.cells.clear();this.level=Math.max(1,Math.floor(level));this.lost=false;
   const tier=Math.floor((this.level-1)/3);this.radius=Math.max(14,26-tier*2);this.cols=Math.floor((this.width-this.radius)/(this.radius*2));
   this.maxRows=Math.floor((685-this.ceiling-this.radius)/(this.radius*Math.sqrt(3)));
   const colors=Math.min(5,2+tier),rows=Math.min(this.maxRows-2,2+this.level-1),offset=Math.floor(random()*colors),groups=new Map();
   for(let r=0;r<rows;r++)for(let c=0;c<this.cols;c++){const group=Math.floor(r/2)+':'+Math.floor(c/2);if(!groups.has(group))groups.set(group,(Math.floor(c/2)+Math.floor(r/2)+offset+(random()<Math.min(.6,.1+this.level*.025)?1:0))%colors);this.cells.set(this.key(r,c),{r,c,color:groups.get(group)})}return this;
  }
  colors(){return [...new Set([...this.cells.values()].map(c=>c.color))]}
  chooseColor(random=Math.random){const frontier=[...this.cells.values()].filter(cell=>this.neighbors(cell.r,cell.c).some(([r,c])=>r>cell.r&&!this.cells.has(this.key(r,c))));const options=[...new Set(frontier.map(c=>c.color))];const list=options.length?options:this.colors();return list.length?list[Math.floor(random()*list.length)]:0}
  intercept(from,to){
   let best=null;const dx=to.x-from.x,dy=to.y-from.y,a=dx*dx+dy*dy,rr=(this.radius*2-.4)**2;
   if(to.y<=this.ceiling+this.radius&&dy<0){const t=(this.ceiling+this.radius-from.y)/dy;if(t>=0&&t<=1)best={t,x:from.x+dx*t,y:this.ceiling+this.radius,roof:true}}
   for(const cell of this.cells.values()){const p=this.position(cell.r,cell.c),ox=from.x-p.x,oy=from.y-p.y,b=2*(ox*dx+oy*dy),cc=ox*ox+oy*oy-rr,disc=b*b-4*a*cc;
    if(a<=0||disc<0)continue;let t=cc<=0?0:(-b-Math.sqrt(disc))/(2*a);if(t<0||t>1||best&&t>=best.t)continue;best={t,x:from.x+dx*t,y:from.y+dy*t,cell};
   }return best;
  }
  cluster(r,c,sameColor=true){const first=this.cells.get(this.key(r,c));if(!first)return [];const seen=new Set(),stack=[first],result=[];while(stack.length){const current=stack.pop(),key=this.key(current.r,current.c);if(seen.has(key))continue;seen.add(key);if(sameColor&&current.color!==first.color)continue;result.push(current);for(const [nr,nc]of this.neighbors(current.r,current.c)){const next=this.cells.get(this.key(nr,nc));if(next&&!seen.has(this.key(nr,nc)))stack.push(next)}}return result}
  attach(hit,color,name='',minimum=3){
   let candidates=hit.roof?Array.from({length:this.cols},(_,c)=>[0,c]):this.neighbors(hit.cell.r,hit.cell.c);
   candidates=candidates.filter(([r,c])=>!this.cells.has(this.key(r,c))).sort((a,b)=>{const p=this.position(...a),q=this.position(...b);return Math.hypot(p.x-hit.x,p.y-hit.y)-Math.hypot(q.x-hit.x,q.y-hit.y)});
   if(!candidates.length){this.lost=true;return {removed:[],dropped:[],lost:true,cleared:false}}
   const [r,c]=candidates[0],cell={r,c,color,name};this.cells.set(this.key(r,c),cell);const cluster=this.cluster(r,c),removed=[],dropped=[];
   if(cluster.length>=minimum){for(const item of cluster){this.cells.delete(this.key(item.r,item.c));removed.push(item)}const anchored=new Set();for(const top of this.cells.values())if(top.r===0)for(const item of this.cluster(top.r,top.c,false))anchored.add(this.key(item.r,item.c));for(const [key,item]of this.cells)if(!anchored.has(key)){dropped.push(item);this.cells.delete(key)}}
   this.lost=[...this.cells.values()].some(item=>item.r>=this.maxRows);return {removed,dropped,lost:this.lost,cleared:this.cells.size===0,cell};
  }
 }
 class Pool{
  constructor({width=540,height=715}={}){this.capacity=width*height*.64;this.reset()}
  reset(){this.area=0;this.count=0;this.donors=new Map();this.full=false;this.winners=[];this.order=0}
  get progress(){return Math.min(1,this.area/this.capacity)}
  top(){return [...this.donors.values()].sort((a,b)=>b.count-a.count||a.order-b.order).slice(0,3)}
  add(name,value,radius,isTest=false){if(this.full)return false;this.area+=Math.PI*radius*radius;this.count++;if(!isTest){const key=name.trim().normalize('NFC')||'Anonyme',old=this.donors.get(key);this.donors.set(key,{name:key,count:(old?.count||0)+value,order:++this.order})}if(this.progress>=1){this.full=true;this.winners=this.top()}return true}
 }
 function blockDamage(material,value){const tier=value>=100?'large':value>=10?'medium':'small';return material==='stone'?{small:2,medium:3,large:6}[tier]:tier==='small'?1:2}
 const exported={Board,Pool,palette,blockDamage};if(typeof module!=='undefined'&&module.exports)module.exports=exported;else root.BubblePopper=exported;
})(globalThis);
