/* No third-party packages needed: node tests/logic.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root,'index.html'),'utf8');
const code = fs.readFileSync(path.join(root,'player.js'),'utf8');
function boot(href, clipboard, isMobile=false, reducedMotion=true) {
  const els = {};
  let frameId = 0;
  const frames = new Map();
  function advanceFrame(time) {
    const pending = [...frames.values()];
    frames.clear();
    pending.forEach(callback => callback(time));
  }
  const get = key => els[key] ??= {
    events:{}, hidden:true, readyState:0, files:[], src:'',
    paused:true, currentTime:0, duration:NaN, scrollTop:0, clientHeight:100, scrollHeight:500,
    scrollCalls:[], scrollTo(options){this.scrollCalls.push(options);this.scrollTop=options.top;},
    async play(){this.paused=false;this.events.play();},
    style:{setProperty(){}}, attributes:{}, children:[],
    setAttribute(key,value){this.attributes[key]=value;},
    toggleAttribute(key,force){if(force) this.attributes[key]=""; else delete this.attributes[key];},
    replaceChildren(){this.children=[];}, append(child){this.children.push(child);},
    addEventListener(event, fn){
      const previous=this.events[event];
      this.events[event]=previous ? (...args)=>{previous(...args);fn(...args);} : fn;
    },
    load(){this.loaded=true;}, focus(){this.focused=true;}, select(){this.selected=true;}
  };
  class PreviewURL extends URL {static createObjectURL(){return 'blob:fixture';} static revokeObjectURL(){}}
  vm.runInNewContext(code, {
    document:{
      querySelector:get,
      querySelectorAll:()=>[
        {dataset:{time:'0'}, textContent:'First line'},
        {dataset:{time:'12'}, textContent:'Second line'}
      ],
      createElement:()=>({
        attributes:{}, children:[], events:{}, offsetTop:100, offsetHeight:30,
        append(child){this.children.push(child);},
        addEventListener(event, fn){this.events[event]=fn;},
        setAttribute(key,value){this.attributes[key]=value;},
        removeAttribute(key){delete this.attributes[key];}
      })
    },
    requestAnimationFrame:callback=>{frames.set(++frameId,callback);return frameId;},
    cancelAnimationFrame:id=>frames.delete(id),
    window:{matchMedia:query=>({matches:query.includes('reduced-motion') ? reducedMotion : isMobile,addEventListener(){}})},
    location:new URL(href),
    navigator:{clipboard:clipboard ? {writeText:clipboard} : undefined}, URL:PreviewURL
  });
  get.advanceFrame=advanceFrame;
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
  const track=get('#track');
  track.duration=181.73;
  track.events.loadedmetadata();
  assert.equal(get('#transport').hidden,false);
  assert.equal(get('#duration').textContent,'3:01');
  track.paused=false;
  track.events.play();
  assert.equal(get('#play').attributes['aria-label'],'Pause');
  assert.equal(get('.seek-wrap').attributes['data-playing'],'');
  assert.equal(get('#live-lyrics').children[0].attributes['aria-current'],'true');
  get('#seek').valueAsNumber=13;
  get('#seek').events.input();
  assert.equal(track.currentTime,13);
  assert.equal(get('#live-lyrics').children[1].attributes['aria-current'],'true');
  get('#back').events.click();
  assert.equal(track.currentTime,3);
  assert.equal(get('#live-lyrics').children[0].attributes['aria-current'],'true');
  assert.equal(get('#live-lyrics').children[1].attributes['aria-current'],undefined);
  const lyricScroll=get('#lyric-scroll');
  const sync=get('#lyric-sync');
  assert.match(html,/id="lyric-sync"[^>]*>Synced<\/button>/);
  assert.equal(sync.attributes['data-playing'],'');
  assert.equal(sync.attributes['data-following'],'');
  lyricScroll.events.wheel();
  assert.equal(sync.attributes['data-following'],undefined);
  assert.equal(sync.title,'Resume lyric sync');
  const scrollsWhileBrowsing=lyricScroll.scrollCalls.length;
  track.currentTime=13;
  track.events.timeupdate();
  assert.equal(lyricScroll.scrollCalls.length,scrollsWhileBrowsing);
  assert.equal(get('#live-lyrics').children[1].attributes['aria-current'],'true');
  sync.events.click();
  assert.equal(sync.attributes['data-following'],'');
  assert.equal(lyricScroll.scrollCalls.length,scrollsWhileBrowsing+1);
  lyricScroll.events.wheel();
  track.paused=true;
  track.events.pause();
  assert.equal(sync.attributes['data-playing'],undefined);
  assert.equal(get('.seek-wrap').attributes['data-playing'],undefined);
  const scrollsBeforePlay=lyricScroll.scrollCalls.length;
  await get('#play').events.click();
  assert.equal(sync.attributes['data-following'],'');
  assert.equal(lyricScroll.scrollCalls.length,scrollsBeforePlay+1);
  lyricScroll.events.wheel();
  track.paused=true;
  await get('#live-lyrics').children[0].children[0].events.click();
  assert.equal(track.paused,false);
  assert.equal(track.currentTime,0);
  assert.equal(sync.attributes['data-following'],'');
  assert.equal(get('#lyrics-toggle').hidden,true);
  assert.equal(get('#lyric-panel').hidden,false);
  assert.equal(get('.artwork').hidden,false);
  const animated=boot('http://127.0.0.1:8000',undefined,false,false);
  const animatedTrack=animated('#track');
  const animatedScroll=animated('#lyric-scroll');
  animatedTrack.duration=181.73;
  animatedTrack.events.play();
  animated('#live-lyrics').children[1].offsetTop=200;
  animatedTrack.currentTime=12;
  animatedTrack.events.timeupdate();
  animated.advanceFrame(0);
  const start=animatedScroll.scrollTop;
  animated.advanceFrame(290);
  assert.ok(animatedScroll.scrollTop>start && animatedScroll.scrollTop<165);
  animatedScroll.events.wheel();
  const stoppedAt=animatedScroll.scrollTop;
  animated.advanceFrame(580);
  assert.equal(animatedScroll.scrollTop,stoppedAt);
  const mobile=boot('http://127.0.0.1:8000',undefined,true);
  assert.equal(mobile('#lyrics-toggle').hidden,false);
  assert.equal(mobile('#lyric-panel').hidden,true);
  assert.equal(mobile('.artwork').hidden,false);
  mobile('#lyrics-toggle').events.click();
  assert.equal(mobile('#lyric-panel').hidden,false);
  assert.equal(mobile('.artwork').hidden,true);
  mobile('#lyrics-toggle').events.click();
  assert.equal(mobile('.artwork').hidden,false);
  get('#track').events.error();
  assert.equal(get('#preview-label').hidden,false);
  assert.match(get('#audio-status').textContent,/Song file not loaded/);
  get('#preview-file').files=[{}]; get('#preview-file').events.change();
  assert.equal(get('#track').src,'blob:fixture'); assert.ok(get('#track').loaded);
  get('#track').events.loadedmetadata();
  assert.match(get('#audio-status').textContent,/Nothing was uploaded/);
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
  assert.match(html,/<meta property="og:image" content="assets\/cover\.webp"/);
  assert.match(html,/id="links"/);
  assert.match(html,/<footer class="wrap site-footer">/);
  assert.equal(boot('file:///local/index.html')('#share').hidden,true);
  const fileBoot=boot('file:///local/index.html');
  await fileBoot('#links-share').events.click();
  assert.match(fileBoot('#links-share-meta').textContent,/web server or deploy/);
  get=boot('https://example.com/almost-us/#links',async x=>{written=x;});
  await get('#links-share').events.click();
  assert.equal(written,'https://example.com/almost-us/');
  assert.match(get('#links-share-meta').textContent,/copied/);
  get('.platform-pills').events.click({
    target:{closest:()=>({getAttribute:()=>'Spotify'})}
  });
  assert.equal(get('#platform-status').hidden,false);
  assert.match(get('#platform-status').textContent,/Spotify distribution is pending/);
  console.log('PASS: assets, HTML, no autoplay, audio fallback and local file selection, custom playback controls, lyric sync after seeking, expandable lyrics, release links, and sharing logic.');
})().catch(e=>{console.error(e);process.exitCode=1;});
