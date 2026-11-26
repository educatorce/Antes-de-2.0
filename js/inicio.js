const dark = matchMedia('(prefers-color-scheme: dark)').matches;
const TOUCH = matchMedia('(pointer:coarse)').matches;
const DEV = false; // versión pública
let menuPaused=false, clearTouch=()=>{};
const pauseContexts=new Set(), pausedContexts=new Set();
let pauseMedia=null, mediaWasPlaying=false;
function trackAudio(ctx){pauseContexts.add(ctx);return ctx;}
const pauseTimers=new Map();let pauseTimerId=0;
function narrTimer(fn,ms){const id=++pauseTimerId;const item={fn,left:ms,handle:null,start:0};pauseTimers.set(id,item);if(!menuPaused) armNarrTimer(id,item);return id;}
function armNarrTimer(id,item){item.start=performance.now();item.handle=setTimeout(()=>{pauseTimers.delete(id);item.fn();},item.left);}
function cancelNarrTimer(id){const item=pauseTimers.get(id);if(item){clearTimeout(item.handle);pauseTimers.delete(id);}}
function pauseExperience(){if(!bootStarted||menuPaused||narr.ending||finale.on)return;menuPaused=true;document.body.classList.remove('playing');startEl.style.display='grid';document.getElementById('menuTitle').textContent='Pausa · Controles';for(const k in keys)keys[k]=false;stick.x=stick.y=0;dragging=false;clearTouch();for(const ctx of pauseContexts){if(ctx.state==='running'){pausedContexts.add(ctx);ctx.suspend().catch(()=>{});}}if(pauseMedia&&!pauseMedia.paused){mediaWasPlaying=true;pauseMedia.pause();}try{speechSynthesis.pause();}catch(_){}for(const item of pauseTimers.values()){clearTimeout(item.handle);item.left=Math.max(0,item.left-(performance.now()-item.start));}}
function resumeExperience(){menuPaused=false;for(const ctx of pausedContexts)ctx.resume().catch(()=>{});pausedContexts.clear();if(mediaWasPlaying&&pauseMedia)pauseMedia.play().catch(()=>{});mediaWasPlaying=false;try{speechSynthesis.resume();}catch(_){}for(const [id,item] of pauseTimers)armNarrTimer(id,item);}
let bootAssetsReady = true, bootFrameReady = false, bootStarted = false;
const bootEl = document.getElementById('boot');
function finishBoot(){if(!bootAssetsReady || !bootFrameReady || bootStarted || bootEl.hidden)return; bootEl.hidden=true; bootEl.style.display='none'; document.getElementById('start').style.display='grid';}
THREE.DefaultLoadingManager.onStart = () => {bootAssetsReady=false;};
THREE.DefaultLoadingManager.onLoad = () => {bootAssetsReady=true;finishBoot();};
