import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const root=path.resolve(import.meta.dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'gradias-management-'));
fs.writeFileSync(path.join(temp,'package.json'),'{"type":"commonjs"}');
const modules=['lib/drive-config','lib/google-drive','lib/google-session','lib/library-settings','lib/document-links','lib/api-response','lib/request-context','lib/management-schema','app/api/settings/route','app/api/management/route','app/api/management/opinion/route','app/api/documents/thumbnail/route'];
for(const name of modules){const out=path.join(temp,name+'.js');fs.mkdirSync(path.dirname(out),{recursive:true});const source=fs.readFileSync(path.join(root,name+'.ts'),'utf8').replace(/(['"])@\/([^'"]+)\1/g,(_,q,target)=>q+path.relative(path.dirname(out),path.join(temp,target)).replaceAll('\\','/')+q).replace(/(['"])zod\1/g,JSON.stringify(createRequire(import.meta.url).resolve('zod')));fs.writeFileSync(out,ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText);}
const require=createRequire(path.join(temp,'test.cjs')),originalFetch=globalThis.fetch,originalEnv={...process.env};
try{
 Object.assign(process.env,{APP_URL:'https://gradias.example',GOOGLE_SESSION_SECRET:'management-tests-only-secret-32-characters'});
 const auth=require('./lib/google-session.js'),config=require('./lib/library-settings.js'),drive=require('./lib/google-drive.js'),links=require('./lib/document-links.js');
 const settingsRoute=require('./app/api/settings/route.js'),summaryRoute=require('./app/api/management/route.js'),opinionRoute=require('./app/api/management/opinion/route.js'),thumbnailRoute=require('./app/api/documents/thumbnail/route.js');
 let saved=config.defaultSettings();saved.summaryFileId='summary-json-12345';saved.opinionFileId='opinion-pdf-12345';
 const fixture={title:'Test summary',date:'Test date',author:'Test author',intro:'Test introduction',sections:[{id:'test-section',title:'Test section',label:'01',tone:'blue',paragraphs:['A **grounded** paragraph.'],links:[{label:'Source',url:'/api/management/opinion#page=6'}]}],sources:[]};
 let denied=false,moved=false,thumbnailUrl='https://lh3.googleusercontent.com/test-image',writes=0;
 const admin='michael.burian@new-digital-intelligence.com',reader='reader@example.com';
 const request=(pathname,email=reader,init={})=>new Request('https://gradias.example'+pathname,{...init,headers:{Origin:'https://gradias.example',...(email?{Cookie:auth.sessionCookie({email,accessToken:'test-user-token',tokenExpires:Date.now()+3600000,expires:Date.now()+3600000}).split(';')[0]}:{}),...init.headers}});
 globalThis.fetch=async(url,init={})=>{
  const u=new URL(url),id=u.pathname.split('/').at(-1);
  assert.equal(new Headers(init.headers).get('Authorization'),'Bearer test-user-token');
  if(u.hostname==='lh3.googleusercontent.com')return new Response(new Uint8Array([255,216,255]),{headers:{'Content-Type':'image/jpeg'}});
  assert.equal(u.hostname,'www.googleapis.com');
  if(u.pathname.includes('/upload/')){writes++;saved=JSON.parse(init.body);return Response.json({id:config.SETTINGS_FILE_ID});}
  if(id===config.SETTINGS_FILE_ID)return Response.json(saved);
  const folder=Object.values(saved.folders).find(f=>f.id===id);
  if(folder)return denied?Response.json({}, {status:403}):Response.json({id,name:folder.path,mimeType:'application/vnd.google-apps.folder',capabilities:{canListChildren:true}});
  if(id===saved.summaryFileId&&u.searchParams.get('alt')==='media')return Response.json(fixture);
  if(id===saved.opinionFileId&&u.searchParams.get('alt')==='media')return new Response('%PDF-1.7 synthetic',{headers:{'Content-Type':'application/pdf'}});
  if(id==='outside-parent-123')return Response.json({id,mimeType:'application/vnd.google-apps.folder',parents:[]});
  return Response.json({id,name:'Test document',mimeType:id===saved.summaryFileId?'application/json':'application/pdf',parents:[moved?'outside-parent-123':saved.folders.opinions.id],thumbnailLink:thumbnailUrl,hasThumbnail:true,capabilities:{canDownload:true}});
 };
 let response=await summaryRoute.GET(request('/api/management',null));assert.deepEqual(await response.json(),{connected:false});
 assert.equal((await opinionRoute.GET(request('/api/management/opinion',null))).status,401);
 assert.equal((await thumbnailRoute.GET(request('/api/documents/thumbnail?id=opinion-pdf-12345&collection=opinions',null))).status,401);
 response=await summaryRoute.GET(request('/api/management'));assert.equal(response.status,200);assert.deepEqual((await response.json()).summary,fixture);assert.equal(response.headers.get('Cache-Control'),'private, no-store');
 response=await opinionRoute.GET(request('/api/management/opinion'));assert.equal(response.headers.get('Content-Type'),'application/pdf');assert.match(await response.text(),/^%PDF/);
 response=await thumbnailRoute.GET(request('/api/documents/thumbnail?id=opinion-pdf-12345&collection=opinions'));assert.equal(response.status,200);assert.equal(response.headers.get('Vary'),'Cookie');
 assert.equal((await thumbnailRoute.GET(request('/api/documents/thumbnail?id=opinion-pdf-12345&collection=research'))).status,403,'cross-folder previews denied');
 moved=true;assert.equal((await summaryRoute.GET(request('/api/management'))).status,403,'moved summary fails current ancestry check');moved=false;
 denied=true;assert.equal((await summaryRoute.GET(request('/api/management'))).status,403);assert.equal((await thumbnailRoute.GET(request('/api/documents/thumbnail?id=opinion-pdf-12345&collection=opinions'))).status,403,'revocation checked for images');denied=false;
 thumbnailUrl='https://evil.example/steal-token';assert.equal((await thumbnailRoute.GET(request('/api/documents/thumbnail?id=opinion-pdf-12345&collection=opinions'))).status,502,'token never forwarded to untrusted host');thumbnailUrl='https://lh3.googleusercontent.com/test-image';
 assert.equal((await settingsRoute.PUT(request('/api/settings',reader,{method:'PUT',body:JSON.stringify(saved)}))).status,403);assert.equal(writes,0);
 assert.equal((await settingsRoute.PUT(request('/api/settings',admin,{method:'PUT',headers:{Origin:'https://evil.example'},body:JSON.stringify(saved)}))).status,403);
 response=await settingsRoute.GET(request('/api/settings',reader));assert.equal((await response.json()).isAdmin,false);
 const changed=structuredClone(saved);changed.folders.research.path='Updated source folder label';
 response=await settingsRoute.PUT(request('/api/settings',admin,{method:'PUT',body:JSON.stringify(changed)}));assert.equal(response.status,200);assert.equal(writes,1);
 response=await settingsRoute.GET(request('/api/settings',admin));assert.equal((await response.json()).settings.folders.research.path,changed.folders.research.path,'settings read back from persistent Drive store');
 assert.equal((await settingsRoute.PUT(request('/api/settings',admin,{method:'PUT',body:'{"bad":true}'}))).status,400);
 assert.equal((await settingsRoute.PUT(request('/api/settings',admin,{method:'PUT',body:'{broken'}))).status,400);
 assert.throws(()=>config.parseFolderKey('../../secrets'));
 assert.equal(links.editorUrl({id:'test',mimeType:'application/vnd.google-apps.document'}),'https://docs.google.com/document/d/test/edit');
 assert.match(links.editorUrl({id:'test',mimeType:'application/pdf',webViewLink:'javascript:alert(1)'}),/^https:\/\/drive.google.com/);
 assert.equal(links.officeScheme('report.docx'),'ms-word');assert.equal(links.officeScheme('report.xlsx'),'ms-excel');assert.equal(links.officeScheme('deck.pptx'),'ms-powerpoint');assert.equal(links.officeScheme('report.pdf'),null);
 console.log('PASS: private summary/PDF/images, current folder access and ancestry, moved files, revocation, thumbnail token boundaries, admin-only durable settings, CSRF, validation and format-aware links.');
}finally{globalThis.fetch=originalFetch;for(const k of Object.keys(process.env))if(!(k in originalEnv))delete process.env[k];Object.assign(process.env,originalEnv);fs.rmSync(temp,{recursive:true,force:true});}
