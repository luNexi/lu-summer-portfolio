(()=>{
'use strict';
const $=id=>document.getElementById(id);
const chapters=[...projects].sort((a,b)=>a.dirOrder-b.dirOrder);
const allChapters=(typeof siteEntry!=='undefined'&&works[siteEntry.id])?[...chapters,siteEntry]:chapters;
const page=$('detail'), viewer=$('lightbox'), box=viewer.querySelector('.viewport');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const homeTitle=document.title;
const icon=(path)=>'<svg aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
const wake=`<svg class="wake" viewBox="0 0 100 100" aria-hidden="true" fill="#fffefa">
 <path d="M13 27 Q-5 52 19 76 Q-1 59 7 37 Z M17 16 Q24 9 37 8 Q25 11 19 18Z M64 10 Q86 17 89 35 Q83 20 64 10 M87 71 Q89 66 91 53 Q96 65 87 71 M71 85 Q46 98 25 79 Q44 103 71 85 M20 28 Q2 48 20 65 Q8 46 20 28 M77 71 Q83 69 85 55 Q81 67 77 71"/>
 <circle cx="84" cy="17" r="2.4"/><circle cx="8" cy="71" r="2"/><circle cx="13" cy="78" r="1.3"/>
 </svg>`;
const safe=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const back=icon('M20 12H4m7-7-7 7 7 7');
const up=icon('M12 20V4m-7 7 7-7 7 7');
const jump=y=>window.scrollTo({top:y,behavior:'instant'});
function render(p,idx,restore){
  document.title=p.title+' — Lu';
  const groups=works[p.id];
  page.innerHTML=`
    <img class="detail-palm" src="assets/palm-tree.png" alt="" aria-hidden="true" draggable="false">
    <aside class="rail">
      <a href="#/directory" class="homeLink" aria-label="返回作品目录" data-tip="返回目录" style="--ri:0">${back}</a>
      <nav class="modules" aria-label="切换作品模块">
        ${chapters.map((c,ci)=>`
          <a href="${c.url}" aria-label="${c.title}" data-tip="${safe(c.title)}" style="--ri:${ci+1}"${c===p?' aria-current="page"':''}>
            <div class="swimIcon">${wake}<img src="${c.image}" alt=""></div>
          </a>`).join('')}
        ${typeof siteEntry!=='undefined'?`
          <a class="site-link" href="${siteEntry.url||'#'}"${/^https?:\/\//i.test(siteEntry.url||'')?' target="_blank" rel="noopener noreferrer"':''} aria-label="${siteEntry.title}" data-tip="${safe(siteEntry.title)}" style="--ri:${chapters.length+1}"${siteEntry===p?' aria-current="page"':''}>
            <div class="swimIcon">${wake}<img src="${siteEntry.image}" alt=""></div>
          </a>`:''}
      </nav>
      <div class="utilities"><button id="top" aria-label="回到顶部" data-tip="回到顶部">${up}</button></div>
    </aside>
    <div class="rail-tip" aria-hidden="true"></div>
    <article class="sequence" aria-label="${p.title}" tabindex="0">
      ${groups.map((g,i)=>`
        <section aria-label="${safe(g.name)}">
          ${g.boards.map((b,j)=>`<button class="art" type="button" aria-label="放大查看${safe(b.title)}"><img src="${b.src}" alt="${safe(g.name+' · '+b.title)}" width="1920" height="${b.height}" loading="${i===idx&&j<2?'eager':'lazy'}" decoding="async" draggable="false"></button>`).join('')}
        </section>`).join('')}
    </article>`;
  const rail=page.querySelector('.rail');
  const tip=page.querySelector('.rail-tip');
  let tipEl=null;
  const placeTip=el=>{
    if(!el||!tip)return;
    const icon=el.querySelector('.swimIcon');
    const ir=(icon||el).getBoundingClientRect();
    tip.textContent=el.dataset.tip||'';
    tip.style.left=Math.round(ir.right+(icon?6:12))+'px';
    tip.style.top=Math.round(ir.top+ir.height/2)+'px';
    tip.classList.add('is-show');
  };
  const hideTip=()=>{tipEl=null;if(tip)tip.classList.remove('is-show');};
  rail.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch')return;
    const t=e.target.closest('[data-tip]');
    if(!t||t===tipEl)return;
    tipEl=t;
    placeTip(t);
  });
  rail.addEventListener('pointerout',e=>{
    if(!tipEl)return;
    const rel=e.relatedTarget;
    if(rel&&tipEl.contains(rel))return;
    const next=rel&&rel.closest?.('[data-tip]');
    if(next&&rail.contains(next))return;
    hideTip();
  });
  rail.addEventListener('focusin',e=>{
    const t=e.target.closest('[data-tip]');
    if(t&&t.matches(':focus-visible')){tipEl=t;placeTip(t);}
  });
  rail.addEventListener('focusout',()=>hideTip());
  rail.addEventListener('scroll',()=>{if(tipEl)placeTip(tipEl);},{passive:true});
  const strip=page.querySelector('.sequence');
  strip.focus({preventScroll:true});
  strip.scrollTop=restore??strip.children[idx].offsetTop;
  strip.addEventListener('scroll',syncTop,{passive:true});
  syncTop();
}
function syncTop(){
  const topBtn=$('top'), seq=page.querySelector('.sequence');
  if(!page.hidden&&topBtn&&seq)topBtn.hidden=seq.scrollTop<160;
}

page.addEventListener('click',e=>{
  const siteLink=e.target.closest('a.site-link');
  if(siteLink&&(!siteEntry||!siteEntry.url)){
    e.preventDefault();
    let t=document.querySelector('.site-toast');
    if(!t){t=document.createElement('div');t.className='site-toast';document.body.append(t);}
    t.textContent=(siteEntry?.title||'Web设计')+' · 请在 projects.js 的 siteEntry.url 填入官网链接';
    t.classList.add('show');
    clearTimeout(t._timer);t._timer=setTimeout(()=>t.classList.remove('show'),2600);
    return;
  }
  const button=e.target.closest('button');
  if(!button)return;
  if(button.id==='top'){
    page.querySelector('.sequence').scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
    return;
  }
  // Keep the clicked detail in view while magnifying the entire strip.
  const rect=page.querySelector('.sequence section').getBoundingClientRect();
  const center=button.getBoundingClientRect();
  const x=e.detail?e.clientX:center.x+center.width/2;
  const y=e.detail?e.clientY:center.y+center.height/2;
  const full=document.createElement('div');
  full.className='fullStrip';
  page.querySelectorAll('.art img').forEach(img=>full.append(img.cloneNode()));
  box.replaceChildren(full);
  viewer.showModal();
  const ratio=full.offsetWidth/rect.width;
  box.scrollLeft=(x-rect.left)*ratio-box.clientWidth/2;
  box.scrollTop=(y-rect.top)*ratio-box.clientHeight/2;
  box.focus({preventScroll:true});
});
let drag=null;
box.onpointerdown=e=>{
  drag=null;
  if(e.pointerType!=='mouse'||e.button!==0)return;
  drag={x:e.clientX,y:e.clientY,left:box.scrollLeft,top:box.scrollTop,moved:false};
  box.setPointerCapture(e.pointerId);
};
box.onpointermove=e=>{
  if(!drag||!e.buttons)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(Math.abs(dx)+Math.abs(dy)>4)drag.moved=true;
  if(drag.moved){box.scrollLeft=drag.left-dx;box.scrollTop=drag.top-dy}
};
box.onpointercancel=()=>{drag=null};
box.onclick=()=>{if(!drag?.moved)viewer.close();drag=null};
$('dismiss').onclick=()=>viewer.close();
viewer.onclose=()=>{drag=null;box.replaceChildren()};

history.scrollRestoration='manual';
const path=()=>location.hash.slice(2).split('/');
let activeModuleId=null;
let transToken=0, transTimer=0, transRaf=0;

function clearTransition(){
  clearTimeout(transTimer);
  cancelAnimationFrame(transRaf);
  page.classList.remove('is-sheet-in','is-sheet-out','is-switching');
  const dir=$('directory');
  if(dir)dir.classList.remove('is-sheet-out','is-sheet-return-from','is-sheet-return-to');
}

function route(restore,isInit=false){
  if(viewer.open)viewer.close();
  const pc=$('postcard-dialog');if(pc&&pc.open)pc.close();
  const prevId=activeModuleId;
  const wasOpen=!!prevId;
  clearTransition();
  const token=++transToken;

  const [id,part]=path();
  const p=allChapters.find(c=>c.id===id);
  const idx=p&&works[p.id][Number(part)-1]?Number(part)-1:0;
  const pool=$('pool'), dir=$('directory'), beach=$('beach');

  if(p){
    activeModuleId=p.id;
    const fromDir=!isInit&&!wasOpen&&!reduced.matches&&dir&&!dir.hidden&&window.scrollY>(dir.offsetTop||window.innerHeight)*0.45;
    if(fromDir){
      dir.classList.add('is-sheet-out');
      page.hidden=false;
      page.classList.add('is-sheet-in');
      render(p,idx,restore);
      transTimer=setTimeout(()=>{
        if(token!==transToken)return;
        clearTransition();
        pool.hidden=true;
        dir.hidden=true;
        if(beach)beach.hidden=true;
        document.documentElement.classList.add('reading');
        const seq=page.querySelector('.sequence');
        if(seq)seq.focus({preventScroll:true});
      },430);
      return;
    }

    pool.hidden=true;
    if(dir)dir.hidden=true;
    if(beach)beach.hidden=true;
    page.hidden=false;
    document.documentElement.classList.add('reading');
    render(p,idx,restore);
    if(wasOpen&&!reduced.matches){
      page.classList.add('is-switching');
      transTimer=setTimeout(()=>{
        if(token===transToken)page.classList.remove('is-switching');
      },250);
    }
    return;
  }

  activeModuleId=null;
  document.title=homeTitle;
  const dirTop=(dir&&!dir.hidden?dir.offsetTop:0)||window.innerHeight;
  const targetY=typeof restore==='number'?restore:(id==='directory'?dirTop:0);
  const toDir=!isInit&&wasOpen&&!reduced.matches&&dir&&(id==='directory'||targetY>dirTop*0.45)&&!page.hidden;

  document.documentElement.classList.remove('reading');
  pool.hidden=false;
  if(dir)dir.hidden=false;
  if(beach)beach.hidden=false;
  const y=typeof restore==='number'?restore:(id==='directory'?(dir?dir.offsetTop:window.innerHeight):0);
  jump(y);
  window.dispatchEvent(new CustomEvent('poolreturn',{detail:{y}}));

  if(toDir){
    dir.classList.add('is-sheet-return-from');
    void dir.offsetWidth;
    transRaf=requestAnimationFrame(()=>{
      if(token!==transToken)return;
      dir.classList.remove('is-sheet-return-from');
      dir.classList.add('is-sheet-return-to');
      page.classList.add('is-sheet-out');
    });
    transTimer=setTimeout(()=>{
      if(token!==transToken)return;
      page.hidden=true;
      page.replaceChildren();
      clearTransition();
    },360);
    return;
  }

  page.hidden=true;
  page.replaceChildren();
}
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#/"]');
  if(!link||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;
  e.preventDefault();
  const curY=!activeModuleId?window.scrollY:(page.querySelector('.sequence')?.scrollTop??0);
  history.replaceState({y:curY},'',location.href);
  if(location.hash!==link.hash)history.pushState({},'',link.hash);
  route();
});
window.addEventListener('popstate',e=>route(e.state?.y));
if(location.hash.startsWith('#/'))route(undefined,true);
})();
