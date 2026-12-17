(()=>{
'use strict';
const beach=document.getElementById('beach');
if(!beach)return;

const shoreCanvas=document.getElementById('shore-wave');
const toolsHost=document.getElementById('beach-tools');
const dustHost=document.getElementById('beach-dust');
const foxBtn=document.getElementById('beach-fox-btn');
const foxQuote=document.getElementById('fox-quote');
const resumeBtn=document.getElementById('beach-resume-btn');
const toDirBtn=document.getElementById('beach-to-dir');
const toTopBtn=document.getElementById('beach-to-top');
const titleEl=document.getElementById('beach-skills-title-text');

const cfg=(typeof beachConfig!=='undefined'&&beachConfig)||{};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const range=(a,b)=>a+Math.random()*(b-a);

if(titleEl&&cfg.title)titleEl.textContent=cfg.title;

function showBeachToast(msg){
  let t=document.querySelector('.site-toast');
  if(!t){t=document.createElement('div');t.className='site-toast';document.body.append(t);}
  t.textContent=msg;
  t.classList.add('show');
  clearTimeout(t._timer);
  t._timer=setTimeout(()=>t.classList.remove('show'),2600);
}

// ========== Official Brand Vector SVGs Imprinted Directly Into Sand ==========
// Sources: Figma & OpenAI/Codex (Simple Icons), Blender (Wikimedia Commons Blender_logo_no_text.svg), Claude (@lobehub/icons claude.svg)
const toolMarks={
  figma:`<svg class="beach-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
    <g filter="url(#sand-imprint)" fill="#000">
      <path d="M15.852 8.981h-4.588V0h4.588c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.491-4.49 4.491M12.735 7.51h3.117c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019h-3.117zm0 1.471H8.148c-2.476 0-4.49-2.014-4.49-4.49S5.672 0 8.148 0h4.588v8.981zm-4.587-7.51c-1.665 0-3.019 1.355-3.019 3.019s1.354 3.02 3.019 3.02h3.117V1.471zm4.587 15.019H8.148c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h4.588v8.98zM8.148 8.981c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h3.117V8.981zM8.172 24c-2.489 0-4.515-2.014-4.515-4.49s2.014-4.49 4.49-4.49h4.588v4.441c0 2.503-2.047 4.539-4.563 4.539m-.024-7.51a3.023 3.023 0 0 0-3.019 3.019c0 1.665 1.365 3.019 3.044 3.019c1.705 0 3.093-1.376 3.093-3.068v-2.97zm7.704 0h-.098c-2.476 0-4.49-2.014-4.49-4.49s2.014-4.49 4.49-4.49h.098c2.476 0 4.49 2.014 4.49 4.49s-2.014 4.49-4.49 4.49m-.097-7.509c-1.665 0-3.019 1.355-3.019 3.019s1.355 3.019 3.019 3.019h.098c1.665 0 3.019-1.355 3.019-3.019s-1.355-3.019-3.019-3.019z"/>
    </g>
  </svg>`,
  blender:`<svg class="beach-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
    <g filter="url(#sand-imprint)" fill="#000">
      <g transform="translate(0 2.19) scale(0.1326)">
        <g transform="matrix(.281 0 0 .281 -41.8 -43.7)">
          <g transform="matrix(11.1 0 0 11.1 -2215 4153)">
            <path d="m243-334c0.106-1.89 1.03-3.56 2.43-4.74 1.37-1.16 3.21-1.87 5.23-1.87 2.01 0 3.85 0.709 5.22 1.87 1.4 1.18 2.32 2.85 2.43 4.74 0.106 1.94-0.675 3.75-2.04 5.09-1.4 1.36-3.38 2.22-5.61 2.22s-4.22-0.854-5.61-2.22c-1.37-1.34-2.15-3.14-2.04-5.08z" fill-rule="nonzero"/>
            <path d="m231-330c0.013 0.74 0.249 2.18 0.603 3.3 0.744 2.38 2.01 4.58 3.76 6.51 1.8 1.99 4.02 3.59 6.58 4.73 2.69 1.19 5.61 1.8 8.64 1.8 3.03-4e-3 5.95-0.624 8.64-1.83 2.56-1.15 4.78-2.75 6.58-4.75 1.76-1.95 3.02-4.15 3.76-6.53 0.375-1.2 0.612-2.42 0.707-3.64 0.093-1.2 0.054-2.41-0.117-3.62-0.334-2.35-1.15-4.56-2.4-6.56-1.14-1.85-2.62-3.46-4.38-4.82l4e-3 -3e-3 -17.7-13.6c-0.016-0.012-0.029-0.025-0.046-0.036-1.16-0.892-3.12-0.889-4.39 5e-3 -1.29 0.904-1.44 2.4-0.29 3.34l-5e-3 5e-3 7.39 6.01-22.5 0.024h-0.03c-1.86 2e-3 -3.65 1.22-4 2.77-0.364 1.57 0.9 2.88 2.84 2.88l-3e-3 7e-3 11.4-0.022-20.4 15.6c-0.026 0.019-0.054 0.039-0.078 0.058-1.92 1.47-2.54 3.92-1.33 5.46 1.23 1.57 3.84 1.58 5.78 9e-3l11.1-9.1s-0.162 1.23-0.149 1.96zm28.6 4.11c-2.29 2.33-5.5 3.66-8.96 3.66-3.47 6e-3 -6.68-1.3-8.97-3.63-1.12-1.14-1.94-2.44-2.45-3.83-0.497-1.37-0.69-2.82-0.562-4.28 0.121-1.43 0.547-2.8 1.23-4.03 0.668-1.21 1.59-2.31 2.72-3.24 2.23-1.81 5.06-2.8 8.02-2.8 2.97-4e-3 5.8 0.969 8.03 2.78 1.13 0.924 2.05 2.02 2.72 3.23 0.683 1.23 1.11 2.59 1.23 4.03 0.126 1.46-0.067 2.91-0.564 4.28-0.508 1.4-1.33 2.7-2.45 3.84z" fill-rule="nonzero"/>
          </g>
        </g>
      </g>
    </g>
  </svg>`,
  codex:`<svg class="beach-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
    <g filter="url(#sand-imprint)" fill="#000">
      <path d="M22.282 9.821a6 6 0 0 0-.516-4.91a6.05 6.05 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a6 6 0 0 0-3.998 2.9a6.05 6.05 0 0 0 .743 7.097a5.98 5.98 0 0 0 .51 4.911a6.05 6.05 0 0 0 6.515 2.9A6 6 0 0 0 13.26 24a6.06 6.06 0 0 0 5.772-4.206a6 6 0 0 0 3.997-2.9a6.06 6.06 0 0 0-.747-7.073M13.26 22.43a4.48 4.48 0 0 1-2.876-1.04l.141-.081l4.779-2.758a.8.8 0 0 0 .392-.681v-6.737l2.02 1.168a.07.07 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494M3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085l4.783 2.759a.77.77 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646M2.34 7.896a4.5 4.5 0 0 1 2.366-1.973V11.6a.77.77 0 0 0 .388.677l5.815 3.354l-2.02 1.168a.08.08 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.08.08 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667m2.01-3.023l-.141-.085l-4.774-2.782a.78.78 0 0 0-.785 0L9.409 9.23V6.897a.07.07 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.8.8 0 0 0-.393.681zm1.097-2.365l2.602-1.5l2.607 1.5v2.999l-2.597 1.5l-2.607-1.5Z"/>
    </g>
  </svg>`,
  claude:`<svg class="beach-tool-svg" viewBox="0 0 24 24" aria-hidden="true">
    <g filter="url(#sand-imprint)" fill="#000" fill-rule="evenodd">
      <path d="M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z"/>
    </g>
  </svg>`
};

// ========== 1. Build 4 Sand-Imprinted Tool Logos ==========
const toolDefs=cfg.tools||[
  {id:'figma',name:'Figma',x:0.145,y:0.63,rot:-7},
  {id:'blender',name:'Blender',x:0.345,y:0.60,rot:6},
  {id:'codex',name:'Codex',x:0.185,y:0.80,rot:7},
  {id:'claude',name:'Claude',x:0.390,y:0.79,rot:-6}
];

function spawnSandDust(x,y,count=7){
  if(!dustHost||reduced.matches)return;
  for(let i=0;i<count;i++){
    const s=document.createElement('span');
    s.className='sand-speck';
    const sz=range(3.2,6.2);
    s.style.width=sz.toFixed(1)+'px';
    s.style.height=sz.toFixed(1)+'px';
    s.style.left=(x+range(-24,24)).toFixed(1)+'px';
    s.style.top=(y+range(-12,14)).toFixed(1)+'px';
    s.style.setProperty('--dx',range(-32,32).toFixed(1)+'px');
    s.style.setProperty('--dy',range(-24,12).toFixed(1)+'px');
    dustHost.append(s);
    s.addEventListener('animationend',()=>s.remove(),{once:true});
  }
}

let BW=0, BH=0;
const tools=toolDefs.map((def,i)=>{
  const btn=document.createElement('div');
  btn.className='beach-tool';
  btn.tabIndex=0;
  btn.setAttribute('role','button');
  btn.setAttribute('aria-label',def.name);
  btn.style.setProperty('--rot',def.rot+'deg');
  btn.style.setProperty('--td',(60+i*60)+'ms');
  btn.innerHTML=`
    <div class="beach-tool-stamp">
      ${toolMarks[def.id]||''}
      <span class="beach-tool-label">${def.name}</span>
    </div>`;
  toolsHost.append(btn);
  return {
    id:def.id, name:def.name,
    rx:def.x, ry:def.y, rot:def.rot,
    el:btn,
    x:0, y:0, vx:0, vy:0,
    customPos:false, dragging:false,
    dx:0, dy:0, lastX:0, lastY:0, lastT:0
  };
});

function layoutTools(){
  BW=beach.clientWidth||window.innerWidth;
  BH=beach.clientHeight||window.innerHeight;
  const portrait=BW<900||BH>BW;
  const portraitSpots=[
    {rx:0.18,ry:0.56},{rx:0.46,ry:0.54},
    {rx:0.21,ry:0.71},{rx:0.48,ry:0.70}
  ];
  tools.forEach((t,i)=>{
    if(!t.customPos){
      const sp=portrait?portraitSpots[i%portraitSpots.length]:t;
      t.x=BW*sp.rx;
      t.y=BH*sp.ry;
    }else{
      t.x=clamp(t.x,64,BW-64);
      t.y=clamp(t.y,BH*0.44,BH-56);
    }
    t.el.style.setProperty('--tx',t.x.toFixed(1)+'px');
    t.el.style.setProperty('--ty',t.y.toFixed(1)+'px');
  });
}

let slideRaf=0;
function stepToolInertia(){
  let moving=false;
  for(const t of tools){
    if(t.dragging)continue;
    if(Math.hypot(t.vx,t.vy)>0.35){
      moving=true;
      t.x+=t.vx;
      t.y+=t.vy;
      t.vx*=0.85;
      t.vy*=0.85;
      const minX=64, maxX=BW-64, minY=BH*0.41, maxY=BH-54;
      if(t.x<minX){t.x=minX;t.vx=-t.vx*0.35;}
      if(t.x>maxX){t.x=maxX;t.vx=-t.vx*0.35;}
      if(t.y<minY){t.y=minY;t.vy=-t.vy*0.35;}
      if(t.y>maxY){t.y=maxY;t.vy=-t.vy*0.35;}
      t.el.style.setProperty('--tx',t.x.toFixed(1)+'px');
      t.el.style.setProperty('--ty',t.y.toFixed(1)+'px');
    }else{
      t.vx=0;t.vy=0;
    }
  }
  if(moving)slideRaf=requestAnimationFrame(stepToolInertia);
  else slideRaf=0;
}

tools.forEach(t=>{
  t.el.addEventListener('pointerdown',e=>{
    if(e.button&&e.button!==0)return;
    e.stopPropagation();
    const r=beach.getBoundingClientRect();
    const px=e.clientX-r.left, py=e.clientY-r.top;
    t.dragging=true;
    t.customPos=true;
    t.vx=0;t.vy=0;
    t.dx=t.x-px;t.dy=t.y-py;
    t.lastX=px;t.lastY=py;t.lastT=performance.now();
    t.el.classList.add('is-dragging');
    t.el.setPointerCapture(e.pointerId);
    spawnSandDust(t.x,t.y+10,5);
  });
  t.el.addEventListener('pointermove',e=>{
    if(!t.dragging)return;
    const r=beach.getBoundingClientRect();
    const px=e.clientX-r.left, py=e.clientY-r.top;
    const now=performance.now();
    const dt=Math.max(8,now-t.lastT);
    t.vx=clamp((px-t.lastX)*(16/dt),-20,20);
    t.vy=clamp((py-t.lastY)*(16/dt),-20,20);
    t.lastX=px;t.lastY=py;t.lastT=now;
    t.x=clamp(px+t.dx,64,BW-64);
    t.y=clamp(py+t.dy,BH*0.41,BH-52);
    t.el.style.setProperty('--tx',t.x.toFixed(1)+'px');
    t.el.style.setProperty('--ty',t.y.toFixed(1)+'px');
  });
  const endDrag=()=>{
    if(!t.dragging)return;
    t.dragging=false;
    t.el.classList.remove('is-dragging');
    t.rot=clamp(t.rot+range(-3,3),-11,11);
    t.el.style.setProperty('--rot',t.rot.toFixed(1)+'deg');
    spawnSandDust(t.x,t.y+12,7);
    if(!slideRaf&&Math.hypot(t.vx,t.vy)>0.5)slideRaf=requestAnimationFrame(stepToolInertia);
  };
  t.el.addEventListener('pointerup',endDrag);
  t.el.addEventListener('pointercancel',endDrag);
});

// ========== 2. Interactive Fox Under Tall Palm Tree ==========
const quotes=cfg.foxQuotes||['椰子树下改一稿 ~','脚下沙滩可以点下载简历哦','先喝口椰汁再对齐 1px'];
let quoteIdx=0, quoteTimer=0;
if(foxBtn&&foxQuote){
  foxBtn.addEventListener('click',()=>{
    foxBtn.classList.remove('is-boop');
    void foxBtn.offsetWidth;
    foxBtn.classList.add('is-boop');
    foxQuote.textContent=quotes[quoteIdx%quotes.length];
    quoteIdx++;
    foxQuote.classList.add('is-show');
    clearTimeout(quoteTimer);
    quoteTimer=setTimeout(()=>foxQuote.classList.remove('is-show'),2400);
  });
}

// ========== 3. Carved-in-Sand Resume Download Link at Fox's Feet ==========
if(resumeBtn){
  const textNode=resumeBtn.querySelector('text');
  if(textNode&&cfg.resumeLabel)textNode.textContent=cfg.resumeLabel;
  if(cfg.resumeUrl){
    resumeBtn.href=cfg.resumeUrl;
    if(/^https?:\/\//i.test(cfg.resumeUrl)){
      resumeBtn.target='_blank';
      resumeBtn.rel='noopener noreferrer';
    }else{
      resumeBtn.setAttribute('download',cfg.resumeFilename||'Lu-个人简历.pdf');
    }
  }else{
    resumeBtn.addEventListener('click',e=>{
      e.preventDefault();
      showBeachToast('简历入口已预留 · 放入 PDF 并在 projects.js 的 beachConfig.resumeUrl 填入链接即可下载');
    });
  }
}

// ========== 4. Navigation Buttons on Beach & Directory ==========
if(toDirBtn){
  toDirBtn.addEventListener('click',()=>{
    if(window.__luVoyage)window.__luVoyage.go(1);
    else document.getElementById('directory')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
}
if(toTopBtn){
  toTopBtn.addEventListener('click',()=>{
    if(window.__luVoyage)window.__luVoyage.go(0);
    else window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
  });
}
const mapToBeachBtn=document.getElementById('map-to-beach');
if(mapToBeachBtn){
  mapToBeachBtn.addEventListener('click',e=>{
    e.stopPropagation();
    if(window.__luVoyage)window.__luVoyage.go(2);
    else beach.scrollIntoView({behavior:reduced.matches?'instant':'smooth'});
  });
}

// ========== 5. Ultra-Soft Ambient Tide Shimmer Over Painted Shoreline ==========
let shoreCtx=shoreCanvas?shoreCanvas.getContext('2d'):null;
let shoreVisible=false, shoreRaf=0, shoreW=0, shoreH=0, shoreDpr=1;

function resizeShore(){
  if(!shoreCanvas)return;
  const r=shoreCanvas.getBoundingClientRect();
  shoreW=Math.max(1,Math.round(r.width));
  shoreH=Math.max(1,Math.round(r.height));
  shoreDpr=Math.min(window.devicePixelRatio||1,2);
  shoreCanvas.width=Math.round(shoreW*shoreDpr);
  shoreCanvas.height=Math.round(shoreH*shoreDpr);
}

function drawShore(now){
  if(!shoreVisible||!shoreCtx||reduced.matches){shoreRaf=0;return;}
  const t=now*0.001;
  shoreCtx.save();
  shoreCtx.setTransform(shoreDpr,0,0,shoreDpr,0,0);
  shoreCtx.clearRect(0,0,shoreW,shoreH);

  // Subtle sunlit water breathing over the painted wet shoreline (no hard geometric strokes!)
  const wash=0.5+0.5*Math.sin(t*0.85);
  const baseY=shoreH*(0.68+wash*0.14);
  const segs=44;
  const waveAt=(x,ph)=>
    baseY
    +Math.sin(x*0.0042+ph)*11
    +Math.cos(x*0.0085-ph*0.7)*5
    +Math.sin((x/shoreW)*Math.PI*2.4+0.4)*14;

  shoreCtx.beginPath();
  shoreCtx.moveTo(0,0);
  shoreCtx.lineTo(shoreW,0);
  for(let i=segs;i>=0;i--){
    const x=(i/segs)*shoreW;
    shoreCtx.lineTo(x,waveAt(x,t*0.55));
  }
  shoreCtx.closePath();
  const grad=shoreCtx.createLinearGradient(0,shoreH*0.25,0,baseY+18);
  grad.addColorStop(0,'rgba(44,206,244,0)');
  grad.addColorStop(0.66,`rgba(110,234,252,${(0.08+wash*0.09).toFixed(3)})`);
  grad.addColorStop(0.92,`rgba(235,253,255,${(0.16+wash*0.15).toFixed(3)})`);
  grad.addColorStop(1,`rgba(255,254,246,${(0.24+wash*0.18).toFixed(3)})`);
  shoreCtx.fillStyle=grad;
  shoreCtx.fill();

  shoreCtx.restore();
  shoreRaf=requestAnimationFrame(drawShore);
}

function startShore(){
  if(shoreVisible&&!shoreRaf&&!reduced.matches){
    shoreRaf=requestAnimationFrame(drawShore);
  }
}

// Start fetching the beach while the visitor is still on the map.
function loadBeachArt(){
  if(beach.classList.contains('has-art'))return;
  const fox=beach.querySelector('.beach-fox-base');
  fox.src=fox.dataset.src;
  beach.classList.add('has-art');
}
if('IntersectionObserver' in window){
  const preload=new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting)return;
    preload.disconnect();
    loadBeachArt();
  },{rootMargin:'0px 0px '+Math.round(innerHeight*0.8)+'px 0px'});
  preload.observe(beach);
}

function onEnter(){
  loadBeachArt();
  beach.classList.add('is-entered');
  layoutTools();
  resizeShore();
  startShore();
}

if('IntersectionObserver' in window){
  new IntersectionObserver(entries=>{
    shoreVisible=entries[0].isIntersecting && entries[0].intersectionRatio>0;
    if(shoreVisible)onEnter();
  },{threshold:0.06}).observe(beach);
}else{
  shoreVisible=true;
  onEnter();
}

new ResizeObserver(()=>{
  layoutTools();
  resizeShore();
}).observe(beach);

layoutTools();
resizeShore();

window.__beachScene={onEnter};
})();
