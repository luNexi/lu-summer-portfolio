(()=>{
'use strict';
const dir=document.getElementById('directory');
const stage=document.getElementById('map-stage');
const islandsHost=document.getElementById('map-islands');
const ballsHost=document.getElementById('map-balls');
const bearHost=document.getElementById('map-bear');
const popsHost=document.getElementById('map-pops');
const fxCanvas=document.getElementById('map-fx');
const scrollCue=document.getElementById('scroll-down');
const backBtn=document.getElementById('back-to-pool');
const scoreBtn=document.getElementById('map-score');
const scoreText=document.getElementById('map-score-text');
if(!dir||!stage||!islandsHost||!bearHost||!fxCanvas)return;

const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const range=(a,b)=>a+Math.random()*(b-a);
const normAngle=a=>{while(a>Math.PI)a-=Math.PI*2;while(a<-Math.PI)a+=Math.PI*2;return a;};

// Initialize dedicated live WebGL water surface for the Surfing Islands map (deferred until cover paints!)
const mapWater=makeWater(dir,{
  canvas:document.getElementById('map-surface'),
  flat:document.getElementById('map-ripples'),
  wideSrc:'assets/map-water.jpg?v=20261216r',
  tallSrc:'assets/map-water-tall.jpg?v=20261216r',
  sunlight:0.78,
  withTitle:false,
  defer:true
});
const fxCtx=fxCanvas.getContext('2d');

// 5 Crisp Standalone Hand-Painted Island PNG Sprites (no SVG sheet clipping!)
const byId=id=>projects.find(p=>p.id===id);
const stationDefs=[
  {
    id:'mobile', title:byId('mobile')?.title||'移动端设计', url:byId('mobile')?.url||'#/mobile',
    img:'assets/island-mobile.png', aspect:454/324, scale:1.0,
    lx:0.20, ly:0.25, dockL:[0.095, 0.11],
    px:0.28, py:0.20, dockP:[0.135, 0.08]
  },
  {
    id:'dataviz', title:byId('dataviz')?.title||'可视化设计', url:byId('dataviz')?.url||'#/dataviz',
    img:'assets/island-dataviz.png', aspect:446/335, scale:1.0,
    lx:0.61, ly:0.23, dockL:[-0.085, 0.12],
    px:0.73, py:0.28, dockP:[-0.14, 0.075]
  },
  {
    id:'web', title:(typeof siteEntry!=='undefined'?siteEntry.title:'Web设计'),
    url:(typeof siteEntry!=='undefined'&&siteEntry.url?siteEntry.url:'#/website'),
    isExternal:/^https?:\/\//i.test((typeof siteEntry!=='undefined'&&siteEntry.url)||''),
    img:'assets/island-web.png', aspect:962/776, scale:0.88,
    lx:0.84, ly:0.50, dockL:[-0.10, 0.05],
    px:0.75, py:0.56, dockP:[-0.15, 0.045]
  },
  {
    id:'other', title:byId('other')?.title||'设计杂集', url:byId('other')?.url||'#/other',
    img:'assets/island-other.png', aspect:513/314, scale:1.06,
    lx:0.635, ly:0.785, dockL:[-0.075, -0.105],
    px:0.52, py:0.825, dockP:[-0.045, -0.095]
  },
  {
    id:'business', title:byId('business')?.title||'B端设计', url:byId('business')?.url||'#/business',
    img:'assets/island-business.png', aspect:921/736, scale:1.04,
    lx:0.205, ly:0.76, dockL:[0.105, -0.09],
    px:0.26, py:0.59, dockP:[0.15, 0.04]
  }
];

// Build interactive island DOM buttons (stagger ordered top-to-bottom as bear dives in!)
const islandStaggers={mobile:0, dataviz:75, web:145, business:215, other:275};
const islands=stationDefs.map((def,idx)=>{
  const el=document.createElement('button');
  el.type='button';
  el.className='map-island';
  el.dataset.id=def.id;
  el.setAttribute('aria-label','划水前往'+def.title);
  const staggerMs=islandStaggers[def.id]??(idx*75);
  el.style.setProperty('--istagger',staggerMs+'ms');
  el.style.setProperty('--ibob',(4.6+idx*0.36)+'s');
  el.style.setProperty('--iphase',(-idx*0.95)+'s');
  el.innerHTML=`
    <span class="island-body">
      <span class="island-float">
        <img class="island-art" data-src="${def.img}" alt="${def.title}" draggable="false" decoding="async">
      </span>
      <span class="island-enter-btn" role="button" tabindex="-1">
        <span>进入查看</span>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>
      </span>
    </span>`;
  islandsHost.append(el);
  const st={
    ...def, el, enterBtn:el.querySelector('.island-enter-btn'),
    x:0, y:0, w:260, h:190, r:90, dockX:0, dockY:0,
    hover:false, ripplePhase:idx*1.3
  };
  el.addEventListener('pointerenter',()=>{
    st.hover=true;
    mapWater.drop(st.x,st.y+st.h*0.14,st.r*0.7,0.34);
  });
  el.addEventListener('pointerleave',()=>{st.hover=false;});
  el.addEventListener('click',e=>{
    e.stopPropagation();
    // Clicking the popped-up proximity CTA pill enters immediately!
    if(e.target.closest('.island-enter-btn')){
      navigateToStation(st);
      return;
    }
    dispatchBearTo(st);
  });
  return st;
});

// Build 5 live collectible mini pool balls scattered in open water corridors
const ballDefs=[
  {src:'assets/mini-ball-1.png', lx:0.425, ly:0.195, px:0.63, py:0.165},
  {src:'assets/mini-ball-2.png', lx:0.655, ly:0.485, px:0.75, py:0.432},
  {src:'assets/mini-ball-3.png', lx:0.895, ly:0.765, px:0.84, py:0.74},
  {src:'assets/mini-ball-4.png', lx:0.325, ly:0.705, px:0.14, py:0.762},
  {src:'assets/mini-ball-5.png', lx:0.105, ly:0.495, px:0.15, py:0.382}
];
const mapBalls=ballDefs.map((bd,i)=>{
  const el=document.createElement('div');
  el.className='map-ball';
  el.innerHTML=`<span class="mini-shadow"></span><span class="mini-halo"></span><img src="${bd.src}" alt="" draggable="false" loading="lazy" decoding="async">`;
  ballsHost.append(el);
  return {
    ...bd, el, x:0, y:0, vx:0, vy:0, size:42, r:21,
    angle:range(0,360), spin:range(-16,16),
    driftAng:range(0,Math.PI*2), driftTimer:range(1,3),
    collected:false, cooldown:0, phase:i*1.2
  };
});

// Build our live 7-layer animated Surfer Bear rig (with unique SVG IDs so zero collision with hero pool!)
function makeMapBearRig(){
  const rotWrap=document.createElement('div');
  rotWrap.className='bear-rot';
  const rig=document.createElement('div');
  rig.className='rig';
  const bounce=document.createElement('div');
  bounce.className='rig-bounce';

  const mkImg=(src,cls)=>{
    const img=new Image();img.decoding='async';img.src=src;img.alt='';img.draggable=false;img.className='layer '+cls;
    return img;
  };
  const L=(typeof siteEntry!=='undefined'&&siteEntry.layers)||{};
  const boardImg  = mkImg(L.board  ||'assets/bear-board.png',  'bear-board');
  const footLImg  = mkImg(L.footL  ||'assets/bear-foot-l.png', 'bear-foot-l');
  const footRImg  = mkImg(L.footR  ||'assets/bear-foot-r.png', 'bear-foot-r');
  const shortsImg = mkImg(L.shorts ||'assets/bear-shorts.png', 'bear-shorts');
  const pawLImg   = mkImg(L.pawL   ||'assets/bear-paw-l.png',  'bear-paw-l');
  const pawRImg   = mkImg(L.pawR   ||'assets/bear-paw-r.png',  'bear-paw-r');

  const headGrp=document.createElement('div');
  headGrp.className='bear-head-grp';
  const headImg=mkImg(L.head||'assets/bear-head.png','bear-head');

  const faceSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  faceSvg.setAttribute('viewBox','0 0 560 560');
  faceSvg.setAttribute('aria-hidden','true');
  faceSvg.setAttribute('class','layer bear-face');
  faceSvg.innerHTML=`
    <defs>
      <clipPath id="map-bear-lens-clip">
        <rect x="-68" y="-20" width="50" height="34" rx="13"/>
        <rect x="18" y="-20" width="50" height="34" rx="13"/>
      </clipPath>
      <radialGradient id="map-bear-gum-grad" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#ffdce8" stop-opacity="0.96"/>
        <stop offset="52%" stop-color="#ff8fb6" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="#f2578e" stop-opacity="0.92"/>
      </radialGradient>
    </defs>
    <g transform="translate(197.3 336.1) rotate(22.94)">
      <g class="mb-blush" opacity="0">
        <ellipse cx="-69" cy="36" rx="19" ry="13" fill="#ff6688" opacity="0.46"/>
        <ellipse cx="69" cy="36" rx="19" ry="13" fill="#ff6688" opacity="0.46"/>
      </g>
      <g clip-path="url(#map-bear-lens-clip)" opacity="0.82">
        <g class="mb-sheen" transform="translate(-140 0)">
          <polygon points="-24,-34 4,-34 -16,34 -44,34" fill="#fffdf6" opacity="0.72"/>
          <polygon points="10,-34 22,-34 2,34 -10,34" fill="#fffdf6" opacity="0.45"/>
        </g>
      </g>
      <g class="mb-mouth-chill" opacity="0">
        <ellipse cx="1" cy="54" rx="22" ry="17" fill="#fcebd8"/>
        <path d="M-15 44 Q-7.5 54 0 47 Q7.5 54 15 44" fill="none" stroke="#36324c" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g class="mb-mouth-o" opacity="0">
        <ellipse cx="1" cy="54" rx="22" ry="17" fill="#fcebd8"/>
        <ellipse cx="1" cy="51" rx="7.6" ry="8.4" fill="#e6677e" stroke="#36324c" stroke-width="4.4"/>
      </g>
      <g class="mb-bubble" transform="translate(1 56) scale(0)" opacity="0">
        <circle cx="0" cy="24" r="22" fill="url(#map-bear-gum-grad)" stroke="#3e3654" stroke-width="4.0"/>
        <path d="M-10 17 Q-6 10 3 10" fill="none" stroke="#fff9fc" stroke-width="4.4" stroke-linecap="round" opacity="0.92"/>
        <circle cx="-11" cy="24" r="2.6" fill="#fff9fc" opacity="0.88"/>
      </g>
      <g class="mb-pop" transform="translate(1 78)" opacity="0">
        <g stroke="#ff6c9f" stroke-width="5.2" stroke-linecap="round">
          <line x1="0" y1="-26" x2="0" y2="-44"/>
          <line x1="22" y1="-15" x2="36" y2="-25"/>
          <line x1="25" y1="10" x2="41" y2="16"/>
          <line x1="-22" y1="-15" x2="-36" y2="-25"/>
          <line x1="-25" y1="10" x2="-41" y2="16"/>
          <line x1="0" y1="26" x2="0" y2="42"/>
        </g>
      </g>
    </g>`;
  headGrp.append(headImg,faceSvg);

  const fxSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  fxSvg.setAttribute('viewBox','0 0 560 560');
  fxSvg.setAttribute('aria-hidden','true');
  fxSvg.setAttribute('class','layer bear-fx');
  fxSvg.innerHTML=`
    <g transform="translate(392 54)">
      <g class="mb-splash-l" opacity="0">
        <path d="M-26 10 Q-4 -8 22 4" fill="none" stroke="#fffef6" stroke-width="6.4" stroke-linecap="round"/>
        <circle cx="34" cy="-2" r="5.5" fill="#fffef6"/>
      </g>
    </g>
    <g transform="translate(496 196)">
      <g class="mb-splash-r" opacity="0">
        <path d="M-10 -28 Q10 -8 0 20" fill="none" stroke="#fffef6" stroke-width="6.4" stroke-linecap="round"/>
        <circle cx="16" cy="0" r="5.5" fill="#fffef6"/>
      </g>
    </g>
    <g transform="translate(122 216)">
      <g class="mb-note-1" opacity="0">
        <path d="M-4 14 L-4 -14 L15 -19 L15 8" fill="none" stroke="#3a3552" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-10" cy="15" rx="8.5" ry="6.2" transform="rotate(-22 -10 15)" fill="#3a3552"/>
        <ellipse cx="9" cy="10" rx="8.5" ry="6.2" transform="rotate(-22 9 10)" fill="#3a3552"/>
        <path d="M-4 14 L-4 -14 L15 -19 L15 8" fill="none" stroke="#ffe14d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-10" cy="15" rx="5.8" ry="4.0" transform="rotate(-22 -10 15)" fill="#ffe14d"/>
        <ellipse cx="9" cy="10" rx="5.8" ry="4.0" transform="rotate(-22 9 10)" fill="#ffe14d"/>
      </g>
    </g>
    <g transform="translate(166 168)">
      <g class="mb-note-2" opacity="0">
        <path d="M0 14 L0 -14 Q11 -13 13 -4" fill="none" stroke="#3a3552" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-6" cy="15" rx="8.2" ry="6.0" transform="rotate(-20 -6 15)" fill="#3a3552"/>
        <path d="M0 14 L0 -14 Q11 -13 13 -4" fill="none" stroke="#fff7dc" stroke-width="4.0" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-6" cy="15" rx="5.6" ry="3.8" transform="rotate(-20 -6 15)" fill="#fff7dc"/>
      </g>
    </g>`;

  bounce.append(boardImg,footLImg,footRImg,shortsImg,pawLImg,pawRImg,headGrp,fxSvg);
  rig.append(bounce);
  rotWrap.append(rig);
  bearHost.append(rotWrap);

  const qf=s=>faceSvg.querySelector(s), qx=s=>fxSvg.querySelector(s);
  const elBlush=qf('.mb-blush'), elSheen=qf('.mb-sheen');
  const elMouthCh=qf('.mb-mouth-chill'), elMouthO=qf('.mb-mouth-o');
  const elBubble=qf('.mb-bubble'), elPop=qf('.mb-pop');
  const elSplashL=qx('.mb-splash-l'), elSplashR=qx('.mb-splash-r');
  const elNote1=qx('.mb-note-1'), elNote2=qx('.mb-note-2');

  let kickPhase=0, paddlePhase=0, groovePhase=0;
  let kickAmp=0.45, paddleAmp=0.45, headAmp=0.55;
  let chillAmt=0, oAmt=0, blushAmt=0, noteVis=0;
  let idleT=0, bubbleActive=false, bubbleT=0, popT=0, bounceT=0;
  let sheenT=0, sheenWait=2.2, note1T=0, note2T=0.5;

  function triggerBounce(s=1){ bounceT=Math.max(bounceT,s); }
  function celebrateBubble(){
    bubbleActive=true; bubbleT=0.55; triggerBounce(1.2); sheenT=1;
  }
  function popNow(){
    if(!bubbleActive)return;
    bubbleActive=false; bubbleT=0; popT=1; triggerBounce(1.1);
  }

  function update(dt,speedRatio,isTurbo,tNow){
    const movingFast=speedRatio>0.18;
    if(movingFast){
      idleT=0;
      if(bubbleActive)popNow();
    }else{
      idleT+=dt;
      if(!bubbleActive&&idleT>3.2){
        bubbleActive=true; bubbleT=0; idleT=0;
      }
    }
    if(bubbleActive){
      bubbleT+=dt*0.48;
      if(bubbleT>=1)popNow();
    }

    const kickSpd   = isTurbo ? 16.5 : movingFast ? 12.0 : 4.2;
    const paddleSpd = isTurbo ? 13.0 : movingFast ? 9.2  : 3.0;
    const grooveSpd = isTurbo ? 8.2  : movingFast ? 6.2  : 3.6;
    kickPhase   += dt * kickSpd;
    paddlePhase += dt * paddleSpd;
    groovePhase += dt * grooveSpd;

    const k=1-Math.exp(-dt*10);
    kickAmp   = lerp(kickAmp,   isTurbo?1.2:movingFast?0.95:0.38, k);
    paddleAmp = lerp(paddleAmp, isTurbo?1.15:movingFast?0.95:0.25, k);
    headAmp   = lerp(headAmp,   movingFast?0.92:0.55, k);

    const sKL=Math.sin(kickPhase), sKR=Math.sin(kickPhase+Math.PI);
    footLImg.style.transform=`rotate(${(sKL*5.6*kickAmp).toFixed(2)}deg)`;
    footRImg.style.transform=`rotate(${(-sKR*5.6*kickAmp).toFixed(2)}deg)`;
    shortsImg.style.transform=`scale(${(1+Math.sin(groovePhase*.85)*.008).toFixed(4)})`;

    const sPL=Math.sin(paddlePhase), sPR=Math.sin(paddlePhase+Math.PI);
    pawLImg.style.transform=`rotate(${(sPL*7.0*paddleAmp).toFixed(2)}deg)`;
    pawRImg.style.transform=`rotate(${(-sPR*7.0*paddleAmp).toFixed(2)}deg)`;

    const hTilt=Math.sin(groovePhase)*3.8*headAmp+(popT>0?Math.sin(popT*Math.PI*3)*popT*4.2:0);
    headGrp.style.transform=`rotate(${hTilt.toFixed(2)}deg)`;

    chillAmt=lerp(chillAmt, (!movingFast&&!bubbleActive&&popT<=0.05)?0.75:0, 1-Math.exp(-dt*10));
    oAmt    =lerp(oAmt,     bubbleActive?1:0, 1-Math.exp(-dt*14));
    blushAmt=lerp(blushAmt, (isTurbo||popT>0.08)?1:movingFast?0.45:0, 1-Math.exp(-dt*9));
    elMouthCh.setAttribute('opacity',chillAmt.toFixed(3));
    elMouthO.setAttribute('opacity',oAmt.toFixed(3));
    elBlush.setAttribute('opacity',blushAmt.toFixed(3));

    if(bubbleActive&&bubbleT>0.02){
      const sc=0.16+Math.pow(clamp(bubbleT,0,1.05),0.82)*0.96;
      const sx=sc*(1+Math.sin(tNow*7.5)*0.035), sy=sc*(1-Math.sin(tNow*7.5)*0.035);
      elBubble.setAttribute('opacity',clamp(bubbleT*5,0,1).toFixed(3));
      elBubble.setAttribute('transform',`translate(1 56) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    }else elBubble.setAttribute('opacity','0');

    if(popT>0){
      popT=Math.max(0,popT-dt*2.4);
      const u=1-popT;
      elPop.setAttribute('opacity',Math.sin(popT*Math.PI).toFixed(3));
      elPop.setAttribute('transform',`translate(1 78) rotate(${(u*18).toFixed(1)}) scale(${(0.55+u*0.72).toFixed(3)})`);
    }else elPop.setAttribute('opacity','0');

    if(sheenT>0){
      sheenT=Math.max(0,sheenT-dt*1.5);
      elSheen.setAttribute('transform',`translate(${(-140+(1-sheenT)*290).toFixed(1)} 0)`);
    }else{
      elSheen.setAttribute('transform','translate(-150 0)');
      sheenWait-=dt;
      if(sheenWait<=0){sheenT=1;sheenWait=movingFast?range(1.6,2.5):range(3.0,5.0);}
    }

    const spPow=isTurbo?1.0:movingFast?0.82:0.15;
    const spL=Math.pow(Math.max(0,sKL),2)*spPow, spR=Math.pow(Math.max(0,sKR),2)*spPow;
    elSplashL.setAttribute('opacity',spL.toFixed(3));
    elSplashL.setAttribute('transform',`translate(${(spL*10).toFixed(1)} ${(-spL*12).toFixed(1)}) scale(${(0.84+spL*0.24).toFixed(3)})`);
    elSplashR.setAttribute('opacity',spR.toFixed(3));
    elSplashR.setAttribute('transform',`translate(${(spR*12).toFixed(1)} ${(spR*8).toFixed(1)}) scale(${(0.84+spR*0.24).toFixed(3)})`);

    noteVis=lerp(noteVis, movingFast?1:0.42, 1-Math.exp(-dt*5));
    const nRate=isTurbo?0.64:movingFast?0.50:0.30;
    note1T=(note1T+dt*nRate)%1; note2T=(note2T+dt*nRate)%1;
    elNote1.setAttribute('opacity',(Math.sin(note1T*Math.PI)*noteVis).toFixed(3));
    elNote1.setAttribute('transform',`translate(${(Math.sin(note1T*6.28)*10-note1T*14).toFixed(1)} ${(-note1T*44).toFixed(1)}) rotate(${(Math.sin(note1T*6.28)*10).toFixed(1)})`);
    elNote2.setAttribute('opacity',(Math.sin(note2T*Math.PI)*noteVis).toFixed(3));
    elNote2.setAttribute('transform',`translate(${(Math.cos(note2T*6.28)*10-note2T*10).toFixed(1)} ${(-note2T*40).toFixed(1)}) rotate(${(Math.cos(note2T*6.28)*10).toFixed(1)})`);

    if(bounceT>0){
      bounceT=Math.max(0,bounceT-dt*3.4);
      const b=Math.sin(bounceT*Math.PI*2)*bounceT*0.042;
      bounce.style.transform=`scale(${(1+b).toFixed(4)},${(1-b).toFixed(4)})`;
    }else if(bounce.style.transform) bounce.style.transform='';
  }
  return {update,triggerBounce,celebrateBubble};
}
const bearRig=makeMapBearRig();

// Game State
let hasSteered=false;
let W=0, H=0, dpr=1, t=0, last=0, frame=0, mapVisible=false, inited=false;
const bear={
  x:0, y:0, vx:0, vy:0,
  heading:Math.PI*0.75, // match the original cover sprite
  size:168, r:52,
  wakeTimer:0, foamTimer:0
};
let autoTarget=null;   // { island, arriving, arriveT, speed }
let steerTarget=null;  // { x, y } when holding pointer on open water
let nearIsland=null;   // closest island during manual surfing
let mapVoyage=null;    // { mode:'hold'|'enter'|'exit', elapsed, dur, sx, sy, tx, ty, startHeading, endHeading, arc, landSplash }
let topEdgePush=0;
let dirEnteredAt=0;
let revealTimers=[];
let collectedCount=0;
let navLock=false;
let rainbowMode=false;
let fiesta=null; // { elapsed, burstDone, bottleDone, ballStarts:[{b,sx,sy,ang}] }
let rainbowTimer=0, noteTrailTimer=0;
const rainbowTrail=[]; // { x, y, hx, hy, life, maxLife }
const keys={up:false,down:false,left:false,right:false};
const particles=[];    // { x, y, vx, vy, r, life, maxLife, color, ring, ribbon, note, star, rot, vrot }
const postcardDlg=document.getElementById('postcard-dialog');

// Hand-painted floating glass Message Bottle (surfaces on 5/5!)
const bottle={active:false, x:0, y:0, near:false, el:null};
{
  const btn=document.createElement('button');
  btn.type='button';
  btn.id='map-bottle';
  btn.className='map-bottle';
  btn.hidden=true;
  btn.setAttribute('aria-label','拆开夏日漂流瓶明信片');
  btn.innerHTML=`
    <span class="bottle-enter">
      <span class="bottle-halo" aria-hidden="true"></span>
      <span class="bottle-tip">拆开漂流瓶</span>
      <svg class="bottle-svg" viewBox="0 0 100 100" aria-hidden="true">
        <g transform="rotate(24 50 54)">
          <rect x="42" y="12" width="16" height="12" rx="4" fill="#df944f" stroke="#3a3854" stroke-width="3.6"/>
          <path d="M44 16 H56" stroke="#b56c2e" stroke-width="2" stroke-linecap="round"/>
          <path d="M40 23 H60 L58 34 C69 40 73 50 72 67 C71 80 63 87 50 87 C37 87 29 80 28 67 C27 50 31 40 42 34 Z" fill="rgba(196,247,255,0.86)" stroke="#3a3854" stroke-width="3.8" stroke-linejoin="round"/>
          <path d="M35 66 C35 76 41 81 50 81 C59 81 65 76 65 66 C56 69 44 63 35 66 Z" fill="rgba(78,214,248,0.45)"/>
          <g transform="rotate(-8 50 61)">
            <rect x="41" y="42" width="18" height="34" rx="5" fill="#fff7dd" stroke="#3a3854" stroke-width="3.0"/>
            <line x1="45" y1="49" x2="55" y2="49" stroke="#d9b98b" stroke-width="2.2" stroke-linecap="round"/>
            <line x1="45" y1="67" x2="53" y2="67" stroke="#d9b98b" stroke-width="2.2" stroke-linecap="round"/>
            <rect x="40" y="55" width="20" height="6.5" rx="2.5" fill="#ff7389" stroke="#3a3854" stroke-width="2.4"/>
            <circle cx="50" cy="58.2" r="3.4" fill="#ff5470" stroke="#3a3854" stroke-width="2"/>
          </g>
          <path d="M35 45 Q33 56 35 68" fill="none" stroke="#ffffff" stroke-width="3.8" stroke-linecap="round" opacity="0.92"/>
          <circle cx="37" cy="39" r="2.2" fill="#ffffff" opacity="0.95"/>
        </g>
        <path d="M81 18 L83 24 L89 26 L83 28 L81 34 L79 28 L73 26 L79 24 Z" fill="#ffe156" stroke="#3a3854" stroke-width="2.1" stroke-linejoin="round"/>
        <path d="M18 32 L19.4 36 L23.5 37.4 L19.4 38.8 L18 42.8 L16.6 38.8 L12.5 37.4 L16.6 36 Z" fill="#fffdf4" stroke="#3a3854" stroke-width="1.8" stroke-linejoin="round"/>
      </svg>
    </span>`;
  btn.addEventListener('pointerenter',()=>{
    if(bottle.active) mapWater.drop(bottle.x, bottle.y+10, 34, 0.42);
  });
  btn.addEventListener('click',e=>{
    e.stopPropagation();
    openPostcard();
  });
  stage.append(btn);
  bottle.el=btn;
}

function spawnPop(x,y,text,isWin=false){
  const el=document.createElement('span');
  el.className='map-pop'+(isWin?' is-win':'');
  el.textContent=text;
  el.style.left=x.toFixed(1)+'px';
  el.style.top=y.toFixed(1)+'px';
  popsHost.append(el);
  el.addEventListener('animationend',()=>el.remove(),{once:true});
}

function spawnSplash(x,y,count=10,palette=['#fffef6','#d8faff','#ffe366']){
  for(let i=0;i<count;i++){
    const a=Math.random()*Math.PI*2;
    const spd=range(45,155);
    particles.push({
      x,y, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd,
      r:range(3.2,7.2), life:range(0.38,0.75), maxLife:0.75,
      color:palette[i%palette.length], ring:false
    });
  }
  particles.push({x,y,vx:0,vy:0,r:16,life:0.55,maxLife:0.55,color:'#fffef6',ring:true});
}

function showSiteToast(){
  let toast=document.querySelector('.site-toast');
  if(!toast){toast=document.createElement('div');toast.className='site-toast';document.body.append(toast);}
  toast.textContent=((typeof siteEntry!=='undefined'&&siteEntry.title)||'Web设计')+' · 作品整理中';
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer=setTimeout(()=>toast.classList.remove('show'),2600);
}

function navigateToStation(st){
  if(navLock)return;
  if(st.isExternal){
    if(/^https?:\/\//i.test(st.url||'')){
      window.open(st.url,'_blank','noopener,noreferrer');
    }else{
      showSiteToast();
    }
    return;
  }
  navLock=true;
  if(!reduced.matches){
    mapWater.drop(st.x,st.y,st.r*0.95,0.9);
    spawnSplash(st.x,st.y,14,['#fffef6','#ccf8ff','#ffe566']);
  }
  // Trigger detail.js's exact hash router via a synthetic anchor click so scroll history is preserved!
  const a=document.createElement('a');
  a.href=st.url;
  a.hidden=true;
  dir.append(a);
  a.click();
  a.remove();
  setTimeout(()=>{navLock=false;},460);
}

function dispatchBearTo(st){
  mapVoyage=null;
  steerTarget=null;
  islands.forEach(is=>is.el.classList.remove('is-target','is-arrived'));
  st.el.classList.add('is-target');
  const dist=Math.hypot(st.dockX-bear.x,st.dockY-bear.y);
  // If already right next to the dock, quick cheerful splash and enter!
  if(dist<Math.max(76,bear.size*0.52)){
    autoTarget={island:st,arriving:true,arriveT:0.20,speed:540};
    st.el.classList.add('is-arrived');
    bearRig.triggerBounce(1.1);
    mapWater.drop(st.dockX,st.dockY,bear.size*0.55,0.85);
    spawnSplash(st.dockX,st.dockY,12,['#fffef6','#ffe566','#d9fbff']);
    return;
  }
  // Dynamic speed so trip feels brisk & lively (~0.65-0.88s) on any screen size!
  const speed=clamp(dist/0.76,420,760);
  autoTarget={island:st,arriving:false,arriveT:0,speed};
  bearRig.triggerBounce(0.95);
  mapWater.drop(bear.x,bear.y,bear.size*0.48,0.68);
}

function updateScoreHud(bump){
  if(!scoreText||!scoreBtn)return;
  const all=collectedCount>=mapBalls.length;
  scoreText.textContent=all
    ?(bottle.active?`彩球 ${collectedCount} / ${mapBalls.length} · 拆漂流瓶`:`彩球 ${collectedCount} / ${mapBalls.length} · 彩虹冲浪!`)
    :`彩球 ${collectedCount} / ${mapBalls.length}`;
  scoreBtn.classList.toggle('is-complete',all);
  if(bump){
    scoreBtn.classList.remove('is-bump');
    void scoreBtn.offsetWidth;
    scoreBtn.classList.add('is-bump');
  }
}

const escHtml=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');

function copyTextValue(text, btn){
  const done=()=>{
    const prev=btn.dataset.orig||btn.textContent;
    btn.dataset.orig=prev;
    btn.textContent='✓ 已复制';
    btn.classList.add('is-copied');
    clearTimeout(btn._t);
    btn._t=setTimeout(()=>{
      btn.textContent=prev;
      btn.classList.remove('is-copied');
    },1800);
  };
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(done).catch(()=>{
      const ta=document.createElement('textarea');
      ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
      document.body.append(ta);ta.select();
      try{document.execCommand('copy');}catch{}
      ta.remove();done();
    });
  }else{
    const ta=document.createElement('textarea');
    ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
    document.body.append(ta);ta.select();
    try{document.execCommand('copy');}catch{}
    ta.remove();done();
  }
}

function openPostcard(){
  if(!postcardDlg)return;
  const cfg=(typeof postcardConfig!=='undefined'&&postcardConfig)||{
    badge:'隐藏彩蛋 · 5/5 集齐纪念',
    title:'被你捞到啦！',
    greeting:'竟然耐心地把海面上的 5 颗彩球全都集齐了！这片夏日海域里藏着我对交互、动效和视觉细节的小执念，很高兴用这种方式和你打个招呼。',
    contacts:[
      {label:'微信', value:'Lu_Design'},
      {label:'邮箱', value:'hello@lu.design'}
    ]
  };
  const contactsHtml=(cfg.contacts||[]).map(c=>`
    <div class="postcard-contact">
      <div class="postcard-contact-info">
        <span class="postcard-contact-label">${escHtml(c.label)}</span>
        <span class="postcard-contact-val">${escHtml(c.value)}</span>
      </div>
      <button type="button" class="postcard-copy" data-copy="${escHtml(c.value)}">复制</button>
    </div>`).join('');

  postcardDlg.innerHTML=`
    <div class="postcard-card">
      <div class="postcard-stripe" aria-hidden="true"></div>
      <button type="button" class="postcard-close" aria-label="关闭明信片">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
      </button>
      <div class="postcard-body">
        <div class="postcard-head">
          <div class="postcard-avatar"><img src="assets/bear-avatar.png" alt="小熊头像" draggable="false"></div>
          <div class="postcard-meta">
            <span class="postcard-badge">${escHtml(cfg.badge)}</span>
            <h2 class="postcard-title">${escHtml(cfg.title)}</h2>
          </div>
        </div>
        <div class="postcard-note-wrap">
          <p class="postcard-note">${escHtml(cfg.greeting)}</p>
          <svg class="postcard-stamp" viewBox="0 0 116 116" aria-hidden="true">
            <circle cx="58" cy="58" r="51" fill="none" stroke="#ff5c77" stroke-width="3.2" stroke-dasharray="6 4"/>
            <circle cx="58" cy="58" r="42" fill="none" stroke="#ff5c77" stroke-width="2.2"/>
            <line x1="22" y1="45" x2="94" y2="45" stroke="#ff5c77" stroke-width="1.6" opacity="0.75"/>
            <line x1="22" y1="73" x2="94" y2="73" stroke="#ff5c77" stroke-width="1.6" opacity="0.75"/>
            <text x="58" y="38" text-anchor="middle" fill="#ff4d6a" font-size="11" font-weight="800" letter-spacing="2">冲浪群岛</text>
            <text x="58" y="65" text-anchor="middle" fill="#ff4d6a" font-size="19" font-weight="900" letter-spacing="1.5">夏日限定</text>
            <text x="58" y="88" text-anchor="middle" fill="#ff4d6a" font-size="12.5" font-weight="800" letter-spacing="1.5">5 / 5</text>
          </svg>
        </div>
        <div class="postcard-contacts">${contactsHtml}</div>
        <div class="postcard-actions">
          <button type="button" class="postcard-btn postcard-btn-secondary" data-action="replay">重新投放彩球</button>
          <button type="button" class="postcard-btn postcard-btn-primary" data-action="surf">继续彩虹冲浪</button>
        </div>
      </div>
    </div>`;

  postcardDlg.querySelector('.postcard-close').onclick=()=>postcardDlg.close();
  postcardDlg.querySelector('[data-action="surf"]').onclick=()=>postcardDlg.close();
  postcardDlg.querySelector('[data-action="replay"]').onclick=()=>{
    postcardDlg.close();
    resetBalls();
  };
  postcardDlg.querySelectorAll('.postcard-copy').forEach(btn=>{
    btn.addEventListener('click',()=>copyTextValue(btn.dataset.copy||'', btn));
  });
  let lockScrollY=dir.offsetTop;
  const blockWheel=e=>{if(!e.ctrlKey){e.preventDefault();e.stopImmediatePropagation();}};
  const blockTouch=e=>{e.preventDefault();e.stopImmediatePropagation();};
  const blockKeys=e=>{
    if((e.key==='ArrowUp'||e.key==='ArrowDown'||e.key==='PageUp'||e.key==='PageDown'||e.key==='Home'||e.key==='End'||e.key===' ')&&!e.target?.closest('button,a,input,textarea')){
      e.preventDefault();e.stopImmediatePropagation();
    }
  };
  const holdPos=()=>{
    if(postcardDlg.open && Math.abs(window.scrollY-lockScrollY)>1){
      window.scrollTo({top:lockScrollY,behavior:'instant'});
    }
  };

  postcardDlg.onclick=e=>{if(e.target===postcardDlg)postcardDlg.close();};
  postcardDlg.onclose=()=>{
    window.removeEventListener('wheel',blockWheel,true);
    window.removeEventListener('touchmove',blockTouch,true);
    window.removeEventListener('keydown',blockKeys,true);
    window.removeEventListener('scroll',holdPos,true);
    document.documentElement.classList.remove('postcard-open');
    document.documentElement.style.paddingRight='';
    if(!dir.hidden){
      window.scrollTo({top:dir.offsetTop,behavior:'instant'});
      dir.focus({preventScroll:true});
    }
  };

  if(bottle.active){
    mapWater.drop(bottle.x, bottle.y, 44, 0.72);
    spawnSplash(bottle.x, bottle.y, 12, ['#ffe156','#ff7b97','#68e8ff','#fffef6']);
  }
  keys.up=keys.down=keys.left=keys.right=false;
  holdingWater=false; steerTarget=null;
  if(!postcardDlg.open){
    const sbw=window.innerWidth-document.documentElement.clientWidth;
    lockScrollY=dir.offsetTop;
    document.documentElement.classList.add('postcard-open');
    if(sbw>0) document.documentElement.style.paddingRight=sbw+'px';
    window.scrollTo({top:lockScrollY,behavior:'instant'});
    window.addEventListener('wheel',blockWheel,{capture:true,passive:false});
    window.addEventListener('touchmove',blockTouch,{capture:true,passive:false});
    window.addEventListener('keydown',blockKeys,true);
    window.addEventListener('scroll',holdPos,true);
    postcardDlg.showModal();
  }
}

function pickBottleSpot(){
  const portrait=W/H<1.05;
  const candidates=portrait
    ? [[0.50,0.44],[0.50,0.68],[0.48,0.34],[0.36,0.48],[0.64,0.48]]
    : [[0.47,0.48],[0.42,0.42],[0.52,0.54],[0.44,0.58],[0.54,0.38],[0.38,0.50]];
  let best={x:W*0.48, y:H*0.48}, bestScore=-1e9;
  for(const [rx,ry] of candidates){
    const cx=rx*W, cy=ry*H;
    let minIsland=1e9;
    islands.forEach(st=>{
      const d=Math.hypot(cx-st.x, cy-(st.y+st.h*0.08))-st.r;
      if(d<minIsland)minIsland=d;
    });
    const dBear=Math.hypot(cx-bear.x, cy-bear.y);
    const score=Math.min(minIsland, 150)+Math.min(dBear, 220)*0.7;
    if(score>bestScore){bestScore=score;best={x:cx,y:cy};}
  }
  return best;
}

function surfaceBottle(){
  const spot=pickBottleSpot();
  bottle.active=true;
  bottle.near=false;
  bottle.x=spot.x; bottle.y=spot.y;
  if(bottle.el){
    bottle.el.style.setProperty('--bx',bottle.x.toFixed(1)+'px');
    bottle.el.style.setProperty('--by',bottle.y.toFixed(1)+'px');
    bottle.el.hidden=false;
    bottle.el.classList.remove('is-near');
  }
  mapWater.drop(bottle.x, bottle.y, 58, 1.05);
  spawnSplash(bottle.x, bottle.y, 18, ['#ffe156','#7bf2ff','#ff85a2','#fffef6']);
  particles.push({x:bottle.x,y:bottle.y,vx:0,vy:0,r:24,life:0.78,maxLife:0.78,color:'#ffe46b',ring:true});
  spawnPop(bottle.x, bottle.y-42, '漂流瓶浮出水面啦 ✦', true);
  updateScoreHud(true);
}

function triggerRainbowFiesta(){
  if(fiesta||rainbowMode)return;
  fiesta={
    elapsed:0, burstDone:false, bottleDone:false,
    ballStarts:mapBalls.map((b,idx)=>({
      b, sx:b.x, sy:b.y,
      ang:Math.atan2(b.y-bear.y, b.x-bear.x) || (idx*Math.PI*2/mapBalls.length),
      dist:Math.max(46, Math.hypot(b.x-bear.x, b.y-bear.y))
    }))
  };
  bearRig.triggerBounce(1.1);
  mapWater.drop(bear.x, bear.y, bear.size*0.7, 0.9);
}

function fireFiestaBurst(){
  rainbowMode=true;
  bearRig.triggerBounce(1.35);
  bearRig.celebrateBubble();
  mapWater.drop(bear.x, bear.y, bear.size*1.15, 1.55);
  spawnPop(bear.x, bear.y-bear.size*0.44, '彩虹冲浪模式开启 ✦', true);

  const confettiColors=['#ff6b8b','#ffd84d','#4ce0b3','#55ccff','#b993ff','#fffef6'];
  // 1. Tumbling summer confetti ribbons!
  for(let i=0;i<36;i++){
    const a=(i/36)*Math.PI*2+range(-0.14,0.14);
    const spd=range(115,310);
    particles.push({
      x:bear.x, y:bear.y, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd-range(10,55),
      r:range(5.5,9.5), life:range(0.85,1.45), maxLife:1.45,
      color:confettiColors[i%confettiColors.length],
      ribbon:true, rot:range(0,6.28), vrot:range(-9,9)
    });
  }
  // 2. Floating golden musical notes (♪ ♫)!
  for(let i=0;i<10;i++){
    const a=range(0,Math.PI*2);
    const spd=range(65,165);
    particles.push({
      x:bear.x+Math.cos(a)*16, y:bear.y+Math.sin(a)*16,
      vx:Math.cos(a)*spd*0.7, vy:Math.sin(a)*spd*0.65-range(45,95),
      r:range(18,24), life:range(1.05,1.6), maxLife:1.6,
      color:i%2===0?'#ffe14d':'#fff7d6',
      note:i%2===0?'♪':'♫', rot:range(-0.25,0.25), vrot:range(-1.1,1.1)
    });
  }
  // 3. Crisp 4-point sunlight sparkles + twin shockwave rings!
  for(let i=0;i<14;i++){
    const a=range(0,Math.PI*2), spd=range(85,220);
    particles.push({
      x:bear.x, y:bear.y, vx:Math.cos(a)*spd, vy:Math.sin(a)*spd,
      r:range(6.5,11), life:range(0.65,1.15), maxLife:1.15,
      color:i%2===0?'#fffef6':'#ffe45e', star:true, rot:0, vrot:range(-4,4)
    });
  }
  particles.push({x:bear.x,y:bear.y,vx:0,vy:0,r:24,life:0.78,maxLife:0.78,color:'#fffef8',ring:true});
  particles.push({x:bear.x,y:bear.y,vx:0,vy:0,r:10,life:0.92,maxLife:0.92,color:'#ffe45e',ring:true});

  // 4. All 5 islands cheer together in a joyful staggered wave!
  islands.forEach((st,idx)=>{
    setTimeout(()=>{
      if(dir.hidden)return;
      st.el.classList.remove('is-party-cheer');
      void st.el.offsetWidth;
      st.el.classList.add('is-party-cheer');
      mapWater.drop(st.x, st.y+st.h*0.14, st.r*0.85, 0.56);
      for(let k=0;k<5;k++){
        const a=range(-Math.PI,0), spd=range(60,130);
        particles.push({
          x:st.x+range(-st.w*0.25,st.w*0.25), y:st.y-st.h*0.1,
          vx:Math.cos(a)*spd, vy:Math.sin(a)*spd-20,
          r:range(5.5,8.5), life:range(0.65,1.0), maxLife:1.0,
          color:confettiColors[(idx+k)%confettiColors.length], star:true, rot:0, vrot:3
        });
      }
      setTimeout(()=>st.el.classList.remove('is-party-cheer'),760);
    }, idx*65);
  });

  // 5. Release the 5 balls outward in a celebratory star burst!
  mapBalls.forEach((b,idx)=>{
    const a=(idx/mapBalls.length)*Math.PI*2-Math.PI/2;
    b.vx=Math.cos(a)*265; b.vy=Math.sin(a)*265;
    b.spin=range(-180,180); b.cooldown=0.6;
  });
  updateScoreHud(true);
}

function resetBalls(){
  collectedCount=0;
  rainbowMode=false;
  fiesta=null;
  rainbowTrail.length=0;
  bottle.active=false; bottle.near=false;
  if(bottle.el) bottle.el.hidden=true;
  islands.forEach(st=>st.el.classList.remove('is-party-cheer'));
  const portrait=W/H<1.05;
  mapBalls.forEach(b=>{
    b.collected=false; b.cooldown=0;
    b.el.classList.remove('is-collected');
    b.x=(portrait?b.px:b.lx)*W;
    b.y=(portrait?b.py:b.ly)*H;
    b.vx=range(-25,25); b.vy=range(-25,25);
    mapWater.drop(b.x,b.y,b.size*0.6,0.45);
    spawnSplash(b.x,b.y,6,['#fffef6','#d8faff']);
  });
  updateScoreHud(true);
}
if(scoreBtn){
  scoreBtn.addEventListener('click',e=>{
    e.stopPropagation();
    if(bottle.active){openPostcard();return;}
    if(collectedCount>0)resetBalls();
    else spawnPop(bear.x,bear.y-bear.size*0.42,'开着小熊撞彩球吧!');
  });
}

// Keep an open channel between the islands at each viewport size
function layout(){
  const rect=dir.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const prevW=W, prevH=H;
  W=rect.width; H=rect.height;
  dpr=Math.min(devicePixelRatio||1,2);
  fxCanvas.width=Math.round(W*dpr);
  fxCanvas.height=Math.round(H*dpr);
  mapWater.resize(W,H);
  mapWater.draw(0,t);

  const portrait=W/H<1.05;
  const reflow=prevW>0 && (prevW/prevH<1.05)!==portrait;
  const baseIslandW=portrait
    ? Math.min(W*0.335,H*0.185,220)
    : Math.min(W*0.192,H*0.305,270);

  islands.forEach(st=>{
    st.w=baseIslandW*st.scale;
    st.h=st.w/st.aspect;
    st.r=Math.min(st.w,st.h)*0.40;
    st.x=(portrait?st.px:st.lx)*W;
    st.y=(portrait?st.py:st.ly)*H;
    const dk=portrait?st.dockP:st.dockL;
    st.dockX=clamp(st.x+dk[0]*W, 70, W-70);
    st.dockY=clamp(st.y+dk[1]*H, 80, H-85);
    st.el.style.setProperty('--iw',st.w.toFixed(1)+'px');
    st.el.style.setProperty('--ix',st.x.toFixed(1)+'px');
    st.el.style.setProperty('--iy',st.y.toFixed(1)+'px');
  });

  bear.size=portrait
    ? Math.min(W*0.220,H*0.115,148)
    : Math.min(W*0.118,H*0.204,174);
  bear.r=bear.size*0.30;
  bearHost.style.setProperty('--bear-size',bear.size.toFixed(1)+'px');

  const bSize=clamp(Math.min(W,H)*(portrait?0.068:0.056),34,50);
  mapBalls.forEach(b=>{
    b.size=bSize; b.r=bSize*0.46;
    b.el.style.setProperty('--bsize',bSize.toFixed(1)+'px');
    if(!inited||reflow){
      b.x=(portrait?b.px:b.lx)*W;
      b.y=(portrait?b.py:b.ly)*H;
    }else if(prevW>0&&prevH>0){
      b.x=clamp(b.x/prevW*W, b.r+14, W-b.r-14);
      b.y=clamp(b.y/prevH*H, b.r+54, H-b.r-58);
    }
  });

  if(!inited || !hasSteered || reflow){
    bear.x=(portrait?0.438:0.387)*W;
    bear.y=(portrait?0.397:0.49)*H;
    inited=true;
  }else if(prevW>0&&prevH>0){
    bear.x=clamp(bear.x/prevW*W, bear.r+20, W-bear.r-20);
    bear.y=clamp(bear.y/prevH*H, bear.r+60, H-bear.r-65);
  }
  if(bottle.active && prevW>0 && prevH>0){
    bottle.x=clamp(bottle.x/prevW*W, 64, W-64);
    bottle.y=clamp(bottle.y/prevH*H, 80, H-84);
    if(bottle.el){
      bottle.el.style.setProperty('--bx',bottle.x.toFixed(1)+'px');
      bottle.el.style.setProperty('--by',bottle.y.toFixed(1)+'px');
    }
  }
  paintDOM();
}

function paintDOM(){
  // Surfboard sprite nose points bottom-left (+135deg), so CSS rotate = headingDeg - 135deg!
  const rotDeg=(bear.heading*180/Math.PI)-135;
  const bobY=Math.sin(t*2.4)*2.6;
  bearHost.style.transform=`translate3d(${(bear.x-bear.size/2).toFixed(1)}px,${(bear.y-bear.size/2+bobY).toFixed(1)}px,0)`;
  bearHost.style.setProperty('--bear-angle',rotDeg.toFixed(2)+'deg');

  mapBalls.forEach(b=>{
    const by=Math.sin(t*2.2+b.phase)*2.2;
    b.el.style.transform=`translate3d(${(b.x-b.size/2).toFixed(1)}px,${(b.y-b.size/2+by).toFixed(1)}px,0)`;
    b.el.style.setProperty('--bangle',b.angle.toFixed(1)+'deg');
  });
}

// Draw glowing docking ripples, wake foam & celebratory bursts on #map-fx!
function drawFX(){
  fxCtx.save();
  fxCtx.setTransform(dpr,0,0,dpr,0,0);
  fxCtx.clearRect(0,0,W,H);

  // A few tapered water glints follow the board (hidden whenever directory bear is hidden!).
  if(bearHost.style.visibility!=='hidden'){
    fxCtx.save();
    fxCtx.translate(bear.x,bear.y);
    fxCtx.rotate(bear.heading);
    fxCtx.scale(bear.size,bear.size);
    fxCtx.fillStyle='rgba(255,255,250,.94)';
    for(const side of [1,-1]){
      const drift=.014*Math.sin(t*2.8+side);
      fxCtx.save();
      fxCtx.scale(1,side);
      fxCtx.translate(0,drift);
      fxCtx.beginPath();
      fxCtx.moveTo(.21,.242);
      fxCtx.quadraticCurveTo(.38,.22,.53,.132);
      fxCtx.quadraticCurveTo(.43,.214,.21,.242);
      fxCtx.moveTo(-.42,.20);
      fxCtx.quadraticCurveTo(-.73,.16,-.76,.29);
      fxCtx.quadraticCurveTo(-.66,.20,-.42,.20);
      fxCtx.moveTo(-.54,.162);
      fxCtx.quadraticCurveTo(-.76,.13,-.83,.19);
      fxCtx.quadraticCurveTo(-.74,.16,-.54,.162);
      fxCtx.fill();
      fxCtx.restore();
    }
    fxCtx.restore();
  }

  // 1. Concentric glowing water rings around hovered / targeted / nearby islands
  islands.forEach(st=>{
    const active=st.hover||(autoTarget&&autoTarget.island===st)||nearIsland===st;
    if(!active)return;
    const baseRx=st.w*0.54, baseRy=st.h*0.42;
    const cy=st.y+st.h*0.16;
    for(let k=0;k<2;k++){
      const p=((t*0.75+k*0.5)%1);
      const scale=0.92+p*0.28;
      const alpha=(1-p)*0.72;
      fxCtx.save();
      fxCtx.strokeStyle=`rgba(255,254,246,${(alpha*0.8).toFixed(3)})`;
      fxCtx.lineWidth=k===0?3.8:2.6;

      fxCtx.beginPath();
      fxCtx.ellipse(st.x,cy,baseRx*scale,baseRy*scale,0,0,Math.PI*2);
      fxCtx.stroke();
      fxCtx.restore();
    }
  });

  // 2. Pointer-hold target beacon on open water
  if(steerTarget){
    const pulse=(t*1.6)%1;
    fxCtx.save();
    fxCtx.strokeStyle=`rgba(255,254,246,${((1-pulse)*0.85).toFixed(3)})`;
    fxCtx.lineWidth=3;
    fxCtx.beginPath();
    fxCtx.arc(steerTarget.x,steerTarget.y,10+pulse*26,0,Math.PI*2);
    fxCtx.stroke();
    fxCtx.fillStyle='rgba(255,254,246,.85)';
    fxCtx.beginPath();
    fxCtx.arc(steerTarget.x,steerTarget.y,4.2,0,Math.PI*2);
    fxCtx.fill();
    fxCtx.restore();
  }

  // 3. Hand-painted 5-stripe Rainbow Surf Wake (unlocked in Rainbow Fiesta mode!)
  if(rainbowTrail.length>=2){
    const bands=[
      {color:'#ff6f8c', off:-21},
      {color:'#ffb547', off:-10.5},
      {color:'#ffe95a', off:0},
      {color:'#4ae2b5', off:10.5},
      {color:'#5cc8ff', off:21}
    ];
    for(const band of bands){
      for(let i=1;i<rainbowTrail.length;i++){
        const a=rainbowTrail[i-1], b=rainbowTrail[i];
        const u=clamp(b.life/b.maxLife,0,1);
        if(u<=0.02)continue;
        const pxA=-a.hy*band.off*(0.42+0.58*u), pyA=a.hx*band.off*(0.42+0.58*u);
        const pxB=-b.hy*band.off*(0.42+0.58*u), pyB=b.hx*band.off*(0.42+0.58*u);
        fxCtx.save();
        fxCtx.strokeStyle=band.color;
        fxCtx.globalAlpha=u*0.86;
        fxCtx.lineWidth=4.6+u*5.4;
        fxCtx.lineCap='round';
        fxCtx.beginPath();
        fxCtx.moveTo(a.x+pxA, a.y+pyA);
        fxCtx.lineTo(b.x+pxB, b.y+pyB);
        fxCtx.stroke();
        fxCtx.restore();
      }
    }
  }

  // 4. Foamy white V-wake bubbles, confetti ribbons, golden notes & celebratory stars
  for(const p of particles){
    const u=clamp(p.life/p.maxLife,0,1);
    fxCtx.save();
    if(p.ring){
      const rr=p.r+(1-u)*46;
      fxCtx.strokeStyle=p.color;
      fxCtx.globalAlpha=u*0.84;
      fxCtx.lineWidth=3.6;
      fxCtx.beginPath();
      fxCtx.arc(p.x,p.y,rr,0,Math.PI*2);
      fxCtx.stroke();
    }else if(p.ribbon){
      fxCtx.translate(p.x,p.y);
      fxCtx.rotate(p.rot||0);
      fxCtx.globalAlpha=clamp(u*1.3,0,1)*0.94;
      const rw=p.r*1.5, rh=p.r*(0.42+0.42*Math.abs(Math.cos((p.rot||0)*2)));
      fxCtx.fillStyle=p.color;
      fxCtx.strokeStyle='#3a3854';
      fxCtx.lineWidth=1.5;
      fxCtx.beginPath();
      if(fxCtx.roundRect)fxCtx.roundRect(-rw*0.5,-rh*0.5,rw,rh,2.2);
      else fxCtx.rect(-rw*0.5,-rh*0.5,rw,rh);
      fxCtx.fill();
      fxCtx.stroke();
    }else if(p.note){
      fxCtx.translate(p.x,p.y);
      fxCtx.rotate(p.rot||0);
      fxCtx.globalAlpha=clamp(u*1.4,0,1);
      fxCtx.font=`900 ${Math.round(p.r)}px system-ui,sans-serif`;
      fxCtx.textAlign='center';
      fxCtx.textBaseline='middle';
      fxCtx.lineWidth=4.2;
      fxCtx.lineJoin='round';
      fxCtx.strokeStyle='#3a3854';
      fxCtx.strokeText(p.note,0,0);
      fxCtx.fillStyle=p.color;
      fxCtx.fillText(p.note,0,0);
    }else if(p.star){
      fxCtx.translate(p.x,p.y);
      fxCtx.rotate(p.rot||0);
      fxCtx.globalAlpha=u*0.95;
      const rad=p.r*(0.45+0.65*u), ir=rad*0.32;
      fxCtx.fillStyle=p.color;
      fxCtx.strokeStyle='#3a3854';
      fxCtx.lineWidth=1.4;
      fxCtx.beginPath();
      for(let k=0;k<8;k++){
        const ang=k*Math.PI/4, rr=k%2===0?rad:ir;
        const sx=Math.cos(ang)*rr, sy=Math.sin(ang)*rr;
        if(k===0)fxCtx.moveTo(sx,sy);else fxCtx.lineTo(sx,sy);
      }
      fxCtx.closePath();
      fxCtx.fill();
      fxCtx.stroke();
    }else{
      fxCtx.fillStyle=p.color;
      fxCtx.globalAlpha=u*0.88;
      fxCtx.beginPath();
      fxCtx.arc(p.x,p.y,p.r*(0.45+u*0.65),0,Math.PI*2);
      fxCtx.fill();
    }
    fxCtx.restore();
  }
  fxCtx.restore();
}

// Main 60fps Game Loop (Bear Steering + Physics + Ball Collection + WebGL Water!)
function updateGame(dt){
  let isTurbo=rainbowMode;
  const baseMaxSpd=clamp(Math.min(W,H)*0.56,310,470);
  const maxSpd=rainbowMode?baseMaxSpd*1.24:baseMaxSpd;

  if(mapVoyage){
    if(mapVoyage.mode==='hold'){
      bear.x=mapVoyage.sx; bear.y=mapVoyage.sy;
      bear.vx=0; bear.vy=0;
      bear.heading=mapVoyage.startHeading;
    }else if(mapVoyage.mode==='enter'){
      mapVoyage.elapsed+=dt;
      const p=clamp(mapVoyage.elapsed/mapVoyage.dur,0,1);
      const ease=1-Math.pow(1-p,3);
      const prevX=bear.x, prevY=bear.y;
      bear.x=lerp(mapVoyage.sx,mapVoyage.tx,ease)+Math.sin(p*Math.PI)*mapVoyage.arc;
      bear.y=lerp(mapVoyage.sy,mapVoyage.ty,ease);
      bear.vx=(bear.x-prevX)/Math.max(dt,0.016);
      bear.vy=(bear.y-prevY)/Math.max(dt,0.016);
      isTurbo=p<0.68;
      if(p<0.24){
        // Hold exact straight-DOWN (+90deg) while crossing the top ocean seam!
        bear.heading=Math.PI/2;
      }else if(p<0.58){
        const moveAng=Math.atan2(bear.vy,bear.vx);
        if(Math.hypot(bear.vx,bear.vy)>20){
          bear.heading=normAngle(bear.heading+normAngle(moveAng-bear.heading)*clamp(dt*11,0,1));
        }
      }else{
        const carveT=clamp((p-0.58)/0.42,0,1);
        const targetAng=normAngle(mapVoyage.startHeading+normAngle(mapVoyage.endHeading-mapVoyage.startHeading)*carveT);
        bear.heading=normAngle(bear.heading+normAngle(targetAng-bear.heading)*clamp(dt*12,0,1));
      }
      if(!mapVoyage.landSplash && p>=0.84){
        mapVoyage.landSplash=true;
        bearRig.triggerBounce(1.12);
        mapWater.drop(bear.x,bear.y,bear.size*0.58,0.92);
        spawnSplash(bear.x,bear.y,12,['#fffef6','#d8faff','#ffe366']);
      }
      if(p>=1){
        bear.vx=0; bear.vy=0;
        bear.heading=mapVoyage.endHeading;
        mapVoyage=null;
      }
    }else if(mapVoyage.mode==='exit'){
      mapVoyage.elapsed+=dt;
      const p=clamp(mapVoyage.elapsed/mapVoyage.dur,0,1);
      const dive=p*p*(1.75-0.75*p);
      const prevX=bear.x, prevY=bear.y;
      bear.x=lerp(mapVoyage.sx,mapVoyage.tx,p);
      bear.y=lerp(mapVoyage.sy,mapVoyage.ty,dive);
      bear.vx=(bear.x-prevX)/Math.max(dt,0.016);
      bear.vy=(bear.y-prevY)/Math.max(dt,0.016);
      isTurbo=true;
      bear.heading=normAngle(bear.heading+normAngle(mapVoyage.endHeading-bear.heading)*clamp(dt*15,0,1));
      // Atomic 1-bear handoff: the EXACT frame directory bear clears the top seam, hide it & launch cover bear!
      if(!mapVoyage.handoffFired && (bear.y<=-bear.size*0.50 || p>=1)){
        mapVoyage.handoffFired=true;
        bearHost.style.visibility='hidden';
        if(mapVoyage.onBearCleared) mapVoyage.onBearCleared();
      }
      if(p>=1){
        bear.vx=0; bear.vy=0;
        mapVoyage=null;
      }
    }
  }else if(autoTarget){
    hasSteered=true;
    const st=autoTarget.island;
    if(autoTarget.arriving){
      autoTarget.arriveT-=dt;
      bear.vx*=Math.exp(-8*dt);
      bear.vy*=Math.exp(-8*dt);
      bear.x+=bear.vx*dt; bear.y+=bear.vy*dt;
      if(autoTarget.arriveT<=0){
        const dest=st;
        autoTarget=null;
        dest.el.classList.remove('is-target','is-arrived');
        navigateToStation(dest);
      }
    }else{
      isTurbo=true;
      const dx=st.dockX-bear.x, dy=st.dockY-bear.y;
      const dist=Math.hypot(dx,dy);
      if(dist<26){
        autoTarget.arriving=true;
        autoTarget.arriveT=0.22;
        st.el.classList.add('is-arrived');
        bearRig.triggerBounce(1.15);
        mapWater.drop(st.dockX,st.dockY,bear.size*0.58,0.92);
        spawnSplash(st.dockX,st.dockY,14,['#fffef6','#ffe566','#d9fbff']);
      }else{
        const desiredHeading=Math.atan2(dy,dx);
        const diff=normAngle(desiredHeading-bear.heading);
        bear.heading=normAngle(bear.heading+diff*clamp(dt*11.5,0,1));
        const spd=Math.min(autoTarget.speed, dist*6.5+110);
        const nx=dx/dist, ny=dy/dist;
        bear.vx=lerp(bear.vx,nx*spd,1-Math.exp(-dt*10));
        bear.vy=lerp(bear.vy,ny*spd,1-Math.exp(-dt*10));
        bear.x+=bear.vx*dt; bear.y+=bear.vy*dt;
      }
    }
  }else{
    // Manual controls: WASD / Arrow Keys OR Press-and-Hold on water!
    let ix=(keys.right?1:0)-(keys.left?1:0);
    let iy=(keys.down?1:0)-(keys.up?1:0);
    if(ix!==0||iy!==0){
      hasSteered=true;
      steerTarget=null;
      const mag=Math.hypot(ix,iy);
      ix/=mag; iy/=mag;
      const desired=Math.atan2(iy,ix);
      bear.heading=normAngle(bear.heading+normAngle(desired-bear.heading)*clamp(dt*9.5,0,1));
      bear.vx=lerp(bear.vx,ix*maxSpd,1-Math.exp(-dt*7.5));
      bear.vy=lerp(bear.vy,iy*maxSpd,1-Math.exp(-dt*7.5));
    }else if(steerTarget){
      const dx=steerTarget.x-bear.x, dy=steerTarget.y-bear.y;
      const dist=Math.hypot(dx,dy);
      if(dist>18){
        const desired=Math.atan2(dy,dx);
        bear.heading=normAngle(bear.heading+normAngle(desired-bear.heading)*clamp(dt*10,0,1));
        const spd=clamp(dist*3.2,110,maxSpd*1.08);
        bear.vx=lerp(bear.vx,(dx/dist)*spd,1-Math.exp(-dt*8));
        bear.vy=lerp(bear.vy,(dy/dist)*spd,1-Math.exp(-dt*8));
      }else{
        bear.vx*=Math.exp(-6*dt); bear.vy*=Math.exp(-6*dt);
      }
    }else{
      const drag=Math.exp(-3.4*dt);
      bear.vx*=drag; bear.vy*=drag;
      if(Math.hypot(bear.vx,bear.vy)<4){bear.vx=0;bear.vy=0;}
    }

    bear.x+=bear.vx*dt;
    bear.y+=bear.vy*dt;

    // Soft bounce off edges; deliberate steady push straight UP at the very top rim returns to Cover!
    const padX=bear.r+16, padTop=bear.r+22, padBot=bear.r+62;
    if(bear.x<padX){bear.x=padX;bear.vx=Math.abs(bear.vx)*0.45;}
    if(bear.x>W-padX){bear.x=W-padX;bear.vx=-Math.abs(bear.vx)*0.45;}
    if(bear.y>H-padBot){bear.y=H-padBot;bear.vy=-Math.abs(bear.vy)*0.45;}
    const canExitUp=!fiesta && !(postcardDlg&&postcardDlg.open) && (performance.now()-dirEnteredAt>1200) && window.__luVoyage && !window.__luVoyage.isTransitioning();
    const pushingKeyUp=keys.up && !keys.down && !keys.left && !keys.right;
    const pushingRimUp=holdingWater && steerTarget && steerTarget.y<40;
    if(canExitUp && bear.y<=padTop+5 && (pushingKeyUp||pushingRimUp)){
      bear.y=Math.max(padTop-8,bear.y);
      topEdgePush+=dt;
      if(topEdgePush>=0.42){
        topEdgePush=0;
        keys.up=keys.down=keys.left=keys.right=false;
        holdingWater=false; steerTarget=null;
        window.__luVoyage.go(0);
        return;
      }
    }else{
      topEdgePush=0;
      if(bear.y<padTop){bear.y=padTop;bear.vy=Math.abs(bear.vy)*0.45;}
    }

    // Gentle shoreline push-out around island interiors so bear glides around islands cleanly!
    islands.forEach(st=>{
      const dx=bear.x-st.x, dy=bear.y-(st.y+st.h*0.08);
      const minD=st.r*0.76+bear.r*0.72;
      const d=Math.hypot(dx,dy);
      if(d<minD&&d>0.01){
        const nx=dx/d, ny=dy/d;
        bear.x=st.x+nx*minD;
        bear.y=(st.y+st.h*0.08)+ny*minD;
        const vn=bear.vx*nx+bear.vy*ny;
        if(vn<0){bear.vx-=nx*vn*1.2;bear.vy-=ny*vn*1.2;}
      }
    });
  }

  // Compute bear speed & emit realistic trailing white V-wake foam + WebGL water ripples behind kicking feet!
  const speed=Math.hypot(bear.vx,bear.vy);
  const speedRatio=clamp(speed/maxSpd,0,1.4);
  const tailX=bear.x-Math.cos(bear.heading)*bear.size*0.34;
  const tailY=bear.y-Math.sin(bear.heading)*bear.size*0.34;

  bear.wakeTimer-=dt*(1+speedRatio*4.2);
  if(bear.wakeTimer<=0){
    mapWater.drop(tailX,tailY,bear.size*(0.24+speedRatio*0.14),clamp(0.18+speedRatio*0.48,0.18,0.72));
    bear.wakeTimer=speedRatio>0.2?0.16:range(1.1,1.8);
  }
  if(speedRatio>0.18){
    bear.foamTimer-=dt*(1+speedRatio*2.8);
    if(bear.foamTimer<=0){
      const perpX=-Math.sin(bear.heading), perpY=Math.cos(bear.heading);
      for(const side of [-1,1]){
        const spread=range(5,18)*side;
        particles.push({
          x:tailX+perpX*spread, y:tailY+perpY*spread,
          vx:-Math.cos(bear.heading)*range(18,48)+perpX*side*range(12,32),
          vy:-Math.sin(bear.heading)*range(18,48)+perpY*side*range(12,32),
          r:range(3.4,7.4), life:range(0.36,0.68), maxLife:0.68,
          color:Math.random()<0.72?'#fffef8':'#d9fbff', ring:false
        });
      }
      bear.foamTimer=0.055;
    }
  }

  // Rainbow Fiesta mode: silky 5-color surf wake + sparkling stars & floating music notes!
  if(rainbowMode && speedRatio>0.12 && (!mapVoyage||mapVoyage.mode!=='hold')){
    rainbowTimer-=dt;
    if(rainbowTimer<=0){
      rainbowTrail.push({
        x:tailX, y:tailY,
        hx:Math.cos(bear.heading), hy:Math.sin(bear.heading),
        life:1.05, maxLife:1.05
      });
      if(rainbowTrail.length>48) rainbowTrail.shift();
      rainbowTimer=0.022;
    }
    noteTrailTimer-=dt*(0.7+speedRatio);
    if(noteTrailTimer<=0){
      const isNote=Math.random()<0.34;
      particles.push(isNote?{
        x:tailX+range(-16,16), y:tailY+range(-14,14),
        vx:range(-22,22), vy:range(-58,-28),
        r:range(15,20), life:0.95, maxLife:0.95,
        color:Math.random()<0.55?'#ffe14d':'#fff7d6',
        note:Math.random()<0.5?'♪':'♫', rot:range(-0.2,0.2), vrot:range(-0.9,0.9)
      }:{
        x:tailX+range(-20,20), y:tailY+range(-18,18),
        vx:range(-30,30), vy:range(-36,12),
        r:range(5.5,9), life:0.72, maxLife:0.72,
        color:['#fffef6','#ffe45e','#ff8ca8','#7df2ff'][Math.floor(Math.random()*4)],
        star:true, rot:0, vrot:range(-4,4)
      });
      noteTrailTimer=0.14;
    }
  }
  for(let i=rainbowTrail.length-1;i>=0;i--){
    rainbowTrail[i].life-=dt;
    if(rainbowTrail[i].life<=0) rainbowTrail.splice(i,1);
  }

  // 5/5 Fiesta orbital ball convergence -> starburst -> message bottle emergence!
  if(fiesta){
    fiesta.elapsed+=dt;
    if(!fiesta.burstDone){
      const p=clamp(fiesta.elapsed/0.54,0,1);
      const ease=p*p*(3-2*p);
      fiesta.ballStarts.forEach((bs,idx)=>{
        const b=bs.b;
        const targetAng=bs.ang+p*Math.PI*2.4;
        const rad=lerp(bs.dist, bear.size*0.34, ease);
        b.x=bear.x+Math.cos(targetAng)*rad;
        b.y=bear.y+Math.sin(targetAng)*rad;
        b.angle+=dt*420;
        if(Math.random()<0.35){
          particles.push({
            x:b.x, y:b.y, vx:range(-25,25), vy:range(-25,25),
            r:range(4,7), life:0.36, maxLife:0.36,
            color:idx%2===0?'#ffe45e':'#fffef6', star:true, rot:0, vrot:4
          });
        }
      });
      if(p>=1){
        fiesta.burstDone=true;
        fireFiestaBurst();
      }
    }else if(!fiesta.bottleDone && fiesta.elapsed>=1.22){
      fiesta.bottleDone=true;
      surfaceBottle();
      fiesta=null;
    }
  }

  // Update 5 live bumpable/collectible mini pool balls!
  mapBalls.forEach(b=>{
    if(fiesta && !fiesta.burstDone) return;
    if(b.cooldown>0)b.cooldown-=dt;
    b.driftTimer-=dt;
    if(b.driftTimer<=0){b.driftAng+=range(-1.4,1.4);b.driftTimer=range(2.0,4.5);}
    b.vx+=Math.cos(b.driftAng)*11*dt;
    b.vy+=Math.sin(b.driftAng)*11*dt;
    const bdamp=Math.exp(-2.1*dt);
    b.vx*=bdamp; b.vy*=bdamp;
    b.x+=b.vx*dt; b.y+=b.vy*dt;
    b.angle+=(b.spin+b.vx*0.12)*dt;

    // Bounce balls off edges (keep top balls comfortably clear of top horizon!)
    const mx=b.r+14, myTop=b.r+74, myBot=b.r+58;
    if(b.x<mx){b.x=mx;b.vx=Math.abs(b.vx)*0.8;}
    if(b.x>W-mx){b.x=W-mx;b.vx=-Math.abs(b.vx)*0.8;}
    if(b.y<myTop){b.y=myTop;b.vy=Math.abs(b.vy)*0.8;}
    if(b.y>H-myBot){b.y=H-myBot;b.vy=-Math.abs(b.vy)*0.8;}

    // Keep balls clear of islands
    islands.forEach(st=>{
      const dx=b.x-st.x, dy=b.y-(st.y+st.h*0.08);
      const minD=st.r*1.16+b.r;
      const d=Math.hypot(dx,dy);
      if(d<minD&&d>0.01){
        const nx=dx/d, ny=dy/d;
        b.x=st.x+nx*minD; b.y=(st.y+st.h*0.08)+ny*minD;
        b.vx+=nx*36; b.vy+=ny*36;
      }
    });

    // Bear <-> Mini Ball elastic collision + Collectible Easter Egg!
    const dx=b.x-bear.x, dy=b.y-bear.y;
    const minD=bear.r+b.r+6;
    const dist=Math.hypot(dx,dy);
    if(dist<minD&&dist>0.01){
      const nx=dx/dist, ny=dy/dist;
      b.x=bear.x+nx*minD; b.y=bear.y+ny*minD;
      const kick=Math.max(190, speed*1.25);
      b.vx=nx*kick+bear.vx*0.4;
      b.vy=ny*kick+bear.vy*0.4;
      b.spin=range(-140,140);
      if(b.cooldown<=0){
        b.cooldown=0.35;
        mapWater.drop(b.x,b.y,b.size*0.85,0.75);
        spawnSplash(b.x,b.y,10,['#fffef6','#ffe156','#7bf2ff']);
        bearRig.triggerBounce(0.8);
        if(!b.collected){
          b.collected=true;
          b.el.classList.add('is-collected');
          collectedCount++;
          updateScoreHud(true);
          if(collectedCount>=mapBalls.length){
            triggerRainbowFiesta();
          }else{
            spawnPop(b.x,b.y-20,`+1 ✦`);
          }
        }
      }
    }
  });

  // Update proximity detection for Option A manual exploration!
  let closest=null, bestDist=Infinity;
  if(hasSteered&&!autoTarget){
    islands.forEach(st=>{
      const d=Math.hypot(bear.x-st.x, bear.y-(st.y+st.h*0.1));
      const thresh=st.r+bear.r+Math.min(54,W*.07);
      if(d<thresh&&d<bestDist){bestDist=d;closest=st;}
    });
  }
  if(closest!==nearIsland){
    if(nearIsland)nearIsland.el.classList.remove('is-near');
    nearIsland=closest;
    if(nearIsland){
      nearIsland.el.classList.add('is-near');
      mapWater.drop(nearIsland.x,nearIsland.y+nearIsland.h*0.14,nearIsland.r*0.75,0.45);
    }
  }

  // Proximity highlight on floating Message Bottle when surfing right up to it!
  if(bottle.active && bottle.el){
    const nearB=Math.hypot(bear.x-bottle.x, bear.y-bottle.y)<bear.r+56;
    if(nearB!==bottle.near){
      bottle.near=nearB;
      bottle.el.classList.toggle('is-near',nearB);
      if(nearB) mapWater.drop(bottle.x,bottle.y,38,0.48);
    }
  }

  // Update splash, confetti, music note & star particles
  for(let i=particles.length-1;i>=0;i--){
    const p=particles[i];
    p.life-=dt;
    if(p.life<=0){particles.splice(i,1);continue;}
    p.x+=p.vx*dt; p.y+=p.vy*dt;
    if(p.ribbon){
      p.vy+=95*dt;
      p.vx*=Math.exp(-1.9*dt); p.vy*=Math.exp(-1.4*dt);
      p.rot=(p.rot||0)+(p.vrot||0)*dt;
    }else if(p.note){
      p.vx*=Math.exp(-1.5*dt); p.vy*=Math.exp(-1.1*dt);
      p.x+=Math.sin(t*5+i)*14*dt;
      p.rot=(p.rot||0)+(p.vrot||0)*dt;
    }else if(p.star){
      p.vx*=Math.exp(-2.6*dt); p.vy*=Math.exp(-2.6*dt);
      p.rot=(p.rot||0)+(p.vrot||0)*dt;
    }else{
      p.vx*=Math.exp(-3.2*dt); p.vy*=Math.exp(-3.2*dt);
    }
  }

  bearRig.update(dt,speedRatio,isTurbo,t);
  paintDOM();
  drawFX();
}

function tick(now){
  frame=0;
  if((!mapVisible&&!mapVoyage)||dir.hidden||document.hidden)return;
  const dt=Math.min(0.055,(now-last)*0.001);
  if(dt>=0.013){
    t+=dt; last=now;
    updateGame(dt);
    mapWater.draw(dt,t);
  }
  frame=requestAnimationFrame(tick);
}
function startLoop(){
  if(!frame&&(mapVisible||mapVoyage)&&!dir.hidden&&!document.hidden){
    last=performance.now()-17;
    frame=requestAnimationFrame(tick);
  }
}

// Open-water pointer steering (Press & Hold anywhere on water -> bear paddles toward you!) + ripples!
let waterTrail=null, holdingWater=false;
function mapCoords(e){
  const r=stage.getBoundingClientRect();
  return {x:e.clientX-r.left, y:e.clientY-r.top};
}
stage.addEventListener('pointerdown',e=>{
  if(mapVoyage&&mapVoyage.mode==='exit')return;
  if(e.target.closest('.map-island,.map-pill,.map-bottle'))return;
  if(e.button!==0&&e.pointerType==='mouse')return;
  const pt=mapCoords(e);
  mapVoyage=null;
  hasSteered=true;
  holdingWater=true;
  autoTarget=null;
  islands.forEach(is=>is.el.classList.remove('is-target','is-arrived'));
  steerTarget=pt;
  mapWater.drop(pt.x,pt.y,28,1.35);
  waterTrail=pt;
});
stage.addEventListener('pointermove',e=>{
  const pt=mapCoords(e);
  if(holdingWater){
    steerTarget=pt;
  }
  if(!waterTrail){
    mapWater.drop(pt.x,pt.y,19,0.58);
  }else{
    const d=Math.hypot(pt.x-waterTrail.x,pt.y-waterTrail.y);
    if(d>=6){
      mapWater.drop(pt.x,pt.y,clamp(18+d*0.12,18,28),holdingWater?0.61:0.38);
      waterTrail=pt;
    }
  }
});
const releaseWater=()=>{holdingWater=false;steerTarget=null;waterTrail=null;};
window.addEventListener('pointerup',releaseWater);
window.addEventListener('pointercancel',releaseWater);
stage.addEventListener('pointerleave',()=>{waterTrail=null;});

// Keyboard free-surfing controls (WASD / Arrow Keys + Enter/Space to enter nearby island!)
function isDirectoryFocusedInView(){
  if(dir.hidden||!mapVisible)return false;
  const r=dir.getBoundingClientRect();
  const visH=Math.min(r.bottom,window.innerHeight)-Math.max(r.top,0);
  return visH>window.innerHeight*0.45;
}
window.addEventListener('keydown',e=>{
  if(!isDirectoryFocusedInView())return;
  if(postcardDlg&&postcardDlg.open)return;
  if(mapVoyage&&mapVoyage.mode==='exit')return;
  if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA'))return;
  const k=e.key;
  let handled=true;
  if(k==='ArrowUp'||k==='w'||k==='W')keys.up=true;
  else if(k==='ArrowDown'||k==='s'||k==='S')keys.down=true;
  else if(k==='ArrowLeft'||k==='a'||k==='A')keys.left=true;
  else if(k==='ArrowRight'||k==='d'||k==='D')keys.right=true;
  else if((k==='Enter'||k===' ')&&bottle.active&&bottle.near&&!nearIsland){
    e.preventDefault();
    openPostcard();
    return;
  }else if((k==='Enter'||k===' ')&&nearIsland){
    e.preventDefault();
    navigateToStation(nearIsland);
    return;
  }else if(k===' '&&!e.target?.closest('button,a')){
    e.preventDefault();
    return;
  }else handled=false;
  if(handled){
    e.preventDefault();
    mapVoyage=null;
    if(autoTarget){
      autoTarget.island.el.classList.remove('is-target','is-arrived');
      autoTarget=null;
    }
  }
});
window.addEventListener('keyup',e=>{
  const k=e.key;
  if(k==='ArrowUp'||k==='w'||k==='W')keys.up=false;
  else if(k==='ArrowDown'||k==='s'||k==='S')keys.down=false;
  else if(k==='ArrowLeft'||k==='a'||k==='A')keys.left=false;
  else if(k==='ArrowRight'||k==='d'||k==='D')keys.right=false;
});
window.addEventListener('blur',()=>{keys.up=keys.down=keys.left=keys.right=false;releaseWater();});

// Scroll cue (#pool -> #directory) & Back-to-pool (#directory -> #pool)
// Delegated to window.__luVoyage (Option 1 full-screen snap + bear relay) with clean fallback
let dirAssetsLoaded=false;
function ensureDirectoryAssets(){
  if(dirAssetsLoaded)return;
  dirAssetsLoaded=true;
  mapWater.load();
  islands.forEach(st=>{
    const im=st.el.querySelector('.island-art');
    if(im&&!im.getAttribute('src')&&im.dataset.src)im.src=im.dataset.src;
  });
}

if(scrollCue){
  scrollCue.addEventListener('pointerenter',ensureDirectoryAssets,{once:true});
  scrollCue.addEventListener('click',()=>{
    ensureDirectoryAssets();
    if(window.__luVoyage)window.__luVoyage.go(1);
    else dir.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
  });
  const syncCue=()=>scrollCue.classList.toggle('is-hidden',window.scrollY>70);
  window.addEventListener('scroll',syncCue,{passive:true});
  syncCue();
}
if(backBtn){
  backBtn.addEventListener('click',()=>{
    if(window.__luVoyage)window.__luVoyage.go(0);
    else window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
}

// Option 1 Voyage Choreography Hooks for voyage.js
function clearRevealTimers(){
  revealTimers.forEach(clearTimeout);
  revealTimers=[];
}

function getBearHome(){
  const portrait=W/H<1.05;
  return {x:(portrait?0.438:0.387)*W, y:(portrait?0.397:0.49)*H};
}

function prepareEntrance(fromBearXRatio){
  ensureDirectoryAssets();
  clearRevealTimers();
  topEdgePush=0;
  dirEnteredAt=performance.now()+800;
  autoTarget=null; steerTarget=null; holdingWater=false;
  if(nearIsland){nearIsland.el.classList.remove('is-near');nearIsland=null;}
  islands.forEach(is=>is.el.classList.remove('is-target','is-arrived'));
  mapVisible=true;
  if(!W||!H)layout();
  dir.classList.remove('is-revealed','is-exiting-up');
  dir.classList.add('is-voyaging');
  const home=getBearHome();
  const bearMargin=bear.size*0.65;
  const startX=clamp((fromBearXRatio??0.50)*W, bearMargin, W-bearMargin);
  const startY=-bear.size*0.56;
  // Exact straight-DOWN (+90deg => -45deg CSS) matching cover bear dive 100%!
  // Keep directory bear strictly hidden until cover bear has cleared the seam!
  bearHost.style.visibility='hidden';
  const startHeading=Math.PI/2;
  bear.x=startX; bear.y=startY; bear.vx=0; bear.vy=0;
  bear.heading=startHeading;
  mapVoyage={
    mode:'hold', elapsed:0, dur:0.66,
    sx:startX, sy:startY, tx:home.x, ty:home.y,
    startHeading, endHeading:Math.PI*0.75,
    arc:(startX>home.x?1:-1)*clamp(W*0.022,12,26),
    landSplash:false
  };
  paintDOM();
  startLoop();
}

function launchBearIn(){
  if(!mapVoyage||mapVoyage.mode!=='hold')return;
  bearHost.style.visibility='';
  mapVoyage.mode='enter';
  mapVoyage.elapsed=0;
  bearRig.triggerBounce(0.95);
  mapWater.drop(mapVoyage.sx, Math.max(24, H*0.04), bear.size*0.52, 0.95);
  spawnSplash(mapVoyage.sx, 18, 8, ['#fffef6','#d8faff']);
  startLoop();
}

function revealIslandsWithRipples(){
  clearRevealTimers();
  dir.classList.remove('is-voyaging','is-exiting-up');
  void dir.offsetWidth;
  dir.classList.add('is-revealed');
  islands.forEach(st=>{
    const delay=islandStaggers[st.id]??0;
    const tid=setTimeout(()=>{
      if(dir.hidden||!dir.classList.contains('is-revealed'))return;
      const ry=st.y+st.h*0.16;
      mapWater.drop(st.x, ry, st.r*0.88, 0.58);
      particles.push({
        x:st.x, y:ry, vx:0, vy:0,
        r:st.r*0.56, life:0.62, maxLife:0.62,
        color:'#fffef8', ring:true
      });
    }, delay+85);
    revealTimers.push(tid);
  });
}

function prepareExitToPool(onBearCleared){
  clearRevealTimers();
  topEdgePush=0;
  keys.up=keys.down=keys.left=keys.right=false;
  autoTarget=null; steerTarget=null; holdingWater=false;
  if(nearIsland){nearIsland.el.classList.remove('is-near');nearIsland=null;}
  islands.forEach(is=>is.el.classList.remove('is-target','is-arrived'));
  if(!W||!H)layout();
  bearHost.style.visibility='';
  dir.classList.add('is-exiting-up');
  const bearMargin=bear.size*0.65;
  const exitX=clamp(bear.x, bearMargin, W-bearMargin);
  const targetY=-bear.size*0.62;
  const distToTop=Math.max(80, bear.y-targetY);
  const dur=clamp(distToTop/1120, 0.24, 0.40);
  mapVoyage={
    mode:'exit', elapsed:0, dur,
    sx:bear.x, sy:bear.y, tx:exitX, ty:targetY,
    startHeading:bear.heading, endHeading:-Math.PI/2,
    arc:0, landSplash:false,
    handoffFired:false, onBearCleared:onBearCleared||null
  };
  bearRig.triggerBounce(1.0);
  mapWater.drop(bear.x, bear.y, bear.size*0.55, 0.92);
  spawnSplash(bear.x, bear.y, 10, ['#fffef6','#d8faff']);
  mapVisible=true;
  startLoop();
  return {bearXRatio:exitX/Math.max(1,W)};
}

function resetRevealed(){
  ensureDirectoryAssets();
  clearRevealTimers();
  topEdgePush=0;
  dirEnteredAt=performance.now();
  mapVoyage=null;
  bearHost.style.visibility='';
  dir.classList.remove('is-voyaging','is-exiting-up');
  dir.classList.add('is-revealed');
  hasSteered=false;
  layout();
  if(mapVisible)startLoop();
}

window.__dirMap={
  prepareEntrance,
  launchBearIn,
  revealIslandsWithRipples,
  prepareExitToPool,
  resetRevealed,
  finishExit:()=>{
    bearHost.style.visibility='hidden';
    mapVoyage=null;
    dir.classList.remove('is-exiting-up');
  },
  getStationPoint:id=>{
    const key=id==='website'?'web':id;
    const st=islands.find(s=>s.id===key);
    if(!st)return {x:window.innerWidth*0.5,y:window.innerHeight*0.5};
    const r=st.el.getBoundingClientRect();
    if(r.width>0&&r.height>0){
      return {x:r.left+r.width*0.5,y:r.top+r.height*0.5};
    }
    return {x:st.x||window.innerWidth*0.5,y:st.y||window.innerHeight*0.5};
  },
  splashAt:id=>{
    const key=id==='website'?'web':id;
    const st=islands.find(s=>s.id===key);
    if(!st||reduced.matches)return;
    mapWater.drop(st.x,st.y,st.r*0.9,0.72);
    spawnSplash(st.x,st.y,10,['#fffef6','#ccf8ff','#ffe566']);
  },
  drop:(x,y,r,s)=>{if(!reduced.matches)mapWater.drop(x,y,r,s);}
};

// Visibility & resize observers (zero wasted GPU cycles when offscreen or in #detail!)
if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
    mapVisible=entries[0].isIntersecting;
    if(mapVisible){
      ensureDirectoryAssets();
      if(!dir.classList.contains('is-voyaging')&&!dir.classList.contains('is-exiting-up')){
        if(!mapVoyage) bearHost.style.visibility='';
        dir.classList.add('is-revealed');
      }
      layout();
      startLoop();
    }
  },{threshold:0.04}).observe(dir);
}else{
  mapVisible=true;
  ensureDirectoryAssets();
  bearHost.style.visibility='';
  dir.classList.add('is-revealed');
}
// Warm directory ocean & 5 lightweight islands silently AFTER cover finishes loading!
const warmDir=()=>{
  if('requestIdleCallback' in window)requestIdleCallback(ensureDirectoryAssets,{timeout:1600});
  else setTimeout(ensureDirectoryAssets,500);
};
if(document.readyState==='complete')warmDir();
else window.addEventListener('load',()=>setTimeout(warmDir,350),{once:true});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)startLoop();});
window.addEventListener('poolreturn',e=>{
  clearRevealTimers();
  mapVoyage=null;
  autoTarget=null; steerTarget=null; navLock=false;
  dir.classList.remove('is-voyaging','is-exiting-up');
  const ry=typeof e.detail?.y==='number'?e.detail.y:window.scrollY;
  if(ry>window.innerHeight*0.4){
    ensureDirectoryAssets();
    bearHost.style.visibility='';
    dir.classList.add('is-revealed');
    dirEnteredAt=performance.now();
    topEdgePush=0;
  }
  islands.forEach(is=>is.el.classList.remove('is-target','is-arrived'));
  layout(); startLoop();
});
new ResizeObserver(layout).observe(dir);
layout();
})();
