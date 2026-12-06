(function(root){
 const waves=tier=>tier==='large'?{waves:2,count:6}:tier==='medium'?{waves:2,count:2}:{waves:1,count:1};
 const speedAt=(seconds,donations=0)=>Math.min(3,1+.6*Math.pow(Math.max(0,seconds)/1800,3)+Math.min(.12,Math.log1p(donations)/100));
 function distance(p,a,b){const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy,t=den?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/den)):0;return Math.hypot(p.x-a.x-t*dx,p.y-a.y-t*dy)}
 class Game{
  constructor(random=Math.random){this.random=random;this.reset()}
  reset(){this.items=[];this.queue=[];this.launches=[];this.effects=[];this.hands=new Map();this.lives=3;this.score=0;this.elapsed=0;this.clock=0;this.nextWave=0;this.started=false;this.donations=0;this.over=false;this.serial=0}
  enqueue(name,profile,tag){const plan=waves(profile.tier);this.queue.push({name,tier:profile.tier,count:plan.count,remaining:profile.ninjaWavesRemaining??plan.waves,left:profile.ninjaItemsRemaining??plan.count,tag});this.donations++}
  get speed(){return speedAt(this.elapsed,this.donations)}
  update(dt){if(this.over)return;dt=Math.min(.05,Math.max(0,dt));this.clock+=dt;if(this.started)this.elapsed+=dt;
   if(this.queue.length&&this.clock>=this.nextWave&&this.items.length<(this.elapsed<1500?3:4)){const q=this.queue[0];this.started=true;const speed=this.speed;
    const batch=Math.min(q.left,this.random()<.12&&this.items.length<=1?2:1);
    for(let i=0;i<batch;i++){
     const lane=(Math.floor(this.random()*3)+i)%3,x=lane===0?50+this.random()*230:lane===1?680+this.random()*230:330+this.random()*300;
     const aim=lane===0?500+this.random()*220:lane===1?240+this.random()*220:250+this.random()*460,vy=-(470+this.random()*45)*speed,apex=-vy/(300*speed*speed);
     this.items.push({id:++this.serial,name:q.name,tier:q.tier,x,y:574,vx:(aim-x)/apex,vy,r:25,angle:this.random()*6,spin:(this.random()-.5)*3,age:0});
    }
    q.left-=batch;const waveDone=q.left===0;if(waveDone){q.remaining--;q.left=q.remaining>0?q.count:0}this.launches.push({tag:q.tag,remaining:q.remaining,itemsRemaining:q.left,count:batch});if(q.remaining===0)this.queue.shift();this.nextWave=this.clock+(q.remaining===0?2.1:waveDone?1.6:1.05)/Math.sqrt(speed);
   }
   for(const item of this.items){item.age+=dt;item.x+=item.vx*dt;item.y+=item.vy*dt;item.vy+=300*this.speed*this.speed*dt;item.angle+=item.spin*dt;if(item.x<item.r){item.x=item.r;item.vx=Math.abs(item.vx)*.85}else if(item.x>960-item.r){item.x=960-item.r;item.vx=-Math.abs(item.vx)*.85}}
   for(const item of this.items.filter(i=>i.age>.2&&i.y-i.r>550&&i.vy>0)){this.items=this.items.filter(i=>i!==item);this.lives=Math.max(0,this.lives-1);if(!this.lives){this.over=true;break}}
   for(const p of this.effects){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=380*dt;p.life-=dt}this.effects=this.effects.filter(p=>p.life>0);
  }
  slice(id,p,time){if(this.over)return 0;const prev=this.hands.get(id);this.hands.set(id,{...p,time});if(!prev||time-prev.time>220)return 0;const travel=Math.hypot(p.x-prev.x,p.y-prev.y);if(travel<3){this.hands.set(id,prev);return 0}if(travel>1200)return 0;let cut=0;
   for(const item of [...this.items])if(distance(item,prev,p)<item.r+8){this.items=this.items.filter(i=>i!==item);this.score+=10;cut++;for(const side of [-1,1])this.effects.push({...item,vx:side*(100+this.random()*80),vy:-100,life:.7,side})}return cut;
  }
 }
 const api={Game,waves,speedAt,distance};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GiftNinja=api;
})(globalThis);
