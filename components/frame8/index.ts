import {frameBasic1} from './Basic1';
import {frameBasic2} from './Basic2';
import {frameMid1} from './Mid1';
import {frameMid2} from './Mid2';
import {frameAdv1} from './Adv1';
import {frameAdv2} from './Adv2';
import {framePrem1} from './Prem1';
import {framePrem2} from './Prem2';
// Mind a 8 keret külön artwork: átlátszó háttér, fekete négyzet nélkül,
// belső gyűrű saját textúrált színnel (nem átlátszó). prem2 = Jégkristály
// Korona jégkék animált változat, prem1 = Lángörvény.
export const FRAME_ARTWORK:Record<string,{uri:string}>={
 basic1:frameBasic1,basic2:frameBasic2,mid1:frameMid1,mid2:frameMid2,
 adv1:frameAdv1,adv2:frameAdv2,prem1:framePrem1,prem2:framePrem2,
};
export function frameArtworkFor(frameId?:string|null){
 if(!frameId)return null;
 return FRAME_ARTWORK[frameId]||null;
}
