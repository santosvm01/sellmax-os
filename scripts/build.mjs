import {mkdir,readdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
const types={html:'text/html',css:'text/css',js:'application/javascript',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png'};
await mkdir('dist/public',{recursive:true});
const assets={};
for(const name of await readdir('public')) {
  const type=types[name.split('.').at(-1)];
  if(!type) throw new Error('Tipo não configurado: '+name);
  const file=await readFile(resolve('public',name));
  assets['/'+name]={type,body:type==='image/png'?file.toString('base64'):file.toString('utf8')};
  await copyFile(resolve('public',name),resolve('dist/public',name));
}
await writeFile('dist/assets.json',JSON.stringify(assets));
const files=['public/domain.js','src/seed.mjs','src/demo.mjs','src/worker.mjs'];
const modules=await Promise.all(files.map(name=>readFile(name,'utf8')));
const code=modules.map(source=>source.replace(/^import .+\n/gm,'')).join('\n');
await writeFile('dist/worker.mjs',code+'\nconst assets='+JSON.stringify(assets)+';\nfor(const asset of Object.values(assets)) if(asset.type==="image/png") asset.body=Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));\nexport default createWorker(assets);\n');
console.log('Worker e arquivos da interface gerados.');
