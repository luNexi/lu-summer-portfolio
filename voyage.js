(()=>{
'use strict';
const pool=document.getElementById('pool');
const dir=document.getElementById('directory');
const beach=document.getElementById('beach');
const viewer=document.getElementById('lightbox');
const postcard=document.getElementById('postcard-dialog');
const scrollCue=document.getElementById('scroll-down');
if(!pool||!dir)return;
const maxScreen=beach?2:1;

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const easeInOutCubic=t=>t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

// Full-viewport painterly sea-spray & foam overlay (active ONLY during screen transitions!)
const fx=document.createElement('canvas');
fx.id='voyage-fx';
fx.setAttribute('aria-hidden','true');
fx.hidden=true;
document.body.append(fx);
const ctx=fx.getContext('2d');

let vw=0, vh=0, dpr=1;
function resizeFX(){
  vw=window.innerWidth;
  vh=window.innerHeight;
  dpr=Math.min(window.devicePixelRatio||1,2);
  fx.width=Math.round(vw*dpr);
  fx.height=Math.round(vh*dpr);
}
resizeFX();

function screenTop(idx){
  if(idx===2&&beach)return beach.offsetTop;
  if(idx===1)return dir.offsetTop;
  return 0;
}
function detectScreen(y){
  const dTop=dir.offsetTop||window.innerHeight;
  if(beach){
    const bTop=beach.offsetTop||dTop*2;
    if(y>=(dTop+bTop)*0.5)return 2;
  }
  return y>=dTop*0.45?1:0;
}
let currentScreen=detectScreen(window.scrollY);
let activeAnim=null;
let lastAnimEndAt=0;
let settleTimer=0;
let edgeRippleAt=0;

function isHomeMode(){
  if(document.documentElement.classList.contains('reading'))return false;
  const det=document.getElementById('detail');
  if(det&&!det.hidden)return false;
  if(viewer&&viewer.open)return false;
  if(postcard&&postcard.open)return false;
  if(pool.hidden||dir.hidden||(beach&&beach.hidden))return false;
  return true;
}

// Seed translucent sunlit ocean-crest droplets + bear relay spray
function makeFoamDroplets(bearXRatio, goingDown){
  const drops=[];
  const laneX=clamp((bearXRatio??0.50)*vw, 80, vw-80);
  // Wide airy ocean crest sparkles along the moving seam
  for(let i=0;i<22;i++){
    drops.push({
      x:Math.random()*vw,
      offY:(Math.random()-0.5)*76,
      r:2.0+Math.random()*4.8,
      vx:(Math.random()-0.5)*34,
      vy:(goingDown?-1:1)*(18+Math.random()*44),
      alpha:0.42+Math.random()*0.46,
      sparkle:Math.random()<0.28,
      phase:Math.random()*Math.PI*2
    });
  }
  // Clustered energetic white spray bubbles right in the surfing bear's lane!
  for(let i=0;i<18;i++){
    const side=(i%2===0?1:-1)*(10+Math.random()*58);
    drops.push({
      x:laneX+side,
      offY:(Math.random()-0.5)*110,
      r:2.6+Math.random()*6.2,
      vx:side*0.65+(Math.random()-0.5)*22,
      vy:(goingDown?-1:1)*(34+Math.random()*72),
      alpha:0.58+Math.random()*0.38,
      sparkle:Math.random()<0.22,
      phase:Math.random()*Math.PI*2
    });
  }
  return drops;
}

function drawFourStar(c,x,y,r,alpha){
  c.save();
  c.translate(x,y);
  c.fillStyle=`rgba(255,254,248,${alpha.toFixed(3)})`;
  c.beginPath();
  const ir=r*0.28;
  for(let i=0;i<8;i++){
    const ang=i*Math.PI/4;
    const rad=i%2===0?r:ir;
    const px=Math.cos(ang)*rad, py=Math.sin(ang)*rad;
    if(i===0)c.moveTo(px,py);else c.lineTo(px,py);
  }
  c.closePath();
  c.fill();
  c.restore();
}

function drawSeaSeamFX(anim, now, dt){
  ctx.save();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,vw,vh);

  const seamY=(anim.seamTop??dir.offsetTop)-window.scrollY;
  const elapsed=(now-anim.startAt)*0.001;
  const totalSec=anim.fxDur*0.001;
  const env=Math.sin(clamp(elapsed/totalSec,0,1)*Math.PI);
  const inView=seamY>-170&&seamY<vh+170;

  if(inView&&env>0.01){
    // 1. Airy sunlit turquoise-white sea mist band seamlessly bridging the two WebGL oceans
    const bandH=clamp(vh*0.19,120,185);
    const grad=ctx.createLinearGradient(0,seamY-bandH,0,seamY+bandH);
    grad.addColorStop(0,'rgba(50,206,246,0)');
    grad.addColorStop(0.34,`rgba(165,244,255,${(0.24*env).toFixed(3)})`);
    grad.addColorStop(0.50,`rgba(255,254,248,${(0.36*env).toFixed(3)})`);
    grad.addColorStop(0.66,`rgba(165,244,255,${(0.22*env).toFixed(3)})`);
    grad.addColorStop(1,'rgba(50,206,246,0)');
    ctx.fillStyle=grad;
    ctx.fillRect(0,seamY-bandH,vw,bandH*2);

    // 2. Three silky calligraphic hand-painted white wave foam ribbons gliding across the seam
    const ribbons=[
      {offY:-20, amp:10, freq:0.0062, speed:2.2, width:4.2, alpha:0.64},
      {offY:  4, amp:13, freq:0.0048, speed:-1.7, width:5.4, alpha:0.78},
      {offY: 28, amp: 9, freq:0.0074, speed:1.5, width:3.2, alpha:0.50}
    ];
    ribbons.forEach((rb,idx)=>{
      ctx.save();
      ctx.strokeStyle=`rgba(255,254,248,${(rb.alpha*env).toFixed(3)})`;
      ctx.lineWidth=rb.width;
      ctx.lineCap='round';
      ctx.beginPath();
      const segs=44;
      for(let i=0;i<=segs;i++){
        const u=i/segs;
        const x=u*vw;
        const y=seamY+rb.offY
          +Math.sin(x*rb.freq+elapsed*rb.speed+idx*1.7)*rb.amp
          +Math.cos(x*rb.freq*0.5-elapsed*1.4)*4.5;
        if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
      }
      ctx.stroke();
      ctx.restore();
    });

    // 3. Bright tapered surf-wake ribbons right in the diving/rising bear's lane!
    const laneX=clamp(anim.bearXRatio*vw, 80, vw-80);
    const dirSign=anim.goingDown?-1:1;
    ctx.save();
    for(const side of [-1,1]){
      ctx.strokeStyle=`rgba(255,254,248,${(0.72*env).toFixed(3)})`;
      ctx.lineWidth=3.6;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.moveTo(laneX+side*18, seamY-dirSign*12);
      ctx.quadraticCurveTo(
        laneX+side*46, seamY+dirSign*34,
        laneX+side*68, seamY+dirSign*96
      );
      ctx.stroke();
    }
    ctx.restore();

    // 4. Sparkling foam bubbles & sunlit water glints drifting off the crest
    anim.drops.forEach(p=>{
      p.x+=p.vx*dt;
      p.offY+=p.vy*dt;
      p.vx*=Math.exp(-1.8*dt);
      p.vy*=Math.exp(-1.5*dt);
      const py=seamY+p.offY;
      const a=p.alpha*env*(0.75+0.25*Math.sin(elapsed*7+p.phase));
      if(p.sparkle){
        drawFourStar(ctx,p.x,py,p.r*1.85,a);
      }else{
        ctx.fillStyle=`rgba(255,254,248,${a.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x,py,p.r,0,Math.PI*2);
        ctx.fill();
      }
    });
  }
  ctx.restore();
}

function cancelActiveTransition(){
  if(!activeAnim)return;
  cancelAnimationFrame(activeAnim.raf);
  activeAnim.timers.forEach(clearTimeout);
  activeAnim=null;
  fx.hidden=true;
  ctx.clearRect(0,0,fx.width,fx.height);
}

// Unified Full-Screen Voyage Controller: go(0 = Cover, 1 = Directory, 2 = Beach)
function go(targetIdx, opts={}){
  if(!isHomeMode())return;
  const target=clamp(Math.round(targetIdx),0,maxScreen);
  const fromScreen=currentScreen;
  clearTimeout(settleTimer);

  // Instant path for reduced-motion or explicit immediate jumps
  if(reduced.matches||opts.instant){
    cancelActiveTransition();
    currentScreen=target;
    if(target===0){
      if(window.__dirMap)window.__dirMap.finishExit();
      if(window.__poolHero)window.__poolHero.resetIdle();
    }else if(target===1){
      if(window.__poolHero)window.__poolHero.finishExit();
      if(window.__dirMap)window.__dirMap.resetRevealed();
    }else if(target===2){
      if(window.__poolHero)window.__poolHero.finishExit();
      if(window.__beachScene)window.__beachScene.onEnter();
    }
    window.scrollTo({top:screenTop(target),behavior:'instant'});
    if(scrollCue)scrollCue.classList.toggle('is-hidden',target>0);
    if(target===1){if(scrollCue)scrollCue.blur();dir.focus({preventScroll:true});}
    else if(target===2&&beach){if(scrollCue)scrollCue.blur();beach.focus({preventScroll:true});}
    else{const bp=document.getElementById('back-to-pool');if(bp)bp.blur();}
    lastAnimEndAt=performance.now();
    return;
  }

  // Prevent interrupting an active transition to the same target
  if(activeAnim&&activeAnim.target===target)return;
  cancelActiveTransition();

  const startY=window.scrollY;
  const endY=screenTop(target);
  if(Math.abs(endY-startY)<3 && currentScreen===target){
    window.scrollTo({top:endY,behavior:'instant'});
    return;
  }

  const goingDown=endY>startY;
  const quick=!!opts.quick;
  const isBearRelay=(fromScreen===0&&target===1)||(fromScreen===1&&target===0);
  const seamTop=(fromScreen===2||target===2)&&beach?beach.offsetTop:dir.offsetTop;
  currentScreen=target;
  resizeFX();
  fx.hidden=false;

  let bearXRatio=0.48;
  const timers=[];
  let anim=null;

  if(isBearRelay&&goingDown){
    if(scrollCue){scrollCue.blur();scrollCue.classList.add('is-hidden');}
    dir.focus({preventScroll:true});
    let handedOff=false;
    const handoffDown=()=>{
      if(handedOff||(anim&&activeAnim!==anim))return;
      handedOff=true;
      if(window.__poolHero)window.__poolHero.finishExit();
      if(window.__dirMap)window.__dirMap.launchBearIn();
      timers.push(setTimeout(()=>{if(window.__dirMap)window.__dirMap.revealIslandsWithRipples();},60));
    };
    if(!quick && window.__poolHero){
      const info=window.__poolHero.prepareExit(handoffDown);
      if(info&&typeof info.bearXRatio==='number')bearXRatio=info.bearXRatio;
    }
    if(window.__dirMap){
      if(!quick){
        window.__dirMap.prepareEntrance(bearXRatio);
        timers.push(setTimeout(handoffDown, 440));
      }else{
        window.__dirMap.resetRevealed();
      }
    }
  }else if(isBearRelay&&!goingDown){
    let handedOff=false;
    const handoffUp=()=>{
      if(handedOff||(anim&&activeAnim!==anim))return;
      handedOff=true;
      if(window.__dirMap)window.__dirMap.finishExit();
      if(window.__poolHero)window.__poolHero.launchReturnBear();
    };
    if(!quick && window.__dirMap){
      const info=window.__dirMap.prepareExitToPool(handoffUp);
      if(info&&typeof info.bearXRatio==='number')bearXRatio=info.bearXRatio;
    }
    if(window.__poolHero){
      if(!quick){
        window.__poolHero.prepareReturn(bearXRatio);
        timers.push(setTimeout(handoffUp, 440));
      }else{
        window.__poolHero.resetIdle();
      }
    }
  }else if(target===2){
    if(scrollCue)scrollCue.classList.add('is-hidden');
    if(window.__poolHero)window.__poolHero.finishExit();
    if(window.__beachScene)timers.push(setTimeout(()=>window.__beachScene.onEnter(),220));
  }else if(target===1){
    if(scrollCue)scrollCue.classList.add('is-hidden');
    if(window.__poolHero)window.__poolHero.finishExit();
    if(window.__dirMap)window.__dirMap.resetRevealed();
  }else if(target===0){
    if(window.__dirMap)window.__dirMap.finishExit();
    if(window.__poolHero)window.__poolHero.resetIdle();
  }

  const camDelay=quick||!isBearRelay?0:(goingDown?115:95);
  const camDur=quick?420:(isBearRelay?(goingDown?745:710):(Math.abs(target-fromScreen)>1?780:690));
  const fxDur=camDelay+camDur+120;
  const startAt=performance.now();

  anim={
    target, goingDown, bearXRatio, seamTop,
    startY, endY, startAt, lastAt:startAt,
    camDelay, camDur, fxDur,
    drops:makeFoamDroplets(bearXRatio,goingDown),
    timers, raf:0, cameraDone:false
  };
  activeAnim=anim;

  function step(now){
    if(activeAnim!==anim)return;
    const dt=Math.min(0.05,(now-anim.lastAt)*0.001);
    anim.lastAt=now;

    const camElapsed=now-anim.startAt-anim.camDelay;
    if(camElapsed>=0&&!anim.cameraDone){
      const u=clamp(camElapsed/anim.camDur,0,1);
      const y=lerp(anim.startY,anim.endY,easeInOutCubic(u));
      window.scrollTo({top:y,behavior:'instant'});
      if(u>=1){
        anim.cameraDone=true;
        window.scrollTo({top:anim.endY,behavior:'instant'});
        if(anim.target===1){
          if(window.__poolHero)window.__poolHero.finishExit();
          dir.focus({preventScroll:true});
        }else if(anim.target===2&&beach){
          if(window.__poolHero)window.__poolHero.finishExit();
          if(window.__beachScene)window.__beachScene.onEnter();
          beach.focus({preventScroll:true});
        }else{
          if(window.__dirMap)window.__dirMap.finishExit();
          const bp=document.getElementById('back-to-pool');if(bp)bp.blur();
          if(scrollCue)scrollCue.classList.remove('is-hidden');
        }
      }
    }

    drawSeaSeamFX(anim,now,dt);

    if(now-anim.startAt<anim.fxDur){
      anim.raf=requestAnimationFrame(step);
    }else{
      fx.hidden=true;
      ctx.clearRect(0,0,fx.width,fx.height);
      activeAnim=null;
      lastAnimEndAt=performance.now();
      cooldownUntil=Math.max(cooldownUntil, lastAnimEndAt+420);
      wheelAccum=0;
    }
  }
  anim.raf=requestAnimationFrame(step);
}

// ========== Wheel & macOS Trackpad Momentum-Safe Full-Screen Snap ==========
let wheelAccum=0;
let lastWheelAt=0;
let lastAbsDy=0;
let cooldownDir=0;
let cooldownUntil=0;

function onWheel(e){
  if(postcard&&postcard.open){
    if(!e.ctrlKey) e.preventDefault();
    return;
  }
  if(!isHomeMode())return;
  if(e.ctrlKey)return; // Allow browser pinch-to-zoom!
  if(Math.abs(e.deltaX)>Math.abs(e.deltaY)*1.45)return;

  e.preventDefault();
  const now=performance.now();
  const dy=e.deltaMode===1?e.deltaY*32:e.deltaMode===2?e.deltaY*window.innerHeight:e.deltaY;
  const absDy=Math.abs(dy);
  if(absDy<1)return;
  const dirSign=dy>0?1:-1;
  const gap=now-lastWheelAt;

  // Absorb decaying macOS trackpad inertia tail AND brief post-landing bounce-back grace window!
  if(now<lastAnimEndAt+420){
    lastWheelAt=now;
    lastAbsDy=absDy;
    wheelAccum=0;
    return;
  }
  if(now<cooldownUntil){
    if(dirSign===cooldownDir && gap<160 && absDy<=lastAbsDy+8){
      lastWheelAt=now;
      lastAbsDy=absDy;
      cooldownUntil=Math.max(cooldownUntil, now+200);
      return;
    }
    if(activeAnim)return;
  }

  if(activeAnim){
    lastWheelAt=now;
    lastAbsDy=absDy;
    return;
  }

  if(gap>180 || (wheelAccum!==0 && Math.sign(wheelAccum)!==dirSign)){
    wheelAccum=0;
  }
  wheelAccum+=dy;
  lastWheelAt=now;
  lastAbsDy=absDy;

  if(Math.abs(wheelAccum)>=48){
    const stepDir=wheelAccum>0?1:-1;
    wheelAccum=0;
    const next=clamp(currentScreen+stepDir,0,maxScreen);
    if(next!==currentScreen){
      cooldownDir=stepDir;
      cooldownUntil=now+1250;
      go(next);
    }else if(now-edgeRippleAt>360){
      // Gentle playful ocean ripple at the top/bottom boundary so scrolling feels alive
      edgeRippleAt=now;
      if(currentScreen===0&&window.__poolHero){
        window.__poolHero.drop(vw*0.5, 42, 34, 0.55);
      }else if(currentScreen===1&&maxScreen===1&&window.__dirMap){
        window.__dirMap.drop(vw*0.5, vh-46, 34, 0.55);
      }
    }
  }
}
window.addEventListener('wheel',onWheel,{passive:false});

// ========== Touch Vertical Swipe (Non-Interfering With Float Drag / Bear Steering) ==========
let touchStart=null;
window.addEventListener('touchstart',e=>{
  if(!isHomeMode()||e.touches.length!==1||activeAnim){touchStart=null;return;}
  const t0=e.touches[0];
  if(currentScreen===0){
    if(e.target.closest('.float,.mini-ball,button,a')){touchStart=null;return;}
    touchStart={x:t0.clientX,y:t0.clientY,at:performance.now(),screen:0};
  }else if(currentScreen===1){
    // On directory, allow swipe from top band (up to cover) or bottom band (down to beach) without blocking water steering
    if((t0.clientY<Math.max(120,vh*0.22)||t0.clientY>vh-Math.max(120,vh*0.22))&&!e.target.closest('.map-island,.map-pill,.map-to-beach-btn')){
      touchStart={x:t0.clientX,y:t0.clientY,at:performance.now(),screen:1};
    }else{
      touchStart=null;
    }
  }else if(currentScreen===2){
    if(e.target.closest('#sand-pad,.sand-pad-shell,.beach-tool,button,a')){touchStart=null;return;}
    touchStart={x:t0.clientX,y:t0.clientY,at:performance.now(),screen:2};
  }
},{passive:true});

window.addEventListener('touchend',e=>{
  if(!touchStart||!isHomeMode()||activeAnim){touchStart=null;return;}
  const t1=e.changedTouches[0];
  if(!t1){touchStart=null;return;}
  const dx=t1.clientX-touchStart.x;
  const dy=t1.clientY-touchStart.y;
  const dt=performance.now()-touchStart.at;
  const scr=touchStart.screen;
  touchStart=null;
  if(dt>650||Math.abs(dy)<54||Math.abs(dy)<Math.abs(dx)*1.3)return;
  if(scr===0&&dy<0)go(1);
  else if(scr===1&&dy>0)go(0);
  else if(scr===1&&dy<0&&maxScreen>=2)go(2);
  else if(scr===2&&dy>0)go(1);
},{passive:true});

window.addEventListener('touchmove',e=>{
  if(postcard&&postcard.open) e.preventDefault();
},{passive:false});

// ========== Keyboard Full-Screen Navigation (Zero Conflict With Bear Arrow/WASD Controls) ==========
window.addEventListener('keydown',e=>{
  if(postcard&&postcard.open){
    if((e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='PageUp'||e.key==='PageDown'||e.key==='Home'||e.key==='End'||e.key===' ')&&!e.target?.closest('button,a,input,textarea')){
      e.preventDefault();
    }
    return;
  }
  if(!isHomeMode()||activeAnim)return;
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
  if(currentScreen===0){
    if(e.key==='ArrowDown'||e.key==='PageDown'||(e.key===' '&&!e.target.closest('button,a'))){
      e.preventDefault();
      go(1);
    }
  }else if(currentScreen===1){
    if(e.key==='PageUp'||e.key==='Home'){
      e.preventDefault();
      go(0);
    }else if((e.key==='PageDown'||e.key==='End')&&maxScreen>=2){
      e.preventDefault();
      go(2);
    }
  }else if(currentScreen===2){
    if(e.key==='ArrowUp'||e.key==='PageUp'){
      e.preventDefault();
      go(1);
    }else if(e.key==='Home'){
      e.preventDefault();
      go(0);
    }
  }
});

// ========== Scrollbar-Drag Guard & Resize / Back-Button Alignment ==========
window.addEventListener('scroll',()=>{
  if(!isHomeMode()||activeAnim)return;
  if(performance.now()-lastAnimEndAt<260)return;
  const y=window.scrollY;
  if(scrollCue)scrollCue.classList.toggle('is-hidden',y>70);
  clearTimeout(settleTimer);
  const stops=[0,dir.offsetTop||window.innerHeight];
  if(beach)stops.push(beach.offsetTop||stops[1]*2);
  let nearest=0, bestDist=Infinity;
  stops.forEach((sy,idx)=>{
    const d=Math.abs(y-sy);
    if(d<bestDist){bestDist=d;nearest=idx;}
  });
  if(bestDist>24){
    settleTimer=setTimeout(()=>{
      if(!isHomeMode()||activeAnim)return;
      const ny=window.scrollY;
      const nStops=[0,dir.offsetTop||window.innerHeight];
      if(beach)nStops.push(beach.offsetTop||nStops[1]*2);
      let tIdx=0, bd=Infinity;
      nStops.forEach((sy,idx)=>{const d=Math.abs(ny-sy);if(d<bd){bd=d;tIdx=idx;}});
      if(bd>20)go(tIdx,{quick:true});
    },220);
  }else{
    currentScreen=nearest;
  }
},{passive:true});

window.addEventListener('resize',()=>{
  resizeFX();
  if(!isHomeMode()||activeAnim)return;
  window.scrollTo({top:screenTop(currentScreen),behavior:'instant'});
});

window.addEventListener('poolreturn',e=>{
  cancelActiveTransition();
  clearTimeout(settleTimer);
  const restoredY=typeof e.detail?.y==='number'?e.detail.y:window.scrollY;
  currentScreen=detectScreen(restoredY);
  lastAnimEndAt=performance.now();
  window.scrollTo({top:screenTop(currentScreen),behavior:'instant'});
  if(scrollCue)scrollCue.classList.toggle('is-hidden',currentScreen>0);
  if(currentScreen===1){
    if(window.__poolHero)window.__poolHero.finishExit();
    dir.focus({preventScroll:true});
  }else if(currentScreen===2&&beach){
    if(window.__poolHero)window.__poolHero.finishExit();
    if(window.__beachScene)window.__beachScene.onEnter();
    beach.focus({preventScroll:true});
  }else{
    if(window.__dirMap)window.__dirMap.finishExit();
    if(window.__poolHero)window.__poolHero.resetIdle();
  }
});

window.__luVoyage={
  go,
  getScreen:()=>currentScreen,
  isTransitioning:()=>!!activeAnim
};
})();
