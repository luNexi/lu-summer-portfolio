// Only the multi-file offline preview needs same-origin texture data.
let localTextures;
function loadLocalTextures(){
  if(!localTextures){
    localTextures=new Promise(resolve=>{
      const script=document.createElement('script');
      script.src='local-water.js';
      script.onload=script.onerror=()=>resolve(window.localWaterImages || {});
      document.head.append(script);
    });
  }
  return localTextures;
}

// A damped height field. Supports multiple independent pool/map water instances.
function makeWater(pool, opts) {
  const cfg = opts || {};
  const canvas = cfg.canvas || document.querySelector('#surface');
  const flatCanvas = cfg.flat || document.querySelector('#ripples');
  const withTitle = cfg.withTitle !== false;
  const wide=new Image(), tall=new Image(), title=new Image();
  const wideSrc = cfg.wideSrc || 'assets/wide.jpg?v=20261216r';
  const tallSrc = cfg.tallSrc || 'assets/tall.jpg?v=20261216r';
  wide.decoding='async'; tall.decoding='async'; title.decoding='async';
  if (withTitle) title.fetchPriority='high';
  let wideStarted=false, tallStarted=false, titleStarted=false, bootStarted=false;
  async function loadImg(img, src, high){
    if(location.protocol==='file:' && !src.startsWith('data:')){
      const textures=await loadLocalTextures();
      src=textures[src.split('?')[0]] || src;
    }
    if(high) img.fetchPriority='high';
    img.src=src;
    return img.decode().catch(()=>new Promise(res=>{
      if(img.complete && img.naturalWidth) return res();
      img.addEventListener('load',()=>res(),{once:true});
      img.addEventListener('error',()=>res(),{once:true});
    }));
  }
  function ensureOrientation(portrait){
    if(portrait){
      if(!tallStarted){
        tallStarted=true;
        return loadImg(tall, tallSrc, withTitle).then(()=>{if(ready&&W){resizeTexture();draw(0,0);}});
      }
      return tall.complete ? Promise.resolve() : tall.decode().catch(()=>{});
    }else{
      if(!wideStarted){
        wideStarted=true;
        return loadImg(wide, wideSrc, withTitle).then(()=>{if(ready&&W){resizeTexture();draw(0,0);}});
      }
      return wide.complete ? Promise.resolve() : wide.decode().catch(()=>{});
    }
  }
  const gl = canvas.getContext('webgl',{alpha:false, antialias:false, depth:false, preserveDrawingBuffer:false});
  let W,H,cols,rows,h,prev,field,ratio,acc=0,ready=false,render,resizeTexture;
  // The print beneath the moving surface contains the tiles (and optional greeting lettering).
  const basin=document.createElement('canvas');
  function buildPool(){
    basin.width=Math.round(W*ratio);
    basin.height=Math.round(H*ratio);
    const ctx=basin.getContext('2d');
    ctx.scale(basin.width/W,basin.height/H);
    ctx.imageSmoothingQuality='high';
    const portrait=W/H<1.12;
    const bgImg=portrait?tall:wide;
    if(bgImg.naturalWidth){
      ctx.drawImage(bgImg,0,0,W,H);
    }else{
      const g=ctx.createLinearGradient(0,0,0,H);
      g.addColorStop(0,'#17a3e6');g.addColorStop(0.5,'#22bee9');g.addColorStop(1,'#34d4f2');
      ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      ensureOrientation(portrait);
    }
    if (!withTitle || !title.naturalWidth) return;
    const tw=Math.min(W*(portrait?.73:.437),H*.891);
    const th=tw*title.height/title.width;
    ctx.save();
    ctx.translate(W*.5,H*.508);
    ctx.rotate(-.044);
    ctx.shadowColor='rgba(10,124,212,.52)';
    ctx.shadowOffsetX=tw*.006*ratio;
    ctx.shadowOffsetY=tw*.014*ratio;
    ctx.drawImage(title,-tw/2,-th/2,tw,th);
    ctx.restore();

    // Tapered gouache marks and an irregular reflection on either side of the words.
    ctx.save();
    ctx.translate(W*.5,H*.505);
    ctx.scale(tw/1000,tw/1000);
    ctx.rotate(-.044);
    const paint=(ink,path)=>{ctx.fillStyle=ink;ctx.fill(new Path2D(path))};
    paint('#fffdf4','M-529 -66 Q-558 -83 -551 -90 Q-542 -99 -528 -77 Q-522 -70 -529 -66 M-546 -42 Q-586 -42 -585 -52 C-581 -64 -557 -58 -543 -48 Q-541 -42 -546 -42 M-541 -22 Q-576 4 -578 -10 Q-579 -21 -541 -26Z');
    ctx.restore();
  }
  // Project sunlight through the slopes of crossing swells. Where refracted
  // rays converge on the tiles they form a moving band of light. Store its
  // intensity in the free blue channel of the ripple buffer for both renderers.
  let sunlight;
  function makeSunlight(){
    const unit=Math.max(70,Math.min(164,Math.sqrt(W*H)*.136))/gap;
    const pad=Math.ceil(unit*.46),nx=cols+2*pad,ny=rows+2*pad;
    const intensity=new Float32Array(cols*rows);
    const soft=new Float32Array(cols*rows);
    const freq=2*Math.PI/unit;
    // direction, relative wavelength, focusing strength, speed, phase
    const swells=[
      [.28,1.10,.72,.56,1.8],[1.68,1.04,.73,-.61,4.6],
      [2.49,1.62,.55,.48,1.1],[.94,.87,.47,-.84,.8],
      [-.32,.73,.36,.87,4.2],[2.01,.64,.29,1.03,2.9],
      [1.25,2.75,.37,.36,2.4],[-.86,.48,.14,-1.04,3.1]
    ].map(([angle,len,focus,speed,phase])=>{
      const dx=Math.cos(angle),dy=Math.sin(angle),q=freq/len;
      const sinX=new Float32Array(nx),cosX=new Float32Array(nx);
      for(let i=0;i<nx;i++){
        sinX[i]=Math.sin((i-pad)*dx*q+phase);
        cosX[i]=Math.cos((i-pad)*dx*q+phase);
      }
      return {sinX,cosX,stepY:dy*q,speed,ax:dx*focus/q,ay:dy*focus/q};
    });
    const X=new Float32Array(nx),Y=new Float32Array(nx);
    const quiet=matchMedia('(prefers-reduced-motion: reduce)');
    let lastLight=-1;
    return time=>{
      if(lastLight>=0&&(quiet.matches||time-lastLight<.031))return;
      lastLight=time;
      intensity.fill(0);
      for(let j=0;j<ny;j++){
        X.fill(0);Y.fill(0);
        for(const s of swells){
          const phase=(j-pad)*s.stepY+s.speed*time;
          const cy=Math.cos(phase),sy=Math.sin(phase);
          for(let i=0;i<nx;i++){
            const wave=cy*s.sinX[i]+sy*s.cosX[i];
            X[i]+=s.ax*wave;Y[i]+=s.ay*wave;
          }
        }
        for(let i=0;i<nx;i++){
          const x=i-pad+X[i],y=j-pad+Y[i];
          if(x<0||x>=cols-1||y<0||y>=rows-1)continue;
          const ix=x|0,iy=y|0,u=x-ix,v=y-iy,k=ix+iy*cols;
          intensity[k]+=(1-u)*(1-v);
          intensity[k+1]+=u*(1-v);
          intensity[k+cols]+=(1-u)*v;
          intensity[k+cols+1]+=u*v;
        }
      }
      for(let i=1;i<intensity.length-1;i++){
        soft[i]=(intensity[i-1]+2*intensity[i]+intensity[i+1])*.25;
      }
      for(let i=cols;i<intensity.length-cols;i++){
        const flux=(soft[i-cols]+2*soft[i]+soft[i+cols])*.25;
        field[4*i+2]=Math.min(255,Math.max(0,Math.round(69*(flux-.28))));
      }
    };
  }

  let gap=4;
  function resize(w,hgt){
    W=w; H=hgt;
    gap=Math.max(3,Math.sqrt(W*H/110000));
    cols=Math.ceil(W/gap)+2; rows=Math.ceil(H/gap)+2;
    h=new Float32Array(cols*rows);prev=h.slice();
    field=new Uint8Array(cols*rows*4);field.fill(128);
    if(cfg.sunlight)for(let i=2;i<field.length;i+=4)field[i]=0;
    ratio=Math.min(Math.max(1.4,devicePixelRatio||1),1.7,Math.sqrt(2400000/W/H));
    if(cfg.sunlight)sunlight=makeSunlight();
    if(ready)resizeTexture();
  }
  function drop(x,y,r,force){
    const cx=x/gap+1,cy=y/gap+1,d=r/gap;
    for(let j=Math.max(1,Math.floor(cy-d));j<=Math.min(rows-2,cy+d);j++){
      for(let i=Math.max(1,Math.floor(cx-d));i<=Math.min(cols-2,cx+d);i++){
        const b=1-((i-cx)**2+(j-cy)**2)/(d*d);
        if(b<=0)continue;
        h[j*cols+i]+=force*b*b*b;
      }
    }
  }
  function step(){
    for(let y=1;y<rows-1;y++){
      let p=y*cols+1;
      const end=p+cols-2;
      for(;p<end;p++){
        const v=h[p];
        const lap=h[p-1]+h[p+1]+h[p-cols]+h[p+cols]-4*v;
        prev[p]=v+.964*(v-prev[p])+.455*lap;
      }
    }
    const swap=h;h=prev;prev=swap;
  }
  function draw(dt,t) {
    if(!ready||!W)return;
    acc+=Math.min(dt,.07);
    while(acc>=1/60){step();acc-=1/60}
    for(let i=cols+1,n=cols*(rows-1)-1;i<n;i++){
      field[i*4]=Math.min(255,Math.max(0,128.5+(h[i+1]-h[i-1])*97));
      field[i*4+1]=Math.min(255,Math.max(0,128.5+(h[i+cols]-h[i-cols])*97));
    }
    if(sunlight)sunlight(t);
    render(t);
  }
  const vs='attribute vec2 pos; varying vec2 uv; void main(){uv=vec2(pos.x,-pos.y)*.5+.5;gl_Position=vec4(pos,0.,1.);}';
  const fs=`
    precision highp float;
    varying vec2 uv;
    uniform sampler2D scene,slope;
    uniform vec2 size;
    uniform float time;
    uniform float sun;
    void main(){
      vec2 p=uv*size;
      float t=time*.66;
      vec2 waves=texture2D(slope,uv).rg*(255./128.)-1.;
      vec2 a=vec2(sin(p.y*.036+t),cos(p.x*.035+t*.8));
      vec2 b=vec2(cos(dot(p,vec2(.017,.026))-t*.83),sin(dot(p,vec2(-.017,.041))+t*1.08));
      vec2 current=vec2(sin(.017*p.x+.011*p.y-t),cos(.014*p.x-.021*p.y+t*1.33));
      vec2 dist=min(p,size-p);
      float edge=min(dist.x,dist.y);
      float water=smoothstep(0.,8.,edge);
      float k=clamp(min(size.x,size.y)/610.,.51,1.2);
      vec2 swell=(a*.78+b*.81+current*.98)*k;
      vec2 lens=waves*(28.*k)/(1.+.66*length(waves));
      vec2 offset=water*(swell+lens);
      vec3 col=texture2D(scene,uv+offset/size).rgb;
      // Gentle live sunlit caustic sparkle dancing softly across shallow water
      float caustA=sin(p.x*.022+p.y*.014+t*1.15)*cos(p.x*.015-p.y*.024-t*.92);
      float caustB=sin(p.x*.013-p.y*.019+t*.78)*sin(p.y*.021+t*1.05);
      float caust=smoothstep(.42,.95,caustA*.55+caustB*.45)*water*smoothstep(.45,.78,col.g);
      col+=vec3(.075,.072,.042)*caust;
      if(sun>0.){
        float flux=texture2D(slope,uv+(swell*2.+lens*1.5)/size).b;
        float band=smoothstep(.09,.88,flux);
        float light=water*sun*smoothstep(.27,.78,col.g);
        col*=1.-light*.055*(1.-band);
        col=mix(col,vec3(.91,1.,.99),light*(.35*band+.07*flux));
      }
      float bright=dot(waves,vec2(-.62,-.78));
      float reflection=smoothstep(.19,.50,bright);
      col=mix(col,vec3(.32,.87,1.),smoothstep(.14,.82,-bright)*water*.26);
      col=mix(col,vec3(1.,.99,.94),water*(.58*reflection+.085*smoothstep(.02,.24,bright)));
      gl_FragColor=vec4(col,1.);
    }
`;
  function useGL(){
    const program=gl.createProgram();
    for(const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const loc=n=>gl.getUniformLocation(program,n);
    const pos=gl.getAttribLocation(program,'pos');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    ['scene','slope'].forEach((name,i)=>{
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);

      gl.uniform1i(loc(name),i);
    });
    gl.uniform1f(loc('sun'),cfg.sunlight||0);
    const time=loc('time');
    resizeTexture=()=>{
      buildPool();

      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,basin);
      gl.activeTexture(gl.TEXTURE1);
      canvas.width=Math.round(W*ratio);canvas.height=Math.round(H*ratio);
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.uniform2f(loc('size'),W,H);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,cols,rows,0,gl.RGBA,gl.UNSIGNED_BYTE,field);
    };
    render=t=>{
      gl.uniform1f(time,t%6000);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,cols,rows,gl.RGBA,gl.UNSIGNED_BYTE,field);
      gl.drawArrays(gl.TRIANGLES,0,3);
    };
    canvas.hidden=false;
    if (flatCanvas) flatCanvas.hidden=true;
  }
  function useCanvas(){
    const flat=flatCanvas;
    flat.hidden=false;canvas.hidden=true;
    const ctx=flat.getContext('2d');
    let bg,output,w,hgt,glints;
    const glow=document.createElement('canvas');
    const lightCtx=glow.getContext('2d');
    resizeTexture=()=>{
      const scale=Math.min(1,Math.sqrt(750000/(W*H)));
      w=flat.width=Math.round(W*scale);hgt=flat.height=Math.round(H*scale);
      buildPool();
      ctx.drawImage(basin,0,0,w,hgt);
      try{bg=ctx.getImageData(0,0,w,hgt).data;output=ctx.createImageData(w,hgt)}
      catch{bg=null;ctx.clearRect(0,0,w,hgt)}
      if(sunlight || !bg){
        glow.width=cols;glow.height=rows;
        glints=lightCtx.createImageData(cols,rows);
      }
    };
    // Overlay the same light field even on file:// when pixel reads are blocked.
    function lightOverlay(){
      if(!sunlight && bg)return;
      const pixels=glints.data;
      for(let i=0;i<pixels.length;i+=4){
        const focus=field[i+2]/255;
        pixels[i]=221;pixels[i+1]=252;pixels[i+2]=255;
        const ripple=bg?0:Math.hypot(field[i]-128,field[i+1]-128);
        pixels[i+3]=Math.max(0,focus-.12)*110*(cfg.sunlight||0)+Math.min(116,ripple*1.1);
      }
      lightCtx.putImageData(glints,0,0);
      ctx.drawImage(glow,0,0,w,hgt);
    }
    render=t=>{
      if(!bg){
        ctx.drawImage(basin,0,0,w,hgt);
        lightOverlay();return;
      }
      const data=output.data;
      for(let j=0;j<hgt;j++){
        const row=Math.floor(j*rows/hgt)*cols,drift=Math.sin(j*.03+t)*2;
        for(let i=0;i<w;i++){
          const k=(row+Math.floor(i*cols/w))*4;
          const dx=field[k]-128,dy=field[k+1]-128;
          const x=Math.max(0,Math.min(w-1,Math.round(i+drift+dx*.17)));
          const y=Math.max(0,Math.min(hgt-1,Math.round(j+dy*.17)));
          const s=(y*w+x)*4,d=(j*w+i)*4;
          const light=Math.max(0,-(dx+dy)*.24);
          data[d]=bg[s]+light;data[d+1]=bg[s+1]+light;data[d+2]=bg[s+2]+light;data[d+3]=255;
        }
      }
      ctx.putImageData(output,0,0);
      lightOverlay();
    };
  }
  function start(){
    try{if(gl&&!gl.isContextLost())useGL();else useCanvas()}
    catch(error){console.warn(error);useCanvas()}
    ready=true;if(W){resizeTexture();draw(0,0)}
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();start()});
  canvas.addEventListener('webglcontextrestored',start);
  function load(){
    if(bootStarted)return;
    bootStarted=true;
    const initW=W||pool.clientWidth||window.innerWidth||1280;
    const initH=H||pool.clientHeight||window.innerHeight||720;
    const initPortrait=initW/Math.max(1,initH)<1.12;
    const jobs=[ensureOrientation(initPortrait)];
    if(withTitle && !titleStarted){
      titleStarted=true;
      jobs.push(loadImg(title, 'assets/greeting.png', true));
    }
    Promise.all(jobs).then(start).catch(()=>{
      const bgImg=initPortrait?tall:wide;
      if(bgImg.naturalWidth&&(!withTitle||title.naturalWidth)){useCanvas();ready=true;if(W)resizeTexture();}
    });
  }
  if(!cfg.defer) load();
  return {resize,drop,draw,load};
}
