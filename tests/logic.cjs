/* No third-party packages needed: node tests/logic.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const code = fs.readFileSync(path.join(root,'player.js'),'utf8');
function boot(href, clipboard) {
  const els = {};
  const get = key => els[key] ??= {
    events:{}, hidden:true, readyState:0, files:[], src:'',
    addEventListener(event, fn){this.events[event]=fn;},
    load(){this.loaded=true;}, focus(){this.focused=true;}, select(){this.selected=true;}
  };
  class PreviewURL extends URL {static createObjectURL(){return 'blob:fixture';} static revokeObjectURL(){}}
  vm.runInNewContext(code, {
    document:{querySelector:get}, location:new URL(href),
    navigator:{clipboard:clipboard ? {writeText:clipboard} : undefined}, URL:PreviewURL
  });
  return get;
}
(async()=>{
  for(const name of ['styles.css','player.js','assets/cover.webp']) assert.ok(fs.statSync(path.join(root,name)).size>0);
  assert.ok(!/<audio[^>]*\bautoplay\b/i.test(html));
  assert.match(html,/<audio[^>]*controls/);
  assert.match(html,/assets\/almost_us\.mp3/);
  assert.match(html,/<details>/);
  assert.ok((html.match(/<br\s*\/?>/g)||[]).length>40);
  let get=boot('http://127.0.0.1:8000');
  get('#track').events.error();
  assert.equal(get('#preview-label').hidden,false);
  assert.match(get('#audio-status').textContent,/Song file not loaded/);
  get('#preview-file').files=[{}]; get('#preview-file').events.change();
  assert.equal(get('#track').src,'blob:fixture'); assert.ok(get('#track').loaded);
  get('#track').events.loadedmetadata();
  assert.match(get('#audio-status').textContent,/Nothing was uploaded/);
  get('.links a').events.click();
  assert.equal(get('#lyrics details').open,true);
  await get('#share').events.click();
  assert.match(get('#share-status').textContent,/local preview/);
  let written;
  get=boot('https://example.com/almost-us/#credits',async x=>{written=x;});
  await get('#share').events.click();
  assert.equal(written,'https://example.com/almost-us/');
  assert.match(get('#share-status').textContent,/copied/);
  get=boot('https://example.com/almost-us/#credits');
  await get('#share').events.click();
  assert.equal(get('#manual-link').value,'https://example.com/almost-us/');
  assert.ok(get('#manual-link').selected);
  assert.equal(boot('file:///local/index.html')('#share').hidden,true);
  console.log('PASS: assets, HTML, no autoplay, audio fallback and local file selection, expandable lyrics, and sharing logic.');
})().catch(e=>{console.error(e);process.exitCode=1;});
