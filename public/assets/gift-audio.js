(function(root){
 class Chime{
  constructor(makeContext){this.makeContext=makeContext;this.context=null;this.master=null;this.enabled=true;this.volume=.3;this.nextAt=0}
  unlock(){try{if(!this.context){this.context=this.makeContext();this.master=this.context.createGain();this.master.connect(this.context.destination)}return this.context.resume().then(()=>this.context.state==='running').catch(()=>false)}catch{return Promise.resolve(false)}}
  play(){const c=this.context;if(!this.enabled||!c||c.state!=='running'||!this.master||this.volume<=0)return false;const start=Math.max(c.currentTime,this.nextAt);if(start-c.currentTime>.8)return false;this.nextAt=start+.11;this.master.gain.setValueAtTime(this.volume*.2,c.currentTime);
   for(const [i,hz]of [783.99,1046.5].entries()){const t=start+i*.095,osc=c.createOscillator(),gain=c.createGain();osc.type='sine';osc.frequency.setValueAtTime(hz,t);gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.7,t+.008);gain.gain.exponentialRampToValueAtTime(.001,t+.24);osc.connect(gain);gain.connect(this.master);osc.onended=()=>{osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+.26)}return true;
  }
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={Chime};else root.GiftAudio={Chime};
})(globalThis);
