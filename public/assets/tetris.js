(function(root){
 const shapes={I:[[0,1],[1,1],[2,1],[3,1]],O:[[1,0],[2,0],[1,1],[2,1]],T:[[1,0],[0,1],[1,1],[2,1]],S:[[1,0],[2,0],[0,1],[1,1]],Z:[[0,0],[1,0],[1,1],[2,1]],J:[[0,0],[0,1],[1,1],[2,1]],L:[[2,0],[0,1],[1,1],[2,1]]};
 const colors={I:'#5cd6ea',O:'#f8d569',T:'#bf9de7',S:'#7dcc98',Z:'#ee8792',J:'#7fa9e2',L:'#efb16c'};
 class Board{
  constructor(){this.reset()}
  reset(){this.grid=Array.from({length:20},()=>Array(10).fill(null));this.active=null;this.lines=0;this.score=0;this.over=false;this.bag=[];this.sizeBags={}}
  get level(){return 1+Math.floor(this.lines/5)}
  get delay(){return Math.max(150,900*Math.pow(.83,this.level-1))}
  next(random=Math.random){if(!this.bag.length){this.bag=['I','O','T','S','Z','J','L'];for(let i=this.bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[this.bag[i],this.bag[j]]=[this.bag[j],this.bag[i]]}}return this.bag.pop()}
  cells(piece=this.active){return piece?piece.cells.map(([x,y])=>({x:x+piece.x,y:y+piece.y})):[]}
  fits(piece){return this.cells(piece).every(({x,y})=>x>=0&&x<10&&y<20&&(y<0||!this.grid[y][x]))}
  spawn(type,data){if(this.active||this.over)return false;const piece={type,data,cells:shapes[type].map(p=>[...p]),x:Math.floor((10-(Math.max(...shapes[type].map(p=>p[0]))+1))/2),y:0};if(!this.fits(piece)){this.over=true;return false}this.active=piece;return true}
  move(dx,dy=0){if(!this.active||this.over)return false;const next={...this.active,x:this.active.x+dx,y:this.active.y+dy};if(!this.fits(next))return false;Object.assign(this.active,{x:next.x,y:next.y});return true}
  rotate(){if(!this.active||this.over)return false;if(this.active.type==='O')return true;const size=Math.max(...this.active.cells.flat())+1,rotated=this.active.cells.map(([x,y])=>[size-1-y,x]),minX=Math.min(...rotated.map(p=>p[0])),minY=Math.min(...rotated.map(p=>p[1])),cells=rotated.map(([x,y])=>[x-minX,y-minY]);for(const dx of [0,-1,1,-2,2,-3,3,-4,4,-5,5]){const next={...this.active,x:this.active.x+dx,cells};if(this.fits(next)){Object.assign(this.active,{x:next.x,cells});return true}}return false}
  ghost(){if(!this.active)return null;const piece={...this.active};while(this.fits({...piece,y:piece.y+1}))piece.y++;return piece}
  lock(){if(!this.active)return null;const piece=this.active;this.active=null;let topped=false;for(const {x,y}of this.cells(piece)){if(y<0){topped=true;continue}this.grid[y][x]={type:piece.type,name:piece.data.name}}
   const remaining=this.grid.filter(row=>row.some(c=>!c)),cleared=20-remaining.length;while(remaining.length<20)remaining.unshift(Array(10).fill(null));this.grid=remaining;this.score+=([0,100,300,500,800][Math.min(cleared,4)]+Math.max(0,cleared-4)*400)*this.level;this.lines+=cleared;this.over=topped;return{piece,cleared,over:this.over};
  }
 }
 const api={Board,shapes,colors};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GiftTetris=api;
})(globalThis);
