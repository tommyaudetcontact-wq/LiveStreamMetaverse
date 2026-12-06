(function(root){
 class Tip{
  constructor(){this.ready=false}
  sample(p,time){if(!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(time))return;Object.assign(this,{x:p.x,y:p.y,time,ready:true})}
  at(now){const age=Math.max(0,now-this.time);if(!this.ready||age>120)return null;return{x:this.x,y:this.y,age}}
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={Tip};else root.FingerTracking={Tip};
})(globalThis);
