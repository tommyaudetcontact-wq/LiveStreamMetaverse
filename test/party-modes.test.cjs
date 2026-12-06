const test=require('node:test'),assert=require('node:assert/strict');
const {Board,Pool}=require('../public/assets/party-modes.js');
const put=(b,r,c,color)=>b.cells.set(b.key(r,c),{r,c,color});
test('Hex grid fits the board, neighbors are reciprocal and bubbles do not overlap',()=>{
 const b=new Board().generate(1,()=>.5),cells=[...b.cells.values()];assert.equal(cells.length,18);
 for(const c of cells){const p=b.position(c.r,c.c);assert(p.x-b.radius>=0&&p.x+b.radius<=b.width);for(const [r,col]of b.neighbors(c.r,c.c))assert(b.neighbors(r,col).some(([a,d])=>a===c.r&&d===c.c));}
 for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){const p=b.position(cells[i].r,cells[i].c),q=b.position(cells[j].r,cells[j].c);assert(Math.hypot(p.x-q.x,p.y-q.y)>=b.radius*2-.01)}
});
test('A third matching bubble pops its cluster and drops unsupported bubbles',()=>{
 const b=new Board();put(b,0,3,0);put(b,0,4,0);put(b,2,3,1);put(b,0,8,2);put(b,1,8,2);
 const target=b.position(1,3),result=b.attach({cell:b.cells.get('0:3'),...target},0,'Alex');
 assert.equal(result.removed.length,3);assert.equal(result.dropped.length,1);assert.equal(b.cells.size,2);assert(b.cells.has('0:8'));assert.equal(result.cleared,false);
});
test('A nonmatching shot stays in the board; the last cluster clears the level',()=>{
 const b=new Board();put(b,0,3,0);put(b,0,4,0);const result=b.attach({cell:b.cells.get('0:3'),...b.position(1,3)},1);assert.equal(result.removed.length,0);assert.equal(b.cells.size,3);
 const clean=new Board();put(clean,0,3,0);put(clean,0,4,0);const win=clean.attach({cell:clean.cells.get('0:3'),...clean.position(1,3)},0);assert.equal(win.cleared,true);assert.equal(clean.cells.size,0);
});
test('Swept collisions stop a fast shot at the first bubble; colors stay available',()=>{
 const b=new Board();put(b,0,3,0);put(b,2,3,1);const p=b.position(2,3),hit=b.intercept({x:p.x,y:760},{x:p.x,y:200});assert.equal(hit.cell.r,2);
 for(let n=0;n<20;n++)assert(b.colors().includes(b.chooseColor()));
});
test('Pool fills once, freezes the top 3 by contribution points and restarts cleanly',()=>{
 const p=new Pool({width:200,height:200});p.add('Alex',10,20);p.add('Sam',50,20);p.add('Alex',100,20);p.add('Jo',20,20);p.add('TEST',100000,20,true);
 assert.deepEqual(p.top().map(r=>r.name),['Alex','Sam','Jo']);while(!p.full)p.add('Jo',1,25);const snapshot=JSON.stringify(p.winners),area=p.area;assert.equal(p.progress,1);assert.equal(p.add('Late',100000,40),false);assert.equal(p.area,area);assert.equal(JSON.stringify(p.winners),snapshot);p.reset();assert.equal(p.full,false);assert.equal(p.count,0);assert.equal(p.top().length,0);
});

 test('Wood and stone break at the requested donation hit counts, including mixed hits',()=>{
 const {blockDamage}=require('../public/assets/party-modes.js');
 for(const [material,hp,counts] of [['wood',2,[2,1,1]],['stone',6,[3,2,1]]]){
  for(const [i,value] of [1,10,100].entries()){
   let health=hp;for(let hit=1;hit<=counts[i];hit++){health-=blockDamage(material,value);assert.equal(health<=0,hit===counts[i]);}
  }
 }
 assert.equal(blockDamage('stone',9),2);assert.equal(blockDamage('stone',99),3);
 assert.equal(6-blockDamage('stone',1)-blockDamage('stone',10),1);
 });

test('Bubble levels grow, shrink targets gradually and stay within the playable area',()=>{
 let previousCount=0,previousRadius=Infinity;
 for(let level=1;level<=40;level++){
  const b=new Board().generate(level,()=>.5);assert(b.cells.size>=previousCount);assert(b.radius<=previousRadius);assert(b.radius>=14);assert(b.cells.size<=300);
  for(const cell of b.cells.values()){const p=b.position(cell.r,cell.c);assert(p.x-b.radius>=0);assert(p.x+b.radius<=b.width);assert(p.y+b.radius<685);assert(cell.r<b.maxRows-1)}
  previousCount=b.cells.size;previousRadius=b.radius;
 }
 assert(new Board().generate(7).radius<new Board().generate(1).radius);
 assert(new Board().generate(10).colors().length>new Board().generate(1).colors().length);
});
