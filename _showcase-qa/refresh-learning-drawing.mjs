import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const [workspace,semi]=process.argv.slice(2);
if (!workspace || !semi) throw Error('Supply the qualified WorkSpace and Semi-Annual checkouts.');
const dest=fileURLToPath(new URL('../_cafe/public/showcase/native/',import.meta.url));mkdirSync(dest,{recursive:true});
function source(dir,name,hash) {
  const s=readFileSync(path.join(dir,name),'utf8').replaceAll('\r\n','\n');
  const blob=createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
  if (blob!==hash) throw Error('Review the changed component before updating '+name);
  return s.split('\n');
}
const js=(name,s)=>writeFileSync(path.join(dest,name),s+'\n');
const projection=source(workspace,'permit-pipe-builder.js','762250b87127f1abb358322a731ca9dbc1667f34');
const learning=source(workspace,'academy-learning.js','4b9b65eae34e24180c7ff9df350834945b6919fa');
source(workspace,'academy-question-order.js','f8d4d299b16f256de1761019e7cbb4a8d791c289');
source(semi,'hood-sketch-core.js','733e45d0f45382b6f40b86ce9dc944b05cbb8e48');
copyFileSync(path.join(workspace,'academy-question-order.js'),path.join(dest,'academy-question-order.js'));
copyFileSync(path.join(semi,'hood-sketch-core.js'),path.join(dest,'hood-sketch-core.js'));
js('projection.js',[...projection.slice(15,23),...projection.slice(65,70),...projection.slice(83,85),...projection.slice(1128,1137),...projection.slice(1146,1150),'export {projectPoint30,projectPointUnfolded};'].join('\n'));
js('academy-feedback.js',[learning[2],...learning.slice(16,31),learning[32],'export {feedback};'].join('\n'));
