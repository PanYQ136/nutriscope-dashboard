#!/usr/bin/env node
// 跨平台本地静态服务器（Windows/macOS/Linux 通用）：npm start
import {createServer} from 'node:http';
import {readFileSync,existsSync,statSync} from 'node:fs';
import {join,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=join(dirname(fileURLToPath(import.meta.url)),'..');
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css',
 '.json':'application/json','.webmanifest':'application/manifest+json','.svg':'image/svg+xml',
 '.png':'image/png','.md':'text/plain; charset=utf-8'};
const port=+process.env.PORT||8080;
createServer((req,res)=>{
 let p=decodeURIComponent(new URL(req.url,'http://x').pathname);
 if(p==='/')p='/index.html';
 const f=join(ROOT,p);
 if(!f.startsWith(ROOT)||!existsSync(f)||!statSync(f).isFile()){
  res.writeHead(404);return res.end('not found');}
 res.writeHead(200,{'Content-Type':MIME[extname(f)]||'application/octet-stream',
  'Cache-Control':'no-cache'});
 res.end(readFileSync(f));
}).listen(port,()=>console.log(`NutriScope http://localhost:${port}`));
