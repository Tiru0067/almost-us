/* Optional maintainer test: uses Playwright and ffmpeg; not needed to run the site. */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { chromium } = require('playwright');
const root=path.resolve(__dirname,'..');
const testDir=fs.mkdtempSync(path.join(os.tmpdir(),'almost-us-'));
const fixture=path.join(testDir,'fixture.mp3');
const sound=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:duration=6','-y',fixture]);
if(sound.status!==0) throw new Error('ffmpeg did not create the playback fixture.');
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.mp3':'audio/mpeg'};
let serveTrack=false;
const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,'http://localhost').pathname;
  const routes={'/':'index.html','/styles.css':'styles.css','/player.js':'player.js','/assets/cover.webp':'assets/cover.webp','/assets/almost_us.mp3':'assets/almost_us.mp3'};
  const name=routes[pathname];
  const candidate=pathname.endsWith('.mp3')?(serveTrack?fixture:null):(name&&path.join(root,name));
  if(!candidate||!fs.existsSync(candidate)){res.writeHead(404);res.end();return;}
  const body=fs.readFileSync(candidate);
  const contentType=types[path.extname(name)];
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range??'');
  if(range){
    const start=Number(range[1]);
    const end=range[2]?Math.min(Number(range[2]),body.length-1):body.length-1;
    if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+body.length});res.end();return;}
    res.writeHead(206,{'Content-Type':contentType,'Content-Range':`bytes ${start}-${end}/${body.length}`,'Content-Length':end-start+1,'Accept-Ranges':'bytes'});
    res.end(body.subarray(start,end+1));
  } else {res.writeHead(200,{'Content-Type':contentType,'Content-Length':body.length,'Accept-Ranges':'bytes'});res.end(body);}
});
async function run(){
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const browser=await chromium.launch({ ...(process.env.CHROMIUM_PATH ? {executablePath:process.env.CHROMIUM_PATH}:{}),headless:true,args:['--mute-audio'] });
 try{
  const url='http://127.0.0.1:'+server.address().port;
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const errors=[];
  page.on('pageerror', e=>errors.push(e.message));
  await page.goto(url);
  assert.match(await page.title(),/Almost Us/);
  if (fs.existsSync(path.join(root,'assets/cover.webp'))) {
   assert.ok(await page.locator('.artwork img').evaluate(img=>img.complete && img.naturalWidth>0));
  }
  await page.locator('#preview-file').waitFor({state:'visible'});
  assert.match(await page.locator('#audio-status').innerText(),/Song file not loaded/);
  await page.getByRole('link',{name:/Read lyrics/}).click();
  assert.equal(await page.locator('#lyrics details').getAttribute('open'),'');
  assert.ok((await page.locator('.lyrics-body p').count())>=5);
  await page.locator('#lyrics summary').click();
  assert.equal(await page.locator('#lyrics details').getAttribute('open'),null);
  await page.getByRole('button',{name:/Share release/}).click();
  assert.match(await page.locator('#share-status').innerText(),/local preview/);
  await page.locator('#preview-file').setInputFiles(fixture);
  await page.waitForFunction(()=>document.querySelector('#track').readyState>=1);
  assert.match(await page.locator('#audio-status').innerText(),/local file preview/);
  await page.locator('#track').evaluate(el=>el.play());
  await page.waitForFunction(()=>document.querySelector('#track').currentTime>0.1);
  await page.locator('#track').evaluate(el=>{el.pause();el.currentTime=3;});
  assert.ok(await page.locator('#track').evaluate(el=>el.paused&&el.currentTime>=3));
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:850});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`Overflow at ${width}px`);
  }
  serveTrack=true;
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#track').readyState>=1);
  assert.equal(await page.locator('#preview-file').isVisible(),false);
  assert.ok(await page.locator('#track').evaluate(el=>el.duration>5&&el.paused));
  await page.locator('#track').evaluate(el=>el.play());
  await page.waitForFunction(()=>document.querySelector('#track').currentTime>0.1);
  assert.deepEqual(errors,[]);
  if(process.env.TEST_SCREENSHOT_DIR){
   for(const [width,height,name] of [[390,844,'almost-mobile'],[1440,950,'almost-desktop']]){
     await page.setViewportSize({width,height});
     await page.screenshot({path:path.join(process.env.TEST_SCREENSHOT_DIR,name+'.png'),fullPage:true});
   }
  }
  console.log('PASS: local MP3 picker, loading, playback, pause and seek, deployed-style asset loading, responsive widths, lyrics, local share message, no JS errors.');
 } finally { await browser.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>{server.close();fs.rmSync(testDir,{recursive:true,force:true});});
