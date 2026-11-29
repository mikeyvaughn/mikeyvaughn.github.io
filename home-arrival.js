/* A single mobile greeting, anchored to the rendered h in the hero surname. */
(() => {
  const mobile=matchMedia('(max-width:760px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const hero=document.querySelector('#home.hero'),name=document.querySelector('#hero-title>span');
  if(!hero||!name||!mobile.matches||reduced.matches)return;
  let art,layer,raf=0,finished=false,elapsed=0,previous=0,anchor;
  const size=46,height=size*.8,tail=size*.696;
  const stop=()=>{finished=true;cancelAnimationFrame(raf);layer?.remove();};
  function measure(){
    const node=name.firstChild,index=node?.textContent.indexOf('h');
    if(!node||index<0)return null;
    const range=document.createRange();range.setStart(node,index);range.setEnd(node,index+1);
    const r=range.getBoundingClientRect(),root=hero.getBoundingClientRect(),s=getComputedStyle(name);
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const metrics=ctx.measureText('h');
    // Range includes font ascent/descent. Locate the actual ascender, not the line box.
    const top=r.bottom-(metrics.fontBoundingBoxDescent??parseFloat(s.fontSize)*.23)-metrics.actualBoundingBoxAscent;
    return{x:r.left-root.left+r.width*.18,y:top-root.top,width:root.width};
  }
  const cubic=(a,b,c,d,t)=>{const u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};};
  const ease=t=>t*t*(3-2*t);
  function position(t){
    const a=anchor;
    if(t<1700){const p=t/1700;return cubic({x:a.width+size*.5,y:Math.max(20,a.y-12)},{x:a.width*.74,y:Math.max(10,a.y-76)},{x:a.x-30,y:a.y-38},{x:a.x,y:a.y},ease(p));}
    if(t<3100)return{x:a.x,y:a.y};
    const p=Math.min(1,(t-3100)/1600);
    return cubic({x:a.x,y:a.y},{x:a.x-22,y:Math.max(8,a.y-58)},{x:a.width*.8,y:Math.max(4,a.y-84)},{x:a.width+size,y:Math.max(8,a.y-34)},ease(p));
  }
  function frame(time){
    if(finished)return;
    if(!mobile.matches||reduced.matches||hero.getBoundingClientRect().top < -120){stop();return;}
    if(document.hidden){previous=0;raf=requestAnimationFrame(frame);return;}
    elapsed+=previous?Math.min(50,time-previous):0;previous=time;
    if(elapsed<650){raf=requestAnimationFrame(frame);return;}
    const t=elapsed-650,p=position(t),rest=t>=1700&&t<3100;
    art.dataset.phase=rest?'rest':t<1700?'arrival':'departure';
    const fade=Math.min(1,t/180,Math.max(0,(4700-t)/240));
    const settle=rest?1:Math.max(0,1-Math.abs(t-1700)/350);
    const opening=rest?.46+.035*Math.sin(t*.003):.64+.3*Math.sin(t*.018);
    art.style.setProperty('--wing-open',String(opening));art.style.setProperty('--wing-right-open',String(opening));
    const next=position(Math.min(4700,t+12));
    const bank=rest?0:Math.max(-22,Math.min(22,(next.x-p.x)*1.5))*(1-settle);
    art.style.opacity=String(fade);
    art.style.transform=`translate3d(${p.x-size*.5}px,${p.y-tail}px,0) rotate(${bank}deg)`;
    if(t>=4700){stop();return;}
    raf=requestAnimationFrame(frame);
  }
  async function start(){
    await document.fonts?.ready;
    const image=new Image();image.src='assets/monarch-natural-color-textured.png';try{await image.decode();}catch{return;}
    if(finished||!mobile.matches||reduced.matches||scrollY>100)return;
    anchor=measure();const original=document.querySelector('.header-band .mfv-butterfly');if(!anchor||!original)return;
    layer=document.createElement('div');layer.className='home-arrival-surface';layer.setAttribute('aria-hidden','true');
    layer.style.cssText='position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:3';
    art=original.cloneNode(true);art.className='mfv-butterfly home-arrival-monarch';art.removeAttribute('hidden');
    art.style.cssText=`position:absolute;left:0;top:0;width:${size}px;height:${height}px;opacity:0;transition:none;pointer-events:none;transform-origin:50% 87%`;
    art.querySelectorAll('[id]').forEach(e=>{const old=e.id,next='arrival-'+old;e.id=next;art.querySelectorAll(`[href="#${old}"]`).forEach(n=>n.setAttribute('href','#'+next));art.querySelectorAll('[clip-path]').forEach(n=>{if(n.getAttribute('clip-path')===`url(#${old})`)n.setAttribute('clip-path',`url(#${next})`);});});
    for(const e of art.querySelectorAll('.monarch-cream')){e.style.opacity='0';e.setAttribute('opacity','0');e.setAttribute('visibility','hidden');}
    for(const e of art.querySelectorAll('.monarch-color')){e.style.opacity='1';e.setAttribute('opacity','1');e.setAttribute('visibility','visible');}
    if(getComputedStyle(hero).position==='static')hero.style.position='relative';
    layer.append(art);hero.append(layer);raf=requestAnimationFrame(frame);
  }
  addEventListener('resize',()=>{if(!finished&&art){anchor=measure();if(!anchor)stop();}},{passive:true});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
  addEventListener('pagehide',stop,{once:true});
  start();
})();
