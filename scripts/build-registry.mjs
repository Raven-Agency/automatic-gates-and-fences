import { readdir, readFile, writeFile } from 'node:fs/promises';
const root=new URL('../clients/',import.meta.url),seen=new Set(),imports=[],vars=[];
for(const e of (await readdir(root,{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
 const key=e.name;if(!e.isDirectory()||e.isSymbolicLink()||!/^[0-9]+-[a-z0-9]+(?:-[a-z0-9]+)*$/.test(key)||key.length>100||seen.has(key))throw Error('Unsafe profile '+key);
 const p=JSON.parse(await readFile(new URL(key+'/profile.json',root),'utf8'));
 if(p.key!==key||!p.name?.trim()||p.directions.filter(d=>d.detail).length!==4||p.materials.length<3)throw Error('Incomplete profile '+key);
 for(const u of [p.official,p.map].filter(Boolean)){const a=new URL(u);if(a.protocol!=='https:'||a.username||a.password||!a.hostname.includes('.'))throw Error('Unsafe destination');}
 seen.add(key);const alias='p'+imports.length;imports.push('import '+alias+' from '+JSON.stringify('../../clients/'+key+'/profile.json')+';');vars.push(alias);
}
await writeFile(new URL('../app/clients/registry.js',import.meta.url),imports.join('\n')+'\nexport const profiles = new Map(['+vars.join(',')+'].map(p=>[p.key,p]));\n');
console.log('Validated '+imports.length+' client routes.');
