#!/usr/bin/env node
// 版本号单一来源：version.json 的 build。用法：node scripts/bump.mjs
// 自动同步：sw.js 的 CACHE、index.html 与 js/app.js 的 ?v=<build>、package.json version。
// 发布前只跑这一条，不要手工改三处版本号。
import {readFileSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const vf=join(root,'version.json');
const v=JSON.parse(readFileSync(vf,'utf8'));
v.build=(+v.build||0)+1;
writeFileSync(vf,JSON.stringify(v,null,2)+'\n');
const b=v.build;
const patch=(file,re,rep)=>{const p=join(root,file);const s=readFileSync(p,'utf8');
  const out=s.replace(re,rep);
  if(out===s)throw new Error(`bump: ${file} 未匹配到版本号，未同步`);
  writeFileSync(p,out);};
patch('sw.js',/nutriscope-v\d+/,`nutriscope-v${b}`);
patch('sw.js',/\?v=\d+/g,`?v=${b}`);
patch('index.html',/\?v=\d+/g,`?v=${b}`);
patch('manifest.webmanifest',/\?v=\d+/g,`?v=${b}`);
patch('js/app.js',/\?v=\d+/g,`?v=${b}`);
const pf=join(root,'package.json');const pkg=JSON.parse(readFileSync(pf,'utf8'));
const ver=(b/1000).toFixed(3);pkg.version=ver;writeFileSync(pf,JSON.stringify(pkg,null,2)+'\n');
console.log(`build -> ${b}（sw CACHE / ?v=${b} / package.json ${ver} 已同步）`);
