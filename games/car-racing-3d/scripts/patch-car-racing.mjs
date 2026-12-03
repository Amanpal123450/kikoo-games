import fs from 'node:fs';
const dir='node_modules/nayan-games/lib/web';
const file=fs.readdirSync(dir).find(f=>f.endsWith('.js')&&fs.readFileSync(dir+'/'+f,'utf8').includes('CarRacingRun'));
if(!file) throw Error('Car Racing browser bundle missing');
let s=fs.readFileSync(dir+'/'+file,'utf8');
if(!s.includes('onProgress:kikooProgress')) {
 const begin=s.indexOf('mIe=R6t.memo('), end=s.indexOf('mIe.displayName="CarRacingRun"');
 if(begin<0||end<begin) throw Error('Unsupported Car Racing section');
 let section=s.slice(begin,end);
 const edits=[
 ['mIe=R6t.memo(({assets:Gn,','mIe=R6t.memo(({onProgress:kikooProgress,assets:Gn,'],
 ['ua.current({status:ya,score:Kn.score.toString()})','ua.current({status:ya,score:Kn.score.toString(),additionalData:{distance:ii-Kn.left,lives:Kn.lives}})'],
 ['ma=Ef((ya)=>uIe(Kn,ya),[Kn])','ma=Ef((ya)=>{uIe(Kn,ya);kikooProgress?.({score:Kn.score,distance:ii-Kn.left,lives:Kn.lives})},[Kn,kikooProgress])']
 ];
 for(const [old,replacement] of edits){if(section.split(old).length!==2) throw Error('Unsupported game bundle: '+old);section=section.replace(old,replacement);}
 s=s.slice(0,begin)+section+s.slice(end);
 fs.writeFileSync(dir+'/'+file,s);
}
console.log('Car Racing browser progress and final result hooks ready');
