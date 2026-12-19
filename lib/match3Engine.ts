// VORQYNE GEMSTORM match-3 motor.
// Alap: ingyenes, nyílt forráskódú match-3 motor-elv (MIT), pl.
// gem3match-dev/match3-canvas-engine és hugeen/Match3 (jMatch3):
// garantáltan megoldható kezdőtábla, sor/oszlop találatfelismerés,
// gravitációs összeomlás és utántöltés. A kód VORQYNE-ra írt, tiszta
// TypeScript implementáció, külső futásidejű függőség nélkül.
export const MATCH_SIZE = 8;
export const GEM_TYPES = 6;
export type Board = number[];
const rand = (n:number)=>Math.floor(Math.random()*n);
export const baseGem=(v:number)=>v>=10?v-10:v;
export function findMatchGroups(board:Board,size=MATCH_SIZE):number[][]{
  const groups:number[][]=[];
  for(let r=0;r<size;r++){let c=0;while(c<size){const v=baseGem(board[r*size+c]);let e=c+1;while(e<size&&baseGem(board[r*size+e])===v)e++;if(v>=0&&e-c>=3)groups.push(Array.from({length:e-c},(_,k)=>r*size+c+k));c=e;}}
  for(let c=0;c<size;c++){let r=0;while(r<size){const v=baseGem(board[r*size+c]);let e=r+1;while(e<size&&baseGem(board[e*size+c])===v)e++;if(v>=0&&e-r>=3)groups.push(Array.from({length:e-r},(_,k)=>(r+k)*size+c));r=e;}}
  return groups;
}
export const findMatches=(board:Board,size=MATCH_SIZE)=>new Set(findMatchGroups(board,size).flat());
export function possibleMoves(board:Board,size=MATCH_SIZE):[number,number][]{
  const out:[number,number][]=[];
  for(let i=0;i<board.length;i++){const r=Math.floor(i/size),c=i%size;
    for(const j of [c+1<size?i+1:-1,r+1<size?i+size:-1]){if(j<0)continue;const b=[...board];[b[i],b[j]]=[b[j],b[i]];if(findMatches(b,size).size)out.push([i,j]);}}
  return out;
}
export function createBoard(size=MATCH_SIZE):Board{
  for(let attempt=0;attempt<100;attempt++){
    const b:Board=[];
    for(let i=0;i<size*size;i++){let g=rand(GEM_TYPES);
      while((i%size>=2&&b[i-1]===g&&b[i-2]===g)||(i>=size*2&&b[i-size]===g&&b[i-size*2]===g))g=rand(GEM_TYPES);
      b.push(g);}
    if(possibleMoves(b,size).length)return b;
  }
  return Array.from({length:size*size},(_,i)=>i%GEM_TYPES);
}
export function collapse(board:Board,matched:Set<number>,size=MATCH_SIZE):Board{
  const next=[...board];matched.forEach(i=>{next[i]=-1;});
  for(let c=0;c<size;c++){const kept:number[]=[];
    for(let r=size-1;r>=0;r--){const v=next[r*size+c];if(v>=0)kept.push(v);}
    for(let r=size-1,k=0;r>=0;r--,k++)next[r*size+c]=k<kept.length?kept[k]:-1;}
  // Utántöltés találat nélkül: távoli, összefüggés nélküli kövek nem eshetnek be pontért.
  for(let r=size-1;r>=0;r--)for(let c=0;c<size;c++){const i=r*size+c;if(next[i]>=0)continue;
    let g=rand(GEM_TYPES);
    for(let a=0;a<30;a++){const bad=(c>=2&&baseGem(next[i-1])===g&&baseGem(next[i-2])===g)||(c+2<size&&baseGem(next[i+1])===g&&baseGem(next[i+2])===g)||(r+2<size&&baseGem(next[i+size])===g&&baseGem(next[i+size*2])===g)||(r>=2&&baseGem(next[i-size])===g&&baseGem(next[i-size*2])===g);if(!bad)break;g=rand(GEM_TYPES);}
    next[i]=g;}
  return next;
}
export interface ResolveResult{board:Board;score:number;combo:number;cleared:number;blueStars:number;extraMove:boolean}
export function resolveBoard(input:Board,size=MATCH_SIZE):ResolveResult{
  let board=[...input],score=0,combo=0,cleared=0,blueStars=0,extraMove=false;
  for(let guard=0;guard<12;guard++){
    const groups=findMatchGroups(board,size);if(!groups.length)break;
    combo++;const matched=new Set(groups.flat());cleared+=matched.size;
    blueStars+=[...matched].filter(i=>baseGem(board[i])===2).length;
    if(groups.some(g=>g.length>=4))extraMove=true;
    score+=matched.size*50*combo+(groups.some(g=>g.length>=4)?200:0);
    board=collapse(board,matched,size);
  }
  if(!possibleMoves(board,size).length)board=shuffleBoard(board,size);
  return {board,score,combo,cleared,blueStars,extraMove};
}
export function trySwap(board:Board,a:number,b:number,size=MATCH_SIZE):ResolveResult|null{
  const r1=Math.floor(a/size),c1=a%size,r2=Math.floor(b/size),c2=b%size;
  if(Math.abs(r1-r2)+Math.abs(c1-c2)!==1)return null;
  const swapped=[...board];[swapped[a],swapped[b]]=[swapped[b],swapped[a]];
  if(!findMatches(swapped,size).size)return null;
  return resolveBoard(swapped,size);
}
export function bestMove(board:Board,size=MATCH_SIZE):[number,number]|null{
  let best:[number,number]|null=null,bestScore=-1;
  for(const [a,b] of possibleMoves(board,size)){const r=trySwap(board,a,b,size);if(r&&r.score>bestScore){bestScore=r.score;best=[a,b];}}
  return best;
}
export function shuffleBoard(board:Board,size=MATCH_SIZE):Board{
  for(let a=0;a<150;a++){const b=[...board];
    for(let i=b.length-1;i>0;i--){const j=rand(i+1);[b[i],b[j]]=[b[j],b[i]];}
    if(!findMatches(b,size).size&&possibleMoves(b,size).length)return b;}
  return createBoard(size);
}
// Booster csak a legnagyobb ÖSSZEFÜGGŐ csoportot szedheti be.
export function largestConnectedGroup(board:Board,size=MATCH_SIZE):Set<number>{
  const seen=new Set<number>();let best=new Set<number>();
  for(let i=0;i<board.length;i++){if(seen.has(i)||board[i]<0)continue;
    const color=baseGem(board[i]),group=new Set<number>(),stack=[i];
    while(stack.length){const cur=stack.pop() as number;if(group.has(cur)||baseGem(board[cur])!==color)continue;
      group.add(cur);seen.add(cur);const r=Math.floor(cur/size),c=cur%size;
      if(r>0)stack.push(cur-size);if(r+1<size)stack.push(cur+size);if(c>0)stack.push(cur-1);if(c+1<size)stack.push(cur+1);}
    if(group.size>best.size)best=group;}
  return best;
}
