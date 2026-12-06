(function(root){
 const coordinate=text=>{const m=/^\s*([abc])\s*([123])\s*$/i.exec(String(text));return m?(m[1].toUpperCase().charCodeAt(0)-65)*3+Number(m[2])-1:null};
 const lines=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
 class Board{
  constructor(){this.reset()}
  reset(){this.cells=Array(9).fill(null);this.turn='O';this.result=null;this.line=[]}
  place(index,side,name=''){if(!Number.isInteger(index)||index<0||index>8||this.result||side!==this.turn||this.cells[index])return false;this.cells[index]={side,name};const line=lines.find(ids=>ids.every(i=>this.cells[i]?.side===side));if(line){this.result=side;this.line=line}else if(this.cells.every(Boolean))this.result='draw';else this.turn=side==='O'?'X':'O';return true}
 }
 const matches=(gift,comment)=>{if(gift.platform!==comment.platform)return false;const clean=v=>String(v||'').trim().normalize('NFC').toLowerCase().replace(/^@/,'');return gift.handle?!!comment.handle&&clean(gift.handle)===clean(comment.handle):!!gift.name&&clean(gift.name)===clean(comment.name)};
 const conflicts=(queue,cells)=>{const reserved=new Map();return queue.flatMap(ticket=>{const cell=ticket.cell;if(!Number.isInteger(cell)||cell<0||cell>8)return [];const previous=reserved.get(cell);if(!previous)reserved.set(cell,ticket);if(cells[cell])return [{...ticket,reason:'occupied'}];return previous?[{...ticket,reason:'duplicate',other:previous.name}]:[]})};
 const api={Board,coordinate,matches,conflicts};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GiftTicTacToe=api;
})(globalThis);
