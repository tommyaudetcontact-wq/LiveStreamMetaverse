const test=require('node:test'),assert=require('node:assert/strict');
const {Guard}=require('../public/assets/hand-safety.js');
function hand(){return [[.5,.8],[.43,.75],[.4,.69],[.38,.63],[.36,.57],[.45,.65],[.45,.57],[.45,.5],[.45,.43],[.5,.63],[.5,.53],[.5,.46],[.5,.4],[.55,.65],[.55,.55],[.55,.49],[.55,.43],[.6,.69],[.6,.6],[.6,.54],[.6,.49]].map(([x,y])=>({x,y}))}
const sample=(g,overrides={})=>g.update({id:'Left',landmarks:hand(),width:1280,height:720,time:0,faces:[],open:false,closed:false,...overrides});
test('Plausible hand geometry passes; collapsed, tiny and non-finite landmarks fail',()=>{const g=new Guard();assert(g.geometry(hand(),1280,720));assert(!g.geometry(Array.from({length:21},()=>({x:.5,y:.5})),1280,720));assert(!g.geometry(hand().map(p=>({x:.5+(p.x-.5)*.02,y:.5+(p.y-.5)*.02})),1280,720));const l=hand();l[4].x=NaN;assert(!g.geometry(l,1280,720))});
test('An apparent hand centered in the face/ear area cannot arm a grab',()=>{const g=new Guard();const faces=[{x:.4,y:.4,w:.2,h:.3}];assert.equal(sample(g,{faces,open:true}).valid,false);assert.equal(sample(g,{faces,time:40,closed:true}).canGrab,false)});
test('Grab requires stable open-to-closed transition and cannot repeat while held closed',()=>{const g=new Guard();for(let i=0;i<10;i++)assert(!sample(g,{time:i*30,closed:true}).canGrab);sample(g,{time:300,open:true});sample(g,{time:330,open:true});assert(!sample(g,{time:360,closed:true}).canGrab);assert(sample(g,{time:390,closed:true}).canGrab);assert(!sample(g,{time:420,closed:true}).canGrab)});
test('Tracking gap or jump revokes an armed gesture',()=>{const g=new Guard();sample(g,{open:true});sample(g,{time:30,open:true});assert(!sample(g,{time:500,closed:true}).canGrab);assert(!sample(g,{time:530,closed:true}).canGrab);sample(g,{time:560,open:true});sample(g,{time:590,open:true});const moved=hand().map(p=>({x:p.x+.3,y:p.y}));sample(g,{time:620,landmarks:moved,closed:true});assert(!sample(g,{time:650,landmarks:moved,closed:true}).canGrab)});
module.exports={hand};

test('Ninja allows an extended index in front of the face without allowing grabs there',()=>{const g=new Guard(),l=hand(),faces=[{x:.4,y:.4,w:.2,h:.3}];assert(g.pointing(l,1280,720));assert.equal(sample(g,{faces,open:true}).valid,false);l[8]={...l[5]};assert(!g.pointing(l,1280,720));assert(!g.pointing(Array.from({length:21},()=>({x:.5,y:.5})),1280,720))});

test('Ninja accepts edge-on hands without weakening the grab geometry guard',()=>{const g=new Guard(),l=hand().map(p=>({...p,x:.5+(p.x-.5)*.02}));assert(!g.geometry(l,1280,720));assert(g.geometry(l,1280,720,true));assert(!g.geometry(Array.from({length:21},()=>({x:.5,y:.5})),1280,720,true));const invalid=hand();invalid[8].x=NaN;assert(!g.geometry(invalid,1280,720,true))});


test('Ninja accepts a visible index even when the inferred wrist is outside the frame',()=>{const g=new Guard(),l=hand();l[0].y=1.12;assert(!g.geometry(l,627,1016,true));assert(g.indexTip(l,627,1016));l[8]={...l[5]};assert(!g.indexTip(l,627,1016));l[8].x=NaN;assert(!g.indexTip(l,627,1016))});
