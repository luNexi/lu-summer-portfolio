(()=>{
'use strict';
const $=s=>document.querySelector(s);
const pool=$('#pool'),nav=$('#swimmers'),pebbles=$('#pebbles'),water=makeWater(pool,{sunlight:0.65});
const dialog=$('#lightbox');
const prefs=matchMedia('(prefers-reduced-motion: reduce)');
let moving=!prefs.matches,poolVisible=true;
let W=0,H=0,box,t=0,frame=0,last=0,trail=null;
const pointer={x:0,y:0,active:false};

const range=(a,b)=>a+Math.random()*(b-a);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const lerp=(a,b,k)=>a+(b-a)*k;

function toggleMotion(value){
  moving=value;trail=null;
  if(moving)start();
}
prefs.addEventListener('change',e=>toggleMotion(!e.matches));

function picture(p){
  const img=new Image();img.decoding="async";img.src=p.image;img.alt='';img.draggable=false;return img;
}
function entry(){
  const el=document.createElement('div');
  el.draggable=false;
  return el;
}
let toastEl=null, toastTimer=0;
function showToast(msg){
  if(!toastEl){
    toastEl=document.createElement('div');
    toastEl.className='site-toast';
    toastEl.setAttribute('role','status');
    document.body.append(toastEl);
  }
  toastEl.textContent=msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>toastEl.classList.remove('show'),2600);
}

// Live 60fps layered expression rig for the sunbathing fox!
function makeFoxRig(p){
  const rig=document.createElement('div');
  rig.className='rig';
  const bounce=document.createElement('div');
  bounce.className='rig-bounce';

  const mkImg=(src,cls)=>{
    const img=new Image();img.decoding='async';img.src=src;img.alt='';img.draggable=false;img.className='layer '+cls;
    return img;
  };
  const baseImg=mkImg(p.layers.base,'base');
  const chillImg=mkImg(p.layers.chill,'chill');
  chillImg.style.opacity='0';

  const eyesSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  eyesSvg.setAttribute('viewBox','0 0 506 662');
  eyesSvg.setAttribute('aria-hidden','true');
  eyesSvg.setAttribute('class','layer eyes');
  eyesSvg.style.opacity='0';
  eyesSvg.innerHTML=`
    <defs>
      <filter id="fox-crayon" filterUnits="userSpaceOnUse" x="110" y="20" width="290" height="190">
        <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="2" seed="7" result="n"/>
        <feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
    </defs>
    <g class="blush" opacity="0">
      <ellipse cx="182" cy="186" rx="26" ry="14" transform="rotate(-18 182 186)" fill="#f47d8c" opacity="0.68"/>
      <ellipse cx="348" cy="133" rx="26" ry="14" transform="rotate(-18 348 133)" fill="#f47d8c" opacity="0.68"/>
    </g>
    <g filter="url(#fox-crayon)">
      <g transform="translate(248 107) rotate(-18.09)">
        <g class="eye-l" transform="translate(-47 1)">
          <path class="brow-l" d="M-16 -24 Q0 -32 16 -25" fill="none" stroke="#7d3218" stroke-width="5.2" stroke-linecap="round" opacity="0.62"/>
          <g class="open-l">
            <ellipse cx="0" cy="0" rx="14.5" ry="16.5" fill="#2b314c"/>
            <g class="pupil-l">
              <circle cx="-4.6" cy="-5.6" r="5.5" fill="#fffdf6"/>
              <circle cx="5.2" cy="4.8" r="2.5" fill="#fffdf6"/>
            </g>
          </g>
          <path class="arc-l" d="M-19 5 Q0 -16 19 5" fill="none" stroke="#2b314c" stroke-width="9.2" stroke-linecap="round" opacity="0"/>
        </g>
        <g class="eye-r" transform="translate(47 1)">
          <path class="brow-r" d="M-16 -25 Q0 -32 16 -24" fill="none" stroke="#7d3218" stroke-width="5.2" stroke-linecap="round" opacity="0.62"/>
          <g class="open-r">
            <ellipse cx="0" cy="0" rx="14.5" ry="16.5" fill="#2b314c"/>
            <g class="pupil-r">
              <circle cx="-4.6" cy="-5.6" r="5.5" fill="#fffdf6"/>
              <circle cx="5.2" cy="4.8" r="2.5" fill="#fffdf6"/>
            </g>
          </g>
          <path class="arc-r" d="M-19 5 Q0 -16 19 5" fill="none" stroke="#2b314c" stroke-width="9.2" stroke-linecap="round" opacity="0"/>
        </g>
      </g>
    </g>`;

  const glassesImg=mkImg(p.layers.glasses,'glasses');

  const glintSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  glintSvg.setAttribute('viewBox','0 0 506 662');
  glintSvg.setAttribute('aria-hidden','true');
  glintSvg.setAttribute('class','layer glint');
  glintSvg.innerHTML='<path class="star" d="M322 86 Q324 98 336 100 Q324 102 322 114 Q320 102 308 100 Q320 98 322 86Z" fill="#fffdf4" opacity="0"/>';

  bounce.append(baseImg,chillImg,eyesSvg,glassesImg,glintSvg);
  rig.append(bounce);

  const q=s=>eyesSvg.querySelector(s);
  const elOpenL=q('.open-l'), elOpenR=q('.open-r');
  const elPupilL=q('.pupil-l'), elPupilR=q('.pupil-r');
  const elArcL=q('.arc-l'), elArcR=q('.arc-r');
  const elBrowL=q('.brow-l'), elBrowR=q('.brow-r');
  const elBlush=q('.blush');
  const elStar=glintSvg.querySelector('.star');

  const script=[
    {mood:'cool',  dur:[0.7, 1.0]},
    {mood:'peek',  dur:[2.3, 3.0]},
    {mood:'wink',  dur:[1.5, 2.0]},
    {mood:'chill', dur:[2.1, 2.9]},
    {mood:'peek',  dur:[1.8, 2.5]},
    {mood:'bliss', dur:[1.8, 2.4]},
    {mood:'cool',  dur:[1.9, 2.6]},
    {mood:'chill', dur:[1.8, 2.5]},
  ];
  let stepIdx=0, mood='cool', moodTimer=0.75;
  let wasHover=false, hoverTimer=0, hoverPhase='peek';

  let slide=0, slideVel=0;
  let tilt=0, chill=0, blush=0;
  let gazeX=0, gazeY=0, idleGazeX=0, idleGazeY=0, gazeTimer=0.9;
  let blinkWait=1.6, blinkT=0, doubleBlink=false;
  let browL=0, browR=0;
  let bounceT=0, glintT=0, glintWait=2.4;

  function triggerBounce(){ bounceT=1; }

  function setMood(next){
    if(next===mood)return;
    const prevDown=mood==='peek'||mood==='wink'||mood==='bliss';
    const nextDown=next==='peek'||next==='wink'||next==='bliss';
    if(prevDown!==nextDown)triggerBounce();
    mood=next;
  }

  function update(dt,d){
    const hovered=d.frozen||d.grabbed;
    if(hovered&&!wasHover){
      wasHover=true;
      hoverPhase='peek';
      hoverTimer=0.38;
      setMood('peek');
      triggerBounce();
    }else if(!hovered&&wasHover){
      wasHover=false;
      setMood('chill');
      moodTimer=range(1.6,2.3);
    }

    if(d.grabbed){
      setMood('peek');
    }else if(hovered){
      hoverTimer-=dt;
      if(hoverTimer<=0){
        if(hoverPhase==='peek'){
          hoverPhase='wink';
          hoverTimer=range(1.25,1.65);
          setMood('wink');
          triggerBounce();
        }else if(hoverPhase==='wink'){
          hoverPhase='peek2';
          hoverTimer=range(1.5,2.2);
          setMood('peek');
        }else{
          hoverPhase='peek';
          hoverTimer=range(1.1,1.5);
          setMood('bliss');
        }
      }
    }else{
      moodTimer-=dt;
      if(moodTimer<=0){
        stepIdx=(stepIdx+1)%script.length;
        const next=script[stepIdx];
        setMood(next.mood);
        moodTimer=range(next.dur[0],next.dur[1]);
      }
    }

    const targetSlide = mood==='peek' ? 1.0 : mood==='wink' ? 1.08 : mood==='bliss' ? 1.02 : 0;
    const targetTilt  = mood==='wink' ? 4.2 : mood==='peek' ? -2.0 : mood==='bliss' ? 1.8 : 0;
    const targetChill = (mood==='chill' || mood==='peek') ? 1 : 0;
    const targetBlush = (mood==='wink' || mood==='bliss' || d.grabbed) ? 1 : 0;
    const targetBrowL = mood==='peek' ? -5.5 : mood==='wink' ? -6.5 : mood==='bliss' ? -2.5 : 0;
    const targetBrowR = mood==='peek' ? -5.5 : mood==='wink' ? 3.5  : mood==='bliss' ? -2.5 : 0;

    const stiffness=135, damping=15.5;
    slideVel += ((targetSlide - slide) * stiffness - slideVel * damping) * dt;
    slide = clamp(slide + slideVel * dt, -0.06, 1.18);

    const k=1-Math.exp(-dt*10);
    tilt=lerp(tilt,targetTilt,k);
    chill=lerp(chill,targetChill,1-Math.exp(-dt*11));
    blush=lerp(blush,targetBlush,1-Math.exp(-dt*9));
    browL=lerp(browL,targetBrowL,k);
    browR=lerp(browR,targetBrowR,k);

    const breath=Math.sin(t*2.3)*0.025;

    let targetGX=idleGazeX, targetGY=idleGazeY;
    const dxP=pointer.x-d.x, dyP=pointer.y-(d.y-d.height*.26);
    const distP=Math.hypot(dxP,dyP);
    if(pointer.active&&(hovered||distP<Math.max(260,d.size*2.2))){
      const ang=((d.angle||0)-18.09)*Math.PI/180;
      const ca=Math.cos(-ang), sa=Math.sin(-ang);
      const lx=dxP*ca-dyP*sa, ly=dxP*sa+dyP*ca;
      const mag=Math.max(1,Math.hypot(lx,ly));
      const strength=clamp(mag/(d.size*.8),0,1);
      targetGX=(lx/mag)*5.2*strength;
      targetGY=(ly/mag)*3.8*strength;
    }else{
      gazeTimer-=dt;
      if(gazeTimer<=0){
        const spots=[[0,0],[-4.8,-1.2],[4.8,-1.0],[0,-2.6],[-3.2,1.6],[3.5,1.2]];
        const pick=spots[Math.floor(Math.random()*spots.length)];
        idleGazeX=pick[0];idleGazeY=pick[1];
        gazeTimer=range(0.75,1.75);
      }
    }
    const gk=1-Math.exp(-dt*12);
    gazeX=lerp(gazeX,targetGX,gk);
    gazeY=lerp(gazeY,targetGY,gk);

    let blinkAmt=0;
    if(slide>0.35 && mood!=='bliss'){
      if(blinkT>0){
        blinkT-=dt;
        const u=1-clamp(blinkT/0.14,0,1);
        blinkAmt=Math.sin(u*Math.PI);
        if(blinkT<=0&&doubleBlink){
          doubleBlink=false;
          blinkWait=0.11;
        }
      }else{
        blinkWait-=dt;
        if(blinkWait<=0){
          blinkT=0.14;
          doubleBlink=Math.random()<0.28;
          blinkWait=range(2.1,4.2);
        }
      }
    }else{
      blinkT=0;
    }

    const effSlide=slide+breath;
    const gxPct=(effSlide*12.2/506)*100;
    const gyPct=(effSlide*37.2/662)*100;
    const gScale=1-Math.max(0,effSlide)*0.035;
    glassesImg.style.transform=`translate3d(${gxPct.toFixed(2)}%,${gyPct.toFixed(2)}%,0) rotate(${(tilt+Math.sin(t*1.8)*.6).toFixed(2)}deg) scale(${gScale.toFixed(3)})`;

    chillImg.style.opacity=chill.toFixed(3);
    elBlush.setAttribute('opacity',blush.toFixed(3));

    const eyeVis=clamp((slide-0.22)/0.24,0,1);
    eyesSvg.style.opacity=eyeVis.toFixed(3);

    const leftArc = mood==='bliss';
    const rightArc = mood==='bliss' || mood==='wink';
    const blinkScaleL = leftArc ? 0 : Math.max(0.08, 1 - blinkAmt*0.92);
    const blinkScaleR = rightArc ? 0 : Math.max(0.08, 1 - blinkAmt*0.92);

    elOpenL.style.opacity = leftArc ? '0' : '1';
    elArcL.setAttribute('opacity', leftArc ? '1' : '0');
    elOpenL.setAttribute('transform',`translate(${(gazeX*.55).toFixed(2)} ${(gazeY*.5).toFixed(2)}) scale(1 ${blinkScaleL.toFixed(3)})`);
    elPupilL.setAttribute('transform',`translate(${(gazeX*.48).toFixed(2)} ${(gazeY*.45).toFixed(2)})`);

    elOpenR.style.opacity = rightArc ? '0' : '1';
    elArcR.setAttribute('opacity', rightArc ? '1' : '0');
    elOpenR.setAttribute('transform',`translate(${(gazeX*.55).toFixed(2)} ${(gazeY*.5).toFixed(2)}) scale(1 ${blinkScaleR.toFixed(3)})`);
    elPupilR.setAttribute('transform',`translate(${(gazeX*.48).toFixed(2)} ${(gazeY*.45).toFixed(2)})`);

    elBrowL.setAttribute('transform',`translate(0 ${browL.toFixed(2)})`);
    elBrowR.setAttribute('transform',`translate(0 ${browR.toFixed(2)})`);

    if(bounceT>0){
      bounceT=Math.max(0,bounceT-dt*3.4);
      const b=Math.sin(bounceT*Math.PI*2)*bounceT*0.036;
      bounce.style.transform=`scale(${(1+b).toFixed(4)},${(1-b).toFixed(4)})`;
    }else if(bounce.style.transform){
      bounce.style.transform='';
    }

    if(slide<0.12){
      if(glintT>0){
        glintT=Math.max(0,glintT-dt*1.5);
        const s=Math.sin(glintT*Math.PI);
        elStar.setAttribute('opacity',(s*0.95).toFixed(3));
        elStar.setAttribute('transform',`translate(322 100) rotate(${((1-glintT)*65).toFixed(1)}) scale(${(0.45+s*0.72).toFixed(3)}) translate(-322 -100)`);
      }else{
        elStar.setAttribute('opacity','0');
        glintWait-=dt;
        if(glintWait<=0){ glintT=1; glintWait=range(2.6,4.8); }
      }
    }else{
      glintT=0;
      elStar.setAttribute('opacity','0');
    }
  }

  return {el:rig, update};
}

// Live 60fps surfer-action rig for the bear — completely distinct from the fox!
// Keeps its cool mint shades ON while paddling front paws, flutter-kicking hind feet
// with water splashes, grooving its head to summer beats (♪ ♫), and blowing pink
// bubblegum bubbles that inflate & POP into a happy giggle!
function makeBearRig(p){
  const rig=document.createElement('div');
  rig.className='rig';
  const bounce=document.createElement('div');
  bounce.className='rig-bounce';

  const mkImg=(src,cls)=>{
    const img=new Image();img.decoding='async';img.src=src;img.alt='';img.draggable=false;img.className='layer '+cls;
    return img;
  };
  const boardImg  = mkImg(p.layers.board,  'bear-board');
  const footLImg  = mkImg(p.layers.footL,  'bear-foot-l');
  const footRImg  = mkImg(p.layers.footR,  'bear-foot-r');
  const shortsImg = mkImg(p.layers.shorts, 'bear-shorts');
  const pawLImg   = mkImg(p.layers.pawL,   'bear-paw-l');
  const pawRImg   = mkImg(p.layers.pawR,   'bear-paw-r');

  // Head group moves together: bear-head.png + face mouth states + bubblegum/POP + shades glint!
  const headGrp=document.createElement('div');
  headGrp.className='bear-head-grp';
  const headImg=mkImg(p.layers.head,'bear-head');

  const faceSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  faceSvg.setAttribute('viewBox','0 0 560 560');
  faceSvg.setAttribute('aria-hidden','true');
  faceSvg.setAttribute('class','layer bear-face');
  faceSvg.innerHTML=`
    <defs>
      <clipPath id="bear-lens-clip">
        <rect x="-68" y="-20" width="50" height="34" rx="13"/>
        <rect x="18" y="-20" width="50" height="34" rx="13"/>
      </clipPath>
      <radialGradient id="bear-gum-grad" cx="34%" cy="30%" r="68%">
        <stop offset="0%" stop-color="#ffdce8" stop-opacity="0.96"/>
        <stop offset="52%" stop-color="#ff8fb6" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="#f2578e" stop-opacity="0.92"/>
      </radialGradient>
    </defs>
    <g transform="translate(197.3 336.1) rotate(22.94)">
      <!-- Extra rosy cheeks on giggle/hover -->
      <g class="bear-blush" opacity="0">
        <ellipse cx="-69" cy="36" rx="19" ry="13" fill="#ff6688" opacity="0.46"/>
        <ellipse cx="69" cy="36" rx="19" ry="13" fill="#ff6688" opacity="0.46"/>
      </g>
      <!-- Diagonal sunlight sheen gliding smoothly across the mint sunglasses lenses -->
      <g clip-path="url(#bear-lens-clip)" opacity="0.82">
        <g class="bear-sheen" transform="translate(-140 0)">
          <polygon points="-24,-34 4,-34 -16,34 -44,34" fill="#fffdf6" opacity="0.72"/>
          <polygon points="10,-34 22,-34 2,34 -10,34" fill="#fffdf6" opacity="0.45"/>
        </g>
      </g>
      <!-- Closed cozy :3 groove smile (hides open :D tongue during chill groove) -->
      <g class="bear-mouth-chill" opacity="0">
        <ellipse cx="1" cy="54" rx="22" ry="17" fill="#fcebd8"/>
        <path d="M-15 44 Q-7.5 54 0 47 Q7.5 54 15 44" fill="none" stroke="#36324c" stroke-width="5.2" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <!-- Cute 'o' pucker mouth while blowing bubblegum -->
      <g class="bear-mouth-o" opacity="0">
        <ellipse cx="1" cy="54" rx="22" ry="17" fill="#fcebd8"/>
        <ellipse cx="1" cy="51" rx="7.6" ry="8.4" fill="#e6677e" stroke="#36324c" stroke-width="4.4"/>
      </g>
      <!-- Glossy pink summer bubblegum inflating cleanly below the nose -->
      <g class="bear-bubble" transform="translate(1 56) scale(0)" opacity="0">
        <circle cx="0" cy="24" r="22" fill="url(#bear-gum-grad)" stroke="#3e3654" stroke-width="4.0"/>
        <path d="M-10 17 Q-6 10 3 10" fill="none" stroke="#fff9fc" stroke-width="4.4" stroke-linecap="round" opacity="0.92"/>
        <circle cx="-11" cy="24" r="2.6" fill="#fff9fc" opacity="0.88"/>
      </g>
      <!-- Hand-drawn POP! burst sparks when the bubblegum pops -->
      <g class="bear-pop" transform="translate(1 78)" opacity="0">
        <g stroke="#ff6c9f" stroke-width="5.2" stroke-linecap="round">
          <line x1="0" y1="-26" x2="0" y2="-44"/>
          <line x1="22" y1="-15" x2="36" y2="-25"/>
          <line x1="25" y1="10" x2="41" y2="16"/>
          <line x1="-22" y1="-15" x2="-36" y2="-25"/>
          <line x1="-25" y1="10" x2="-41" y2="16"/>
          <line x1="0" y1="26" x2="0" y2="42"/>
        </g>
        <g fill="#fff6fa" stroke="#3e3654" stroke-width="2.4">
          <circle cx="-30" cy="-32" r="4.6"/>
          <circle cx="34" cy="-2" r="4.2"/>
          <circle cx="-18" cy="30" r="3.8"/>
          <circle cx="24" cy="28" r="4.4"/>
        </g>
      </g>
    </g>`;

  headGrp.append(headImg,faceSvg);

  // External water splash droplets (behind kicking hind feet) + floating summer music notes (♪ ♫)!
  const fxSvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  fxSvg.setAttribute('viewBox','0 0 560 560');
  fxSvg.setAttribute('aria-hidden','true');
  fxSvg.setAttribute('class','layer bear-fx');
  fxSvg.innerHTML=`
    <!-- Upper-foot kick splash (local origin at upper foot tip) -->
    <g transform="translate(392 54)">
      <g class="bear-splash-l" opacity="0">
        <path d="M-26 10 Q-4 -8 22 4" fill="none" stroke="#fffef6" stroke-width="6.4" stroke-linecap="round"/>
        <circle cx="34" cy="-2" r="5.5" fill="#fffef6"/>
        <circle cx="2" cy="-18" r="4.2" fill="#d9faff"/>
        <ellipse cx="-40" cy="-6" rx="4.5" ry="7" transform="rotate(-24 -40 -6)" fill="#fffef6"/>
      </g>
    </g>
    <!-- Lower-foot kick splash (local origin at lower foot tip) -->
    <g transform="translate(496 196)">
      <g class="bear-splash-r" opacity="0">
        <path d="M-10 -28 Q10 -8 0 20" fill="none" stroke="#fffef6" stroke-width="6.4" stroke-linecap="round"/>
        <circle cx="16" cy="0" r="5.5" fill="#fffef6"/>
        <circle cx="12" cy="-30" r="4.2" fill="#d9faff"/>
        <ellipse cx="-12" cy="34" rx="4.5" ry="7" transform="rotate(28 -12 34)" fill="#fffef6"/>
      </g>
    </g>
    <!-- Floating hand-drawn summer music notes near head (local origins so rotate/translate stays anchored!) -->
    <g transform="translate(124 218)">
      <g class="bear-note-1" opacity="0">
        <path d="M-4 14 L-4 -14 L15 -19 L15 8" fill="none" stroke="#3a3552" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-10" cy="15" rx="8.5" ry="6.2" transform="rotate(-22 -10 15)" fill="#3a3552"/>
        <ellipse cx="9" cy="10" rx="8.5" ry="6.2" transform="rotate(-22 9 10)" fill="#3a3552"/>
        <path d="M-4 14 L-4 -14 L15 -19 L15 8" fill="none" stroke="#ffe14d" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-10" cy="15" rx="5.8" ry="4.0" transform="rotate(-22 -10 15)" fill="#ffe14d"/>
        <ellipse cx="9" cy="10" rx="5.8" ry="4.0" transform="rotate(-22 9 10)" fill="#ffe14d"/>
      </g>
    </g>
    <g transform="translate(166 170)">
      <g class="bear-note-2" opacity="0">
        <path d="M0 14 L0 -14 Q11 -13 13 -4" fill="none" stroke="#3a3552" stroke-width="8.2" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-6" cy="15" rx="8.2" ry="6.0" transform="rotate(-20 -6 15)" fill="#3a3552"/>
        <path d="M0 14 L0 -14 Q11 -13 13 -4" fill="none" stroke="#fff7dc" stroke-width="4.0" stroke-linecap="round" stroke-linejoin="round"/>
        <ellipse cx="-6" cy="15" rx="5.6" ry="3.8" transform="rotate(-20 -6 15)" fill="#fff7dc"/>
      </g>
    </g>`;

  bounce.append(boardImg,footLImg,footRImg,shortsImg,pawLImg,pawRImg,headGrp,fxSvg);
  rig.append(bounce);

  const qf=s=>faceSvg.querySelector(s);
  const qx=s=>fxSvg.querySelector(s);
  const elBlush     = qf('.bear-blush');
  const elSheen     = qf('.bear-sheen');
  const elMouthCh   = qf('.bear-mouth-chill');
  const elMouthO    = qf('.bear-mouth-o');
  const elBubble    = qf('.bear-bubble');
  const elPop       = qf('.bear-pop');
  const elSplashL   = qx('.bear-splash-l');
  const elSplashR   = qx('.bear-splash-r');
  const elNote1     = qx('.bear-note-1');
  const elNote2     = qx('.bear-note-2');

  // Distinct idle choreography: bubblegum blow & POP -> lively surf paddle -> summer beat groove!
  const script=[
    {mode:'paddle', dur:[2.6, 3.3]},
    {mode:'bubble', dur:[3.3, 3.8]},
    {mode:'groove', dur:[2.8, 3.5]},
    {mode:'paddle', dur:[2.4, 3.0]},
    {mode:'bubble', dur:[3.2, 3.7]}
  ];
  let stepIdx=0, mode='paddle', modeTimer=2.8;
  let wasHover=false, wasGrab=false;

  // Continuous kinematic phases & smooth envelopes
  let kickPhase=0, paddlePhase=0, groovePhase=0;
  let kickAmp=0.55, paddleAmp=0.65, headAmp=0.6;
  let chillAmt=0, oAmt=0, blushAmt=0, noteVis=0;
  let bubbleT=0, bubbleActive=false, popT=0, bounceT=0;
  let sheenT=0, sheenWait=1.6;
  let note1T=0, note2T=0.52;

  function triggerBounce(strength=1){ bounceT=Math.max(bounceT,strength); }
  function popBubbleNow(){
    if(!bubbleActive)return;
    bubbleActive=false;
    bubbleT=0;
    popT=1;
    triggerBounce(1.15);
  }
  function enterMode(next){
    if(next===mode)return;
    if(mode==='bubble'&&bubbleActive) popBubbleNow();
    mode=next;
    if(mode==='bubble'){
      bubbleActive=true;
      bubbleT=0;
    }else if(mode==='paddle'){
      triggerBounce(0.75);
      sheenT=1;
    }
  }

  function update(dt,d){
    const hovered=d.frozen||d.grabbed;
    if(hovered&&!wasHover){
      wasHover=true;
      if(bubbleActive) popBubbleNow();
      else triggerBounce(1.0);
      sheenT=1;
    }else if(!hovered&&wasHover){
      wasHover=false;
      mode='groove';
      modeTimer=range(2.2,3.0);
    }
    if(d.grabbed&&!wasGrab){
      wasGrab=true;
      triggerBounce(1.2);
    }else if(!d.grabbed&&wasGrab){
      wasGrab=false;
    }

    // State machine during idle
    let activeMode=mode;
    if(d.voyageTurbo&&bubbleActive) popBubbleNow();
    if(d.grabbed||d.voyageTurbo){
      activeMode='turbo';
    }else if(hovered){
      activeMode='hype';
    }else{
      modeTimer-=dt;
      if(modeTimer<=0){
        stepIdx=(stepIdx+1)%script.length;
        const next=script[stepIdx];
        enterMode(next.mode);
        modeTimer=range(next.dur[0],next.dur[1]);
      }
      activeMode=mode;
    }

    // Bubblegum lifecycle inside 'bubble' idle mode
    if(activeMode==='bubble'&&bubbleActive){
      bubbleT+=dt*0.42; // ~2.4s smooth inflation with a playful little puff pause!
      if(bubbleT>=1.0){
        popBubbleNow();
      }
    }

    // Target motion intensities per mode (ZERO overlap with fox!)
    const isTurbo  = activeMode==='turbo';
    const isHype   = activeMode==='hype';
    const isPaddle = activeMode==='paddle';
    const isGroove = activeMode==='groove';
    const isBlow   = activeMode==='bubble'&&bubbleActive;

    const kickSpeed   = isTurbo ? 15.5 : isHype ? 11.4 : isPaddle ? 7.6 : 4.2;
    const paddleSpeed = isTurbo ? 11.8 : isHype ? 8.6  : isPaddle ? 5.6 : 2.9;
    const grooveSpeed = isTurbo ? 8.4  : isHype ? 6.4  : isGroove ? 4.8 : 3.2;

    kickPhase   += dt * kickSpeed;
    paddlePhase += dt * paddleSpeed;
    groovePhase += dt * grooveSpeed;

    const tKickAmp   = isTurbo ? 1.15 : isHype ? 1.0  : isPaddle ? 0.78 : (popT>0.1 ? 0.95 : 0.42);
    const tPaddleAmp = isTurbo ? 1.12 : isHype ? 1.0  : isPaddle ? 0.85 : isGroove ? 0.34 : 0.18;
    const tHeadAmp   = isTurbo ? 1.05 : isHype ? 1.0  : isGroove ? 0.92 : isPaddle ? 0.72 : 0.38;

    const k=1-Math.exp(-dt*9);
    kickAmp   = lerp(kickAmp,   tKickAmp,   k);
    paddleAmp = lerp(paddleAmp, tPaddleAmp, k);
    headAmp   = lerp(headAmp,   tHeadAmp,   k);

    // Alternating hind-foot kicks (pure hip-hinge rotation, ZERO joint clipping!)
    const sKickL = Math.sin(kickPhase);
    const sKickR = Math.sin(kickPhase + Math.PI);
    const footLAng = sKickL * 5.6 * kickAmp;
    const footRAng = -sKickR * 5.6 * kickAmp;
    footLImg.style.transform=`rotate(${footLAng.toFixed(2)}deg)`;
    footRImg.style.transform=`rotate(${footRAng.toFixed(2)}deg)`;

    // Gentle cozy torso breathe (locked rotation so waistband & round tail never detach!)
    const breathe = 1 + Math.sin(groovePhase * 0.85) * 0.008;
    shortsImg.style.transform=`scale(${breathe.toFixed(4)})`;

    // Alternating front-paw swimming strokes (pure shoulder-hinge rotation, ZERO cheek detachment!)
    const sPawL = Math.sin(paddlePhase);
    const sPawR = Math.sin(paddlePhase + Math.PI);
    const pawLAng = sPawL * 7.0 * paddleAmp;
    const pawRAng = -sPawR * 7.0 * paddleAmp;
    pawLImg.style.transform=`rotate(${pawLAng.toFixed(2)}deg)`;
    pawRImg.style.transform=`rotate(${pawRAng.toFixed(2)}deg)`;

    // Rhythmic joyful head groove tilt (anchored cleanly on neck pivot, ZERO collar gap!)
    const headTilt = Math.sin(groovePhase) * 3.8 * headAmp + (popT > 0 ? Math.sin(popT * Math.PI * 3) * popT * 4.2 : 0);
    headGrp.style.transform=`rotate(${headTilt.toFixed(2)}deg)`;

    // Mouth states:
    // - isBlow: cute 'o' pucker blowing pink bubblegum
    // - isGroove: cozy ':3' closed vibing smile
    // - paddle / hype / turbo / after-POP giggle: original ':D' happy pink-tongue grin!
    const tChill = isGroove ? 1 : 0;
    const tO     = isBlow   ? 1 : 0;
    const tBlush = (isHype || isTurbo || popT > 0.08) ? 1 : isGroove ? 0.35 : 0;
    chillAmt = lerp(chillAmt, tChill, 1 - Math.exp(-dt * 12));
    oAmt     = lerp(oAmt,     tO,     1 - Math.exp(-dt * 14));
    blushAmt = lerp(blushAmt, tBlush, 1 - Math.exp(-dt * 9));

    elMouthCh.setAttribute('opacity', chillAmt.toFixed(3));
    elMouthO.setAttribute('opacity',  oAmt.toFixed(3));
    elBlush.setAttribute('opacity',   blushAmt.toFixed(3));

    // Render glossy pink bubblegum inflation (with playful two-puff breathing curve & wobble!)
    if(bubbleActive && bubbleT > 0.02){
      const puff = Math.min(1, bubbleT) + Math.sin(bubbleT * Math.PI * 4) * 0.045;
      const sc = 0.16 + Math.pow(clamp(puff, 0, 1.06), 0.82) * 0.96;
      const sx = sc * (1 + Math.sin(t * 7.5) * 0.035);
      const sy = sc * (1 - Math.sin(t * 7.5) * 0.035);
      elBubble.setAttribute('opacity', clamp(bubbleT * 5, 0, 1).toFixed(3));
      elBubble.setAttribute('transform', `translate(1 56) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    }else{
      elBubble.setAttribute('opacity', '0');
    }

    // Render POP! burst sparks when bubble pops!
    if(popT > 0){
      popT = Math.max(0, popT - dt * 2.5);
      const u = 1 - popT;
      const sc = 0.55 + u * 0.72;
      const op = Math.sin(popT * Math.PI);
      elPop.setAttribute('opacity', op.toFixed(3));
      elPop.setAttribute('transform', `translate(1 78) rotate(${(u * 18).toFixed(1)}) scale(${sc.toFixed(3)})`);
    }else{
      elPop.setAttribute('opacity', '0');
    }

    // Crisp sunlight glint sweep across the cool mint sunglasses lenses!
    if(sheenT > 0){
      sheenT = Math.max(0, sheenT - dt * 1.45);
      const u = 1 - sheenT;
      const sx = -140 + u * 290;
      elSheen.setAttribute('transform', `translate(${sx.toFixed(1)} 0)`);
    }else{
      elSheen.setAttribute('transform', 'translate(-150 0)');
      sheenWait -= dt;
      if(sheenWait <= 0){
        sheenT = 1;
        sheenWait = (isHype || isTurbo) ? range(1.4, 2.2) : range(2.8, 4.8);
      }
    }

    // Animated white water splashes popping behind alternating hind-foot kicks!
    const splashPower = isTurbo ? 1.0 : isHype ? 0.92 : isPaddle ? 0.62 : 0.16;
    const spL = Math.pow(Math.max(0, sKickL), 2.1) * splashPower;
    const spR = Math.pow(Math.max(0, sKickR), 2.1) * splashPower;
    elSplashL.setAttribute('opacity', spL.toFixed(3));
    elSplashL.setAttribute('transform', `translate(${(spL*10).toFixed(1)} ${(-spL*12).toFixed(1)}) scale(${(0.84 + spL*0.24).toFixed(3)})`);
    elSplashR.setAttribute('opacity', spR.toFixed(3));
    elSplashR.setAttribute('transform', `translate(${(spR*12).toFixed(1)} ${(spR*8).toFixed(1)}) scale(${(0.84 + spR*0.24).toFixed(3)})`);

    // Floating hand-drawn summer music notes (♪ ♫) when grooving, hovering, or dragging!
    const showNotes = (isGroove || isHype || isTurbo) ? 1 : 0;
    noteVis = lerp(noteVis, showNotes, 1 - Math.exp(-dt * 5.5));
    if(noteVis > 0.02){
      const nRate = isTurbo ? 0.62 : isHype ? 0.50 : 0.36;
      note1T = (note1T + dt * nRate) % 1;
      note2T = (note2T + dt * nRate) % 1;
      const op1 = Math.sin(note1T * Math.PI) * noteVis;
      const op2 = Math.sin(note2T * Math.PI) * noteVis;
      const x1 = Math.sin(note1T * Math.PI * 2) * 10 - note1T * 14;
      const y1 = -note1T * 46;
      const x2 = Math.cos(note2T * Math.PI * 2) * 10 - note2T * 10;
      const y2 = -note2T * 42;
      elNote1.setAttribute('opacity', op1.toFixed(3));
      elNote1.setAttribute('transform', `translate(${x1.toFixed(1)} ${y1.toFixed(1)}) rotate(${(Math.sin(note1T*6.28)*10).toFixed(1)})`);
      elNote2.setAttribute('opacity', op2.toFixed(3));
      elNote2.setAttribute('transform', `translate(${x2.toFixed(1)} ${y2.toFixed(1)}) rotate(${(Math.cos(note2T*6.28)*10).toFixed(1)})`);
    }else{
      elNote1.setAttribute('opacity', '0');
      elNote2.setAttribute('opacity', '0');
    }

    // Elastic jelly bounce on bubble-pop, hover, or grab!
    if(bounceT > 0){
      bounceT = Math.max(0, bounceT - dt * 3.4);
      const b = Math.sin(bounceT * Math.PI * 2) * bounceT * 0.038;
      bounce.style.transform = `scale(${(1 + b).toFixed(4)},${(1 - b).toFixed(4)})`;
    }else if(bounce.style.transform){
      bounce.style.transform = '';
    }
  }

  return {el:rig, update};
}

// A different set of broken white brush strokes travels with each swimmer.
function makeWake(i) {
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 180 180');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','wake');
  const sprays=[
    '<path d="M36 71C21 87 27 117 49 133C20 120 16 89 36 71M16 98Q12 85 21 77Q16 86 16 98M130 132Q148 125 153 99C156 112 148 125 139 130Q136 132 130 132M151 128Q146 138 134 140Q143 135 151 128M64 145C75 149 91 149 98 147C94 154 74 152 64 145"/><circle cx="24" cy="66" r="2.2"/><ellipse cx="153" cy="88" rx="1.6" ry="3.6"/>',
    '<path d="M42 45C71 17 98 22 112 30C97 26 65 24 42 45M25 87C25 105 29 125 51 143C38 136 27 121 24 109Q22 102 25 87M86 157C113 159 149 139 154 110Q152 134 126 149C114 157 94 160 86 157M154 74Q151 60 141 47Q155 58 154 74M48 156Q37 154 32 143Z"/><circle cx="26" cy="139" r="2.3"/>',
    '<path d="M41 48Q18 67 25 110C15 88 23 60 41 48M23 48Q19 57 12 67Q12 58 23 48M36 121Q42 134 58 142Q42 139 36 121M129 138Q157 116 153 80Q165 119 129 138M157 118Q168 101 163 88Q171 98 157 118"/><circle cx="153" cy="69" r="2"/><ellipse cx="65" cy="146" rx="3.4" ry="1.5"/>',
    '<path d="M32 65Q43 32 85 25C53 24 32 51 32 65M21 63Q26 42 45 36Q32 44 21 63M37 125Q44 139 59 146Q44 145 37 125M105 157Q144 145 153 107C155 133 128 154 105 157M147 131Q152 130 160 116Q159 125 147 131M131 39Q142 41 147 56Z"/><circle cx="101" cy="157" r="2.8"/>',
    '<path d="M40 132Q20 112 24 80C18 106 24 128 40 132M66 154Q96 158 128 134C108 152 84 158 66 154M148 96Q160 66 146 38C156 58 156 80 148 96M110 24Q82 18 56 38C74 24 94 20 110 24"/><circle cx="144" cy="126" r="2.6"/><circle cx="34" cy="48" r="2.4"/>'
  ];
  if(i===2)sprays[2]+='<path transform="translate(-10 -4)" fill="#ffdc3d" d="M35 20Q37 32 47 32Q37 34 35 46Q32 34 22 33Q33 31 35 20 M51 19Q52 24 58 25Q52 26 51 31Q49 26 44 25Q49 24 51 19"/>';
  const more=[
    '<circle cx="167" cy="126" r="5"/><circle cx="157" cy="143" r="2.7"/>',
    '<circle cx="132" cy="17" r="5"/><circle cx="145" cy="21" r="2"/>',
    '<circle cx="32" cy="144" r="4"/><circle cx="21" cy="132" r="2.3"/>',
    '<circle cx="27" cy="96" r="3.4"/><circle cx="14" cy="89" r="5"/>',
    '<circle cx="20" cy="86" r="4.2"/><circle cx="164" cy="112" r="3.2"/>'
  ];
  const k=i%sprays.length;
  svg.innerHTML='<g fill="#fffef4">'+sprays[k]+'</g><g fill="none" stroke="#fffff5" stroke-width="1.9">'+more[k]+'</g>';
  return svg;
}

// Hand-painted curved white splash strokes around each mini ball (matching user's reference image!)
function makeMiniSplash(idx){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 120 120');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','mini-splash');
  const variants=[
    '<path d="M24 38 Q16 52 21 67 M28 78 Q34 86 43 90 M84 36 Q93 48 89 64 M75 84 Q86 80 92 71" fill="none" stroke="#fffef8" stroke-width="3.6" stroke-linecap="round"/><circle cx="34" cy="96" r="2.2" fill="#fffef8"/><circle cx="91" cy="30" r="2" fill="#fffef8"/>',
    '<path d="M26 34 Q18 47 22 62 M86 42 Q94 56 87 72 M32 82 Q44 92 58 91" fill="none" stroke="#fffef8" stroke-width="3.5" stroke-linecap="round"/><circle cx="80" cy="28" r="2.3" fill="#fffef8"/><circle cx="22" cy="74" r="1.9" fill="#fffef8"/>',
    '<path d="M22 44 Q17 60 27 74 M82 32 Q94 44 92 60 M68 88 Q82 86 90 76" fill="none" stroke="#fffef8" stroke-width="3.5" stroke-linecap="round"/><circle cx="36" cy="27" r="2.2" fill="#fffef8"/><circle cx="42" cy="92" r="2" fill="#fffef8"/>'
  ];
  svg.innerHTML=variants[idx%variants.length];
  return svg;
}

function focusFloat(d){
  const active=(d.over||d.keyFocus)&&!d.grabbed;
  if(active&&!d.frozen){if(moving)water.drop(d.x,d.y+d.size*.1,d.size*.4,.52)}
  d.frozen=active;d.el.classList.toggle('active',active);
}

// Reusable smooth drag + fling interaction for both main floats and mini balls!
function attachDrag(item, isFloat){
  const el=item.el;
  let dragId=null, startX=0, startY=0, offX=0, offY=0, lastX=0, lastY=0, lastT=0, moved=false, rippleDist=0;

  if(isFloat){
    el.addEventListener('click',e=>{
      if(performance.now()<item.suppressClickUntil){
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },true);
  }

  el.addEventListener('pointerdown',e=>{
    if(e.button!==0||dialog.open)return;
    e.stopPropagation();
    const rect=pool.getBoundingClientRect();
    const px=e.clientX-rect.left, py=e.clientY-rect.top;
    dragId=e.pointerId;
    startX=px; startY=py;
    offX=item.x-px; offY=item.y-py;
    lastX=item.x; lastY=item.y; lastT=performance.now();
    moved=false; rippleDist=0;
    item.grabbed=true; item.coasting=false; item.vx=0; item.vy=0;
    el.setPointerCapture(e.pointerId);
    pointer.x=px; pointer.y=py; pointer.active=true;
    if(moving)water.drop(item.x,item.y,item.radius*.75,.68);
  });

  el.addEventListener('pointermove',e=>{
    if(e.pointerId!==dragId)return;
    e.stopPropagation();
    const rect=pool.getBoundingClientRect();
    const px=e.clientX-rect.left, py=e.clientY-rect.top;
    pointer.x=px; pointer.y=py; pointer.active=true;
    if(!moved && Math.hypot(px-startX,py-startY)>7){
      moved=true;
      el.classList.add('dragging');
      if(isFloat){item.over=false;focusFloat(item);}
    }
    if(!moved)return;

    const padX=(item.size||item.radius*2)*.46+8;
    const padY=(item.height||item.size||item.radius*2)*.46+8;
    const nx=clamp(px+offX,padX,W-padX);
    const ny=clamp(py+offY,padY,H-padY);
    const now=performance.now();
    const dt=Math.max(0.008,(now-lastT)*0.001);
    const dx=nx-lastX, dy=ny-lastY;
    item.vx=lerp(item.vx,clamp(dx/dt,-1250,1250),0.55);
    item.vy=lerp(item.vy,clamp(dy/dt,-1250,1250),0.55);
    item.x=nx; item.y=ny;
    avoidShortcut(item);
    lastX=nx; lastY=ny; lastT=now;

    rippleDist+=Math.hypot(dx,dy);
    if(moving && rippleDist>11){
      water.drop(nx,ny,clamp(item.radius*.62,18,46),clamp(.24+Math.hypot(item.vx,item.vy)/2200,.24,.78));
      rippleDist=0;
    }
    if(isFloat)paint(item); else paintMini(item);
  });

  function finishDrag(e){
    if(e.pointerId!==dragId)return;
    dragId=null;
    if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);
    item.grabbed=false;
    el.classList.remove('dragging');
    if(moved){
      item.suppressClickUntil=performance.now()+280;
      item.coasting=true;
      item.coastRest=0;
      const spd=Math.hypot(item.vx,item.vy);
      if(spd>1150){item.vx*=1150/spd;item.vy*=1150/spd;}
      if(moving)water.drop(item.x,item.y,item.radius*.85,clamp(.45+spd/1600,.45,1.1));
    }else if(isFloat){
      item.over=matchMedia('(hover: hover)').matches&&el.matches(':hover');
      focusFloat(item);
    }
  }
  el.addEventListener('pointerup',finishDrag);
  el.addEventListener('pointercancel',finishDrag);
}

const floatEntries=typeof siteEntry!=='undefined'?[...projects,siteEntry]:[...projects];
const floats=floatEntries.map((p,i)=>{
  const el=entry();el.className='float '+p.kind;
  el.setAttribute('aria-hidden','true');
  const wake=makeWake(i);
  const foxRig=p.layers?(p.layers.rig==='bear'?makeBearRig(p):makeFoxRig(p)):null;
  const toy=foxRig?foxRig.el:picture(p);
  el.append(toy,wake);nav.append(el);
  const d={
    el,wakeEl:wake,foxRig,i,kind:p.kind,isFloat:true,
    x:0,y:0,vx:0,vy:0,size:90,height:90,radius:45,mass:3.2,
    angle:0,dragTilt:0,over:false,keyFocus:false,frozen:false,
    grabbed:false,coasting:false,coastRest:0,suppressClickUntil:0,
    phase:range(0,6.28),wake:range(0,1)
  };
  el.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!d.grabbed){d.over=true;focusFloat(d)}});
  el.addEventListener('pointerleave',()=>{d.over=false;focusFloat(d)});
  attachDrag(d,true);
  return d;
});

// 6 Draggable Hand-Painted Mini Pool Balls (non-rotating lower-right shadow + sky water collar + spinning ball!)
const miniSpecs=[
  {src:'assets/mini-ball-1.png', relW:.048, land:[.12,.51],  port:[.13,.46]},
  {src:'assets/mini-ball-2.png', relW:.042, land:[.44,.20],  port:[.45,.19]},
  {src:'assets/mini-ball-3.png', relW:.045, land:[.375,.86], port:[.36,.88]},
  {src:'assets/mini-ball-4.png', relW:.044, land:[.87,.53],  port:[.86,.56]},
  {src:'assets/mini-ball-5.png', relW:.040, land:[.12,.81],  port:[.14,.87]},
  {src:'assets/mini-ball-1.png', relW:.039, land:[.575,.22], port:[.83,.38]}
];
const miniBalls=miniSpecs.map((spec,idx)=>{
  const el=document.createElement('div');
  el.className='mini-ball';
  const shadow=document.createElement('span');shadow.className='mini-shadow';
  const halo=document.createElement('span');halo.className='mini-halo';
  const img=new Image();img.decoding='sync';img.src=spec.src;img.alt='';img.draggable=false;
  const splash=makeMiniSplash(idx);
  el.append(shadow,halo,splash,img);
  pebbles.append(el);
  const b={
    el,splashEl:splash,spec,idx,isFloat:false,
    x:0,y:0,vx:range(-10,10),vy:range(-10,10),
    size:56,height:56,radius:22,mass:0.75,
    angle:range(-25,25),spin:range(-8,8),
    grabbed:false,coasting:true,phase:range(0,6.28),
    driftAng:range(0,6.28),driftTimer:range(2,5),wake:range(1.2,3.4)
  };
  attachDrag(b,false);
  return b;
});

const allBodies=[...floats,...miniBalls];
const shortcut=$('#scroll-down');
let shortcutTop,shortcutHalfWidth;

function homePositions(portrait){
  return portrait
    ? [[.24,.285],[.19,.73],[.69,.245],[.81,.72],[.50,.71]]
    : [[.215,.282],[.16,.79],[.76,.248],[.795,.745],[.35,.75]];
}

// Reserve space for the rotating artwork, wake and hover shadow.
// The shortcut is anchored to the bottom, so floaters pass above or beside it.
function avoidShortcut(body){
  const gap=Math.max(body.size,body.height)*.78+10;
  const dx=body.x-W/2;
  const across=shortcutHalfWidth+gap-Math.abs(dx);
  const above=body.y+gap-shortcutTop;
  if(across<=0||above<=0)return;
  if(above<=across || shortcutHalfWidth+gap+body.size*.55+8>W/2){
    body.y=shortcutTop-gap;
    if(body.vy>0)body.vy*=-.45;
  }else{
    const side=dx<0?-1:1;
    body.x=W/2+side*(shortcutHalfWidth+gap);
    if(body.vx*side<0)body.vx*=-.45;
  }
}

// Preserve a central band for the greeting. Choose a random destination in each
// object's swimming area, then ease in and out, also drifting gently sideways.
function plan(d){
  const portrait=W/H<1.12;
  const top=d.i===0||d.i===2;
  const minX=portrait?[.18,.18,.62,.62,.40]:[.14,.12,.62,.66,.32];
  const maxX=portrait?[.31,.33,.78,.82,.60]:[.38,.23,.80,.86,.37];
  const x1=Math.max(d.size*.72,W*minX[d.i]);
  const x2=Math.min(W-d.size*.72,W*maxX[d.i]);
  const borderY=H*.5-Math.min(W*(portrait?.104:.058),H*.127)-d.height*.64;
  const near=Math.max(H*(top?.178:.145),d.height*.60+7);
  const far=Math.max(near,Math.min(H*.36,borderY));
  let x=range(x1,x2),y=range(near,far);
  if(d.i===2&&x>.708*W)y=Math.max(y,H*.22);
  if(!top)y=H-y;
  if(d.kind==='surfboard'){
    const clearance=d.size*.82+12;
    if(portrait)y=Math.min(y,shortcutTop-clearance);
    else x=Math.min(x,W*.5-shortcutHalfWidth-clearance);
  }
  d.sx=d.x;d.sy=d.y;d.tx=x;d.ty=y;d.elapsed=0;
  d.arc=range(-1,1)*Math.min(d.size*.057,13);
  d.duration=range(4.4,7.3)+Math.hypot(y-d.sy,x-d.sx)/range(29,48);
}
function paint(d){
  const targetTilt=d.grabbed?clamp(d.vx*.018,-15,15):d.coasting?clamp(d.vx*.014,-11,11):0;
  d.dragTilt=lerp(d.dragTilt,targetTilt,0.22);
  let angle=[3,-8,-6,-15,-4][d.i]+Math.sin(d.phase*.96)*[6,12,6,16,5][d.i]+d.dragTilt;
  if(d.voyageAngleMix>0){
    angle=lerp(angle,d.voyageAngle,d.voyageAngleMix);
  }
  d.angle=angle;
  const bob=(d.grabbed||d.voyageAngleMix>0.05)?0:Math.sin(d.phase*1.63)*d.size*.024;
  d.el.style.setProperty('--angle',angle.toFixed(2)+'deg');
  d.el.style.transform='translate3d('+(d.x-d.size*.5).toFixed(1)+'px,'+(d.y-d.height*.5+bob).toFixed(1)+'px,0)';
  if(d.voyageOpacity!==undefined){
    d.el.style.opacity=d.voyageOpacity<0.999?d.voyageOpacity.toFixed(3):'';
  }
  const r=Math.sin(d.phase*1.92);
  d.wakeEl.style.transform='translate(-50%,-50%) rotate('+(r*8)+'deg) scale('+(1+.036*r)+')';
  d.wakeEl.style.opacity=d.grabbed?0.45:.89+r*.11;
}
function paintMini(b){
  const bob=b.grabbed?0:Math.sin(b.phase*2.1)*b.size*.038;
  b.el.style.setProperty('--bangle',b.angle.toFixed(1)+'deg');
  b.el.style.transform='translate3d('+(b.x-b.size*.5).toFixed(1)+'px,'+(b.y-b.size*.5+bob).toFixed(1)+'px,0)';
  if(b.voyageOpacity!==undefined){
    b.el.style.opacity=b.voyageOpacity<0.999?b.voyageOpacity.toFixed(3):'';
  }
  const r=Math.sin(b.phase*2.4);
  b.splashEl.style.transform='rotate('+(r*7)+'deg) scale('+(1+.045*r)+')';
  b.splashEl.style.opacity=b.grabbed?0.35:.84+r*.14;
}

function layout(){
  box=pool.getBoundingClientRect();W=box.width;H=box.height;
  if(!W||!H)return;
  shortcutTop=shortcut.offsetTop-18;
  shortcutHalfWidth=shortcut.offsetWidth/2;
  water.resize(W,H);water.draw(0,t);
  const portrait=W/H<1.12;
  const initial=homePositions(portrait);
  const relative=portrait?[.155,.158,.228,.132,.220]:[.076,.078,.108,.068,.118];
  const limit=[.140,.144,.184,.128,portrait?.135:.204];
  floats.forEach((d,i)=>{
    d.size=Math.max(38,Math.min(relative[i]*W,limit[i]*H));
    d.height=d.size*[.678,1.0,1.308,1.03,1.0][i];
    d.radius=Math.min(d.size,d.height)*.43;
    d.el.style.setProperty('--size',d.size+'px');
    d.el.style.height=d.height+'px';
    d.x=W*initial[i][0];d.y=H*initial[i][1];
    d.coasting=false;d.grabbed=false;d.vx=0;d.vy=0;
    avoidShortcut(d);plan(d);paint(d);if(d.frozen)focusFloat(d);
  });
  const baseMin=Math.min(W,H);
  miniBalls.forEach(b=>{
    const s=clamp(b.spec.relW*0.78*Math.max(W,baseMin*1.22),28,52);
    b.size=s;b.height=s;b.radius=s*.30;
    b.el.style.setProperty('--bsize',s.toFixed(1)+'px');
    const pos=portrait?b.spec.port:b.spec.land;
    b.x=W*pos[0];b.y=H*pos[1];
    avoidShortcut(b);
    b.vx=range(-12,12);b.vy=range(-12,12);
    paintMini(b);
  });
  trail=null;
}

function bounceWalls(body, padX, padY){
  let hit=false;
  if(body.x<padX){body.x=padX;body.vx=Math.abs(body.vx)*.62;hit=true;}
  else if(body.x>W-padX){body.x=W-padX;body.vx=-Math.abs(body.vx)*.62;hit=true;}
  if(body.y<padY){body.y=padY;body.vy=Math.abs(body.vy)*.62;hit=true;}
  else if(body.y>H-padY){body.y=H-padY;body.vy=-Math.abs(body.vy)*.62;hit=true;}
  if(hit && Math.hypot(body.vx,body.vy)>35){
    water.drop(body.x,body.y,body.radius*.75,.42);
  }
}

function resolveCollisions(){
  for(let i=0;i<allBodies.length;i++){
    const a=allBodies[i];
    for(let j=i+1;j<allBodies.length;j++){
      const b=allBodies[j];
      const dx=b.x-a.x, dy=b.y-a.y;
      const minD=a.radius+b.radius+4;
      const dist=Math.hypot(dx,dy);
      if(dist>=minD||dist<0.001)continue;
      const nx=dx/dist, ny=dy/dist;
      const overlap=minD-dist;

      const aMov=!a.grabbed && !a.frozen;
      const bMov=!b.grabbed && !b.frozen;
      if(!aMov && !bMov)continue;

      const invA=aMov?(1/a.mass):0;
      const invB=bMov?(1/b.mass):0;
      const invSum=invA+invB;
      if(invSum<=0)continue;

      // Separate overlap softly
      const sep=overlap*0.72;
      a.x-=nx*sep*(invA/invSum);
      a.y-=ny*sep*(invA/invSum);
      b.x+=nx*sep*(invB/invSum);
      b.y+=ny*sep*(invB/invSum);

      // Elastic impulse transfer (so dragging/tossing a float bumps mini balls!)
      const rvx=(b.vx||0)-(a.vx||0), rvy=(b.vy||0)-(a.vy||0);
      const vn=rvx*nx+rvy*ny;
      if(vn<0){
        const imp=-(1.62*vn)/invSum;
        if(aMov){a.vx-=imp*invA*nx;a.vy-=imp*invA*ny;if(a.isFloat&&Math.hypot(a.vx,a.vy)>28){a.coasting=true;a.coastRest=0;}}
        if(bMov){b.vx+=imp*invB*nx;b.vy+=imp*invB*ny;if(b.isFloat&&Math.hypot(b.vx,b.vy)>28){b.coasting=true;b.coastRest=0;}}
        if(Math.abs(vn)>45){
          water.drop((a.x+b.x)*.5,(a.y+b.y)*.5,Math.min(a.radius,b.radius)*.8,clamp(Math.abs(vn)/700,.22,.72));
        }
      }else if(a.grabbed||b.grabbed){
        // Gentle push when slowly sliding into a resting ball
        const pusher=a.grabbed?a:b;
        const pushed=a.grabbed?b:a;
        const dir=a.grabbed?1:-1;
        pushed.vx+=nx*dir*125+pusher.vx*0.42;
        pushed.vy+=ny*dir*125+pusher.vy*0.42;
        if(pushed.isFloat){pushed.coasting=true;pushed.coastRest=0;}
      }
    }
  }
}

function moveFloat(d,dt){
  if(d.grabbed){
    d.phase+=dt*.6;
    paint(d);
    return;
  }
  if(d.frozen)return;
  d.phase+=dt;
  if(d.coasting){
    const damp=Math.exp(-2.6*dt);
    d.vx*=damp; d.vy*=damp;
    d.x+=d.vx*dt; d.y+=d.vy*dt;
    bounceWalls(d,d.size*.48+8,d.height*.48+8);
    const spd=Math.hypot(d.vx,d.vy);
    d.wake-=dt*(1+spd/140);
    if(d.wake<=0){
      water.drop(d.x,d.y+d.size*.12,d.size*.42,clamp(.18+spd/1200,.18,.62));
      d.wake=spd>80?0.18:range(1.2,2.4);
    }
    if(spd<16){
      d.coastRest+=dt;
      if(d.coastRest>0.7){
        d.coasting=false;d.vx=0;d.vy=0;
        plan(d);
      }
    }else{
      d.coastRest=0;
    }
    paint(d);
    return;
  }
  d.elapsed+=dt;
  const u=Math.min(d.elapsed/d.duration,1),k=.5-.5*Math.cos(Math.PI*u);
  const prevX=d.x, prevY=d.y;
  d.x=d.sx+(d.tx-d.sx)*k+d.arc*Math.sin(Math.PI*u);
  d.y=d.sy+(d.ty-d.sy)*k+Math.sin(Math.PI*2*u)*d.size*.027;
  d.vx=(d.x-prevX)/Math.max(dt,0.016);
  d.vy=(d.y-prevY)/Math.max(dt,0.016);
  if(u>=1)plan(d);
  d.wake-=dt;
  if(d.wake<=0){
    water.drop(d.x,d.y+d.size*.16,d.size*.46,.18);
    d.wake=range(1.6,3.0);
  }
  paint(d);
}

function moveMini(b,dt){
  b.phase+=dt;
  if(b.grabbed){
    b.angle+=b.vx*dt*0.04;
    paintMini(b);
    return;
  }
  // Gentle buoyant water current drift
  b.driftTimer-=dt;
  if(b.driftTimer<=0){
    b.driftAng+=range(-1.3,1.3);
    b.driftTimer=range(2.2,4.8);
  }
  b.vx+=Math.cos(b.driftAng)*14*dt;
  b.vy+=Math.sin(b.driftAng)*14*dt;

  const damp=Math.exp(-1.95*dt);
  b.vx*=damp; b.vy*=damp;
  b.x+=b.vx*dt; b.y+=b.vy*dt;
  b.angle+=(b.spin+b.vx*.09)*dt;

  // Gently steer away from the center greeting text band unless actively thrown fast
  const spd=Math.hypot(b.vx,b.vy);
  if(spd<95 && W>0 && H>0){
    const gx=W*.5, gy=H*.505;
    const rx=W*(W/H<1.12?.38:.24), ry=H*.115;
    const ndx=(b.x-gx)/rx, ndy=(b.y-gy)/ry;
    const nd=Math.hypot(ndx,ndy);
    if(nd<1.05 && nd>0.01){
      b.vx+=(ndx/nd)*46*dt;
      b.vy+=(ndy/nd)*46*dt;
    }
  }

  bounceWalls(b,b.size*.48+10,b.size*.48+10);
  b.wake-=dt*(1+spd/110);
  if(b.wake<=0){
    water.drop(b.x,b.y,b.size*.34,clamp(.10+spd/1400,.10,.45));
    b.wake=spd>75?0.16:range(2.4,4.6);
  }
  paintMini(b);
}

// Option 1 Voyage Choreography: Bear Leads Dive into Archipelago & Glides Back Home!
let voyage=null;
const bearFloat=floats.find(f=>f.kind==='surfboard')||floats[floats.length-1];

function clearVoyageVisuals(){
  voyage=null;
  pool.classList.remove('is-voyage-out','is-surf-returning');
  floats.forEach(d=>{
    d.voyageTurbo=false;
    d.voyageAngleMix=0;
    d.voyageOpacity=1;
    d.el.style.opacity='';
    d.el.style.visibility='';
  });
  miniBalls.forEach(b=>{
    b.voyageOpacity=1;
    b.el.style.opacity='';
  });
}

function stepVoyage(dt){
  if(!voyage)return;
  voyage.elapsed+=dt;
  const p=clamp(voyage.elapsed/voyage.dur,0,1);

  if(voyage.mode==='exiting'){
    const partEase=p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
    const diveEase=p*p*(1.85-0.85*p);
    voyage.floatsMeta.forEach(m=>{
      const d=m.d;
      d.phase+=dt*1.15;
      if(d===bearFloat){
        d.voyageTurbo=true;
        d.x=lerp(m.sx,m.tx,partEase);
        d.y=lerp(m.sy,m.ty,diveEase);
        // Exact straight-DOWN orientation (-45deg CSS => +90deg heading) matching directory entrance 100%!
        d.voyageAngle=lerp(m.sa,-45,clamp(p*2.6,0,1));
        d.voyageAngleMix=1;
        d.voyageOpacity=1;
      }else{
        d.x=lerp(m.sx,m.tx,partEase);
        d.y=lerp(m.sy,m.ty,partEase);
        d.voyageAngle=m.sa+m.dRot*partEase;
        d.voyageAngleMix=clamp(partEase*0.95,0,1);
        d.voyageOpacity=1-clamp((p-0.46)/0.54,0,0.72);
      }
    });
    voyage.miniMeta.forEach(m=>{
      const b=m.b;
      b.phase+=dt*1.2;
      b.x=lerp(m.sx,m.tx,partEase);
      b.y=lerp(m.sy,m.ty,partEase);
      b.angle+=b.spin*dt*2.4;
      b.voyageOpacity=1-clamp((p-0.40)/0.55,0,0.78);
    });
    voyage.wakeClock-=dt;
    if(voyage.wakeClock<=0 && bearFloat && !voyage.handoffFired && bearFloat.y<H+bearFloat.height*0.35){
      water.drop(bearFloat.x, bearFloat.y-bearFloat.height*0.22, bearFloat.size*0.36, 0.72);
      voyage.wakeClock=0.068;
    }
    // Atomic 1-bear handoff: the EXACT frame cover bear clears the bottom seam, hide it & pass baton to directory bear!
    if(!voyage.handoffFired && bearFloat && (bearFloat.y>=H+bearFloat.height*0.50 || p>=1)){
      voyage.handoffFired=true;
      bearFloat.el.style.visibility='hidden';
      if(voyage.onBearCleared) voyage.onBearCleared();
    }
    if(p>=1){
      voyage=null;
    }
  }else if(voyage.mode==='entering'){
    const envRaw=clamp(voyage.elapsed/voyage.envDur,0,1);
    const envEase=1-Math.pow(1-envRaw,3);
    if(voyage.bearLaunched){
      voyage.bearElapsed+=dt;
    }
    const raw=voyage.bearLaunched?clamp(voyage.bearElapsed/voyage.bearDur,0,1):0;
    const easeOut=1-Math.pow(1-raw,3);
    // Hold exact straight-UP (+135deg) while crossing the bottom seam, then smoothly carve into resting pose!
    const carveT=clamp((raw-0.24)/0.72,0,1);
    const carveOut=carveT<0.5?2*carveT*carveT:1-Math.pow(-2*carveT+2,2)/2;
    voyage.floatsMeta.forEach(m=>{
      const d=m.d;
      d.phase+=dt;
      if(d===bearFloat){
        d.voyageTurbo=voyage.bearLaunched&&raw<0.66;
        d.x=lerp(m.sx,m.tx,easeOut);
        d.y=lerp(m.sy,m.ty,easeOut);
        d.voyageAngle=lerp(m.sa,m.ta,carveOut);
        d.voyageAngleMix=1-clamp((raw-0.82)/0.18,0,1);
        d.voyageOpacity=1;
      }else{
        d.x=lerp(m.sx,m.tx,envEase);
        d.y=lerp(m.sy,m.ty,envEase);
        d.voyageAngle=lerp(m.sa,m.ta,envEase);
        d.voyageAngleMix=1-envEase;
        d.voyageOpacity=lerp(0.32,1,clamp(envRaw*1.65,0,1));
      }
    });
    voyage.miniMeta.forEach(m=>{
      const b=m.b;
      b.phase+=dt;
      b.x=lerp(m.sx,m.tx,envEase);
      b.y=lerp(m.sy,m.ty,envEase);
      b.angle+=b.spin*dt*1.5;
      b.voyageOpacity=lerp(0.25,1,clamp(envRaw*1.7,0,1));
    });
    voyage.wakeClock-=dt;
    if(voyage.wakeClock<=0 && bearFloat && voyage.bearLaunched && raw>0.04 && raw<0.85){
      water.drop(bearFloat.x, bearFloat.y+bearFloat.height*0.20, bearFloat.size*0.32, 0.54*(1-raw*0.4));
      voyage.wakeClock=0.085;
    }
    if(!voyage.landSplash && voyage.bearLaunched && raw>=0.84 && bearFloat){
      voyage.landSplash=true;
      water.drop(bearFloat.x, bearFloat.y, bearFloat.size*0.48, 0.72);
    }
    if(envRaw>=1 && voyage.bearLaunched && raw>=1){
      clearVoyageVisuals();
      floats.forEach(d=>{d.coasting=false;d.vx=0;d.vy=0;plan(d);});
    }
  }
}

function prepareExit(onBearCleared){
  if(!W||!H)layout();
  pool.classList.add('is-voyage-out');
  floats.forEach(d=>{
    d.over=false;d.keyFocus=false;d.grabbed=false;d.coasting=false;
    focusFloat(d);
  });
  if(bearFloat) bearFloat.el.style.visibility='';
  const bearStartX=bearFloat?bearFloat.x:W*0.5;
  const bearMargin=bearFloat?bearFloat.size*0.65:110;
  const bearExitX=clamp(bearStartX,bearMargin,W-bearMargin);
  const dirs=[[-105,-118,-11],[-126,-52,-14],[102,-122,12],[128,-54,20]];
  const floatsMeta=floats.map((d,i)=>{
    if(d===bearFloat){
      return {d,sx:d.x,sy:d.y,tx:bearExitX,ty:H+d.height*0.64,sa:d.angle||-4,dRot:0};
    }
    const v=dirs[i]||[0,-90,0];
    const scale=clamp(W/1440,0.62,1.15);
    return {d,sx:d.x,sy:d.y,tx:d.x+v[0]*scale,ty:d.y+v[1]*scale,sa:d.angle||0,dRot:v[2]};
  });
  const miniMeta=miniBalls.map(b=>{
    const dx=(b.x<W*0.5?-1:1)*clamp(W*0.055,34,76);
    const dy=-clamp(H*0.08,36,78);
    return {b,sx:b.x,sy:b.y,tx:b.x+dx,ty:b.y+dy};
  });
  if(bearFloat){
    water.drop(bearFloat.x, bearFloat.y+bearFloat.height*0.08, bearFloat.size*0.56, 1.05);
  }
  const dur=0.40;
  voyage={mode:'exiting',elapsed:0,dur,wakeClock:0.03,floatsMeta,miniMeta,handoffFired:false,onBearCleared:onBearCleared||null};
  poolVisible=true;
  start();
  return {
    bearXRatio:bearExitX/Math.max(1,W),
    bearX:bearStartX,
    bearY:bearFloat?bearFloat.y:H*0.78,
    bearSize:bearFloat?bearFloat.size:170
  };
}

function prepareReturn(fromBearXRatio){
  if(!W||!H)layout();
  pool.classList.remove('is-voyage-out');
  const portrait=W/H<1.12;
  const initial=homePositions(portrait);
  const bearMargin=bearFloat?bearFloat.size*0.65:110;
  const enterX=clamp((fromBearXRatio??0.50)*W, bearMargin, W-bearMargin);
  const dirs=[[-88,-84,-9],[-104,-40,-12],[86,-86,10],[106,-44,16]];
  const floatsMeta=floats.map((d,i)=>{
    const hx=W*initial[i][0], hy=H*initial[i][1];
    const restAng=[3,-8,-6,-15,-4][i]||0;
    if(d===bearFloat){
      // Park completely below seam & hidden until directory bear finishes clearing its top edge!
      return {d,sx:enterX,sy:H+d.height*0.56,tx:hx,ty:hy,sa:135,ta:restAng};
    }
    const v=dirs[i]||[0,-70,0];
    const scale=clamp(W/1440,0.62,1.15);
    return {d,sx:hx+v[0]*scale,sy:hy+v[1]*scale,tx:hx,ty:hy,sa:restAng+v[2],ta:restAng};
  });
  const miniMeta=miniBalls.map(b=>{
    const pos=portrait?b.spec.port:b.spec.land;
    const hx=W*pos[0], hy=H*pos[1];
    const dx=(hx<W*0.5?-1:1)*clamp(W*0.045,28,62);
    const dy=-clamp(H*0.06,28,58);
    return {b,sx:hx+dx,sy:hy+dy,tx:hx,ty:hy};
  });
  // Strictly hide cover bear until directory bear has exited!
  if(bearFloat) bearFloat.el.style.visibility='hidden';
  pool.classList.add('is-surf-returning');
  voyage={mode:'entering',elapsed:0,envDur:0.74,bearLaunched:false,bearElapsed:0,bearDur:0.64,wakeClock:0.04,landSplash:false,floatsMeta,miniMeta};
  stepVoyage(0);
  floats.forEach(paint);
  miniBalls.forEach(paintMini);
  poolVisible=true;
  start();
}

function launchReturnBear(){
  if(!voyage||voyage.mode!=='entering'||voyage.bearLaunched)return;
  voyage.bearLaunched=true;
  voyage.bearElapsed=0;
  if(bearFloat){
    bearFloat.el.style.visibility='';
    water.drop(bearFloat.x, Math.min(H-20, bearFloat.y), bearFloat.size*0.46, 0.78);
  }
  start();
}

function resetIdle(){
  clearVoyageVisuals();
  layout();
  start();
}

window.__poolHero={
  prepareExit,
  prepareReturn,
  launchReturnBear,
  finishExit:()=>{
    if(bearFloat) bearFloat.el.style.visibility='hidden';
    voyage=null;
  },
  resetIdle,
  drop:(x,y,r,s)=>{if(moving)water.drop(x,y,r,s);},
  getBearState:()=>bearFloat?{x:bearFloat.x,y:bearFloat.y,size:bearFloat.size,angle:bearFloat.angle}:null
};

function tick(now){
  frame=0;
  if(!moving||(!poolVisible&&!voyage)||dialog.open||document.hidden)return;
  const dt=Math.min(.06,(now-last)*.001);
  if(dt>=.014){
    t+=dt;last=now;
    if(voyage){
      stepVoyage(dt);
    }else{
      floats.forEach(d=>moveFloat(d,dt));
      miniBalls.forEach(b=>moveMini(b,dt));
      resolveCollisions();
      allBodies.forEach(avoidShortcut);
    }
    floats.forEach(d=>{
      paint(d);
      if(d.foxRig)d.foxRig.update(dt,d);
    });
    miniBalls.forEach(paintMini);
    water.draw(dt,t);
  }
  frame=requestAnimationFrame(tick);
}
function start(){
  if(!frame&&moving&&(poolVisible||voyage)&&!document.hidden&&!dialog.open){last=performance.now()-17;frame=requestAnimationFrame(tick)}
}
function disturb(e){
  if(!moving||dialog.open)return;
  const rect=pool.getBoundingClientRect();
  const x=e.clientX-rect.left,y=e.clientY-rect.top;
  pointer.x=x;pointer.y=y;pointer.active=true;
  const press=e.type==='pointerdown';
  if(press||!trail){
    water.drop(x,y,press?30:21,press?1.55:.58);
  }else{
    const dx=x-trail.x,dy=y-trail.y,dist=Math.hypot(dx,dy);
    if(dist<3)return;
    const count=Math.min(16,Math.ceil(dist/8));
    const r=clamp(19+dist*.14,19,29);
    for(let i=1;i<=count;i++)water.drop(trail.x+dx*i/count,trail.y+dy*i/count,r,.27);
  }
  trail={x,y};
}
pool.addEventListener('pointermove',disturb);
pool.addEventListener('pointerdown',disturb);
pool.addEventListener('pointerleave',()=>{trail=null;pointer.active=false});
for(const evt of ['pointercancel','pointerup'])pool.addEventListener(evt,()=>{trail=null});
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)start();
});
if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
    poolVisible=entries[0].isIntersecting;
    if(poolVisible){
      if(!voyage&&!pool.classList.contains('is-voyage-out')&&bearFloat){
        bearFloat.el.style.visibility='';
      }
      start();
    }
  },{threshold:.02}).observe(pool);
}
window.addEventListener('poolreturn',()=>{
  trail=null;pointer.active=false;
  clearVoyageVisuals();
  floats.forEach(d=>{d.over=false;d.keyFocus=false;d.grabbed=false;focusFloat(d)});
  layout();start();
});
new ResizeObserver(layout).observe(pool);
layout();start();
})();
