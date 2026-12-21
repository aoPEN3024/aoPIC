import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname,join} from 'node:path';
import {createRequire} from 'node:module';

const require=createRequire(import.meta.url);
const {chromium}=require('playwright');
const root=new URL('..',import.meta.url).pathname.replace(/^\/(?:([A-Za-z]:))/, '$1');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json'};
const server=createServer(async(req,res)=>{
  try{
    const pathname=new URL(req.url,'http://localhost').pathname;
    const relative=pathname==='/'?'index.html':decodeURIComponent(pathname.slice(1));
    if(relative.includes('..'))throw new Error('invalid path');
    const file=join(root,relative),body=await readFile(file);
    res.writeHead(200,{'content-type':types[extname(file)]||'application/octet-stream'});res.end(body);
  }catch{res.writeHead(404);res.end('not found')}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const address=server.address(),url=`http://127.0.0.1:${address.port}/`;
const browser=await chromium.launch({channel:'chrome',headless:true});
const page=await browser.newPage();
try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('app')?.style.display==='flex');
  await page.evaluate(async()=>{
    const jpeg='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAEf/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABD/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/EB//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/EB//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/EB//2Q==';
    const db=await new Promise((resolve,reject)=>{const request=indexedDB.open('KoujiPhoto',1);request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error)});
    await new Promise((resolve,reject)=>{const tx=db.transaction('photos','readwrite'),store=tx.objectStore('photos');store.clear();for(let i=1;i<=3000;i++){const date=new Date(2026,0,1,0,i).toISOString(),suffix=i.toString(16).padStart(12,'0');store.put({id:i,photoUid:`00000000-0000-4000-8000-${suffix}`,schemaVersion:2,koujiId:'sample',koujimei:'久喜駅補修工事',contractor:'青山塗装株式会社',koushu:'塗替塗装工',shubetsu:'塗膜除去工',saibetsu:'掻き落とし',sokuten:`P${i}`,tekiyo:'施工中',date,dataUrl:jpeg,width:1280,height:960,bytes:jpeg.length,boardSnapshot:{koujimei:'久喜駅補修工事',contractor:'青山塗装株式会社',koushu:'塗替塗装工',shubetsu:'塗膜除去工',saibetsu:'掻き落とし',sokuten:`P${i}`,tekiyo:'施工中'},ledger:{title:'掻き落とし',description:'施工中',manual:false}})}tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error)});db.close();
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.getElementById('app')?.style.display==='flex');
  await page.evaluate(()=>showScreen('galleryScreen'));
  await page.locator('#galleryScreen.active').waitFor();
  assert.equal(await page.locator('#photoGrid .photo-card').count(),20);
  assert.equal(await page.locator('#photoGrid img[src]').count(),20);
  assert.equal((await page.locator('#galleryPageStatus').textContent()).trim(),'1〜20 / 3000枚');
  await page.locator('#galleryNextPage').click();
  assert.equal(await page.locator('#photoGrid .photo-card').count(),20);
  assert.equal((await page.locator('#galleryPageStatus').textContent()).trim(),'21〜40 / 3000枚');
  await page.locator('#gallerySelectMode').click();
  await page.locator('#gallerySelectAll').click();
  assert.equal((await page.locator('#gallerySelectedCount').textContent()).trim(),'選択中 3000枚');
  assert.equal(await page.locator('#photoGrid .photo-card').count(),20);
  console.log('gallery low-memory browser verification passed: 3000 records, 20 rendered cards');
}finally{
  await browser.close();await new Promise(resolve=>server.close(resolve));
}
