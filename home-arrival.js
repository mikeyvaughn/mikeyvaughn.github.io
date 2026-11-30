/* A single mobile greeting, anchored to the rendered h in the hero surname. */
(() => {
  const mobile=matchMedia('(max-width:760px)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const hero=document.querySelector('#home.hero'),name=document.querySelector('#hero-title>span');
  if(!hero||!name||!mobile.matches||reduced.matches)return;
  let art,layer,raf=0,finished=false,elapsed=0,previous=0,anchor,phase=0,bank=0,departureStarted=false;
  const size=46,height=size*.8,tail=size*.696;
  const approach=4200,perch=1800,departure=4200,end=approach+perch+departure;
  const stop=()=>{finished=true;cancelAnimationFrame(raf);layer?.remove();};
  function measure(){
    const node=name.firstChild,index=node?.textContent.indexOf('h');
    if(!node||index<0)return null;
    const range=document.createRange();range.setStart(node,index);range.setEnd(node,index+1);
    const r=range.getBoundingClientRect(),root=hero.getBoundingClientRect(),s=getComputedStyle(name);
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const metrics=ctx.measureText('h');
    // Do not route across an earlier line when accessibility or narrow widths wrap the name.
    const first=document.createRange();first.setStart(document.querySelector('#hero-title').firstChild,0);first.setEnd(document.querySelector('#hero-title').firstChild,1);
    if(r.top-first.getBoundingClientRect().top>parseFloat(s.fontSize)*.65)return null;
    const label=hero.querySelector('.section-kicker').getBoundingClientRect();
    const sky=Math.max(9,label.top-root.top-12);
    // Range includes font ascent/descent. Locate the actual ascender, not the line box.
    const top=r.bottom-(metrics.fontBoundingBoxDescent??parseFloat(s.fontSize)*.23)-metrics.actualBoundingBoxAscent;
    return{x:r.left-root.left+r.width*.18,y:top-root.top,width:root.width,sky,inset:root.left,viewport:document.documentElement.clientWidth};
  }
  const cubic=(a,b,c,d,t)=>{const u=1-t;return{x:u*u*u*a.x+3*u*u*t*b.x+3*u*t*t*c.x+t*t*t*d.x,y:u*u*u*a.y+3*u*u*t*b.y+3*u*t*t*c.y+t*t*t*d.y};};
  const ease=t=>t*t*(3-2*t);
  function position(t){
    const a=anchor;
    if(t<approach){
      const p=t/approach;
      // Enter already moving, sweep inward without reversing, then brake into contact.
      const q=1-Math.pow(1-p,1.65),envelope=Math.sin(Math.PI*p)**2;
      const point=cubic({x:a.width+size*.7,y:a.sky},{x:a.width-12,y:a.sky},{x:a.x+12,y:a.sky+6},{x:a.x,y:a.y},q);
      // Small, low-frequency air drift fades out completely before touchdown.
      point.x+=2.5*Math.sin(p*Math.PI*2.3)*envelope*(1-p);
      point.y+=3*Math.sin(p*Math.PI*2.6)*envelope*(1-p);
      return point;
    }
    if(t<approach+perch)return{x:a.x,y:a.y};
    const raw=Math.min(1,(t-approach-perch)/departure);
    const p=raw-.035*Math.sin(raw*Math.PI*2)*Math.sin(raw*Math.PI);
    // Reverse the incoming arc and reflect it around the landing point.
    const incoming=position(approach*(1-p));
    const exitSpan=(a.x+size*1.5)/(a.width+size*.7-a.x);
    const point={x:a.x-(incoming.x-a.x)*exitSpan,y:incoming.y};
    return point;
  }
  function frame(time){
    if(finished)return;
    if(!mobile.matches||reduced.matches||hero.getBoundingClientRect().top < -120){stop();return;}
    if(document.hidden){previous=0;raf=requestAnimationFrame(frame);return;}
    const delta=previous?Math.min(50,time-previous):0;elapsed+=delta;previous=time;
    if(elapsed<650){raf=requestAnimationFrame(frame);return;}
    const t=elapsed-650,p=position(t),rest=t>=approach&&t<approach+perch;
    art.dataset.phase=rest?'rest':t<approach?'arrival':'departure';
    const fade=Math.min(1,t/300);
    // Match the ambient butterflies: asymmetric wingbeats followed by brief glides.
    const departing=t>=approach+perch;
    if(departing&&!departureStarted){phase=0;departureStarted=true;}
    const wingTime=departing?t-approach-perch:t;
    const cycle=wingTime%2200,glide=ease(Math.max(0,Math.min(1,(cycle-1200)/220)))*(1-ease(Math.max(0,Math.min(1,(cycle-1980)/220))));
    phase+=delta/(350+28*Math.sin(t*.0017))*Math.PI*2*(1-glide);
    const q=((phase/(Math.PI*2))%1+1)%1;
    const beat=q<.56?.98-.74*ease(q/.56):.24+.74*ease((q-.56)/.44);
    const settle=rest?1:t<approach?ease(Math.max(0,(t-approach+650)/650)):1-ease(Math.min(1,(t-approach-perch)/500));
    const flying=beat*(1-glide)+.96*glide;
    const opening=flying*(1-settle)+(.9+.08*Math.cos((t-approach)*.0035))*settle;
    const lift=.14*(1-opening)*(1-glide)*(1-settle);
    const asymmetry=Math.max(-.045,Math.min(.045,bank*.0015))*(1-settle);
    art.style.setProperty('--wing-open',String(opening*(1-asymmetry)));art.style.setProperty('--wing-right-open',String(opening*(1+asymmetry)));
    art.style.setProperty('--wing-lift',String(lift));art.style.setProperty('--wing-right-lift',String(-lift));
    art.style.setProperty('--hindwing-lag',`${.45*Math.sin(phase-.25)*(1-glide)*(1-settle)}deg`);
    const next=position(Math.min(end,t+20));
    const heading=Math.atan2(next.x-p.x,Math.max(.2,Math.abs(next.y-p.y)))*180/Math.PI*(departing?.36:.3);
    const target=heading*(1-settle),turn=target-bank;
    const change=turn*(1-Math.exp(-delta/550));bank+=Math.max(-100*delta/1000,Math.min(100*delta/1000,change));
    if(rest&&Math.abs(bank)<.05)bank=0;
    // A restrained upward pulse accompanies takeoff strokes, settling into the glide.
    const strokeLift=departing?1.1*(1-Math.cos(phase))*(1-glide)*(1-settle):0;
    art.style.opacity=String(fade);
    art.style.transform=`translate3d(${p.x-size*.5}px,${p.y-tail-strokeLift}px,0) rotate(${bank*(1-settle)}deg)`;
    if(t>=end){stop();return;}
    raf=requestAnimationFrame(frame);
  }
  async function start(){
    await document.fonts?.ready;
    const image=new Image();image.src='assets/monarch-natural-color-textured.png';try{await image.decode();}catch{return;}
    if(finished||!mobile.matches||reduced.matches||scrollY>100)return;
    anchor=measure();const original=document.querySelector('.header-band .mfv-butterfly');if(!anchor||!original)return;
    layer=document.createElement('div');layer.className='home-arrival-surface';layer.setAttribute('aria-hidden','true');
    layer.style.cssText=`position:absolute;top:0;bottom:0;left:${-anchor.inset}px;width:${anchor.viewport}px;overflow:hidden;pointer-events:none;z-index:3`;
    art=original.cloneNode(true);art.className='mfv-butterfly home-arrival-monarch';art.removeAttribute('hidden');
    art.style.cssText=`position:absolute;left:${anchor.inset}px;top:0;width:${size}px;height:${height}px;opacity:0;transition:none;pointer-events:none;transform-origin:50% 87%`;
    art.querySelectorAll('[id]').forEach(e=>{const old=e.id,next='arrival-'+old;e.id=next;art.querySelectorAll(`[href="#${old}"]`).forEach(n=>n.setAttribute('href','#'+next));art.querySelectorAll('[clip-path]').forEach(n=>{if(n.getAttribute('clip-path')===`url(#${old})`)n.setAttribute('clip-path',`url(#${next})`);});});
    for(const e of art.querySelectorAll('.monarch-cream')){e.style.opacity='0';e.setAttribute('opacity','0');e.setAttribute('visibility','hidden');}
    for(const e of art.querySelectorAll('.monarch-color')){e.style.opacity='1';e.setAttribute('opacity','1');e.setAttribute('visibility','visible');}
    if(getComputedStyle(hero).position==='static')hero.style.position='relative';
    layer.append(art);hero.append(layer);raf=requestAnimationFrame(frame);
  }
  addEventListener('resize',()=>{if(!finished&&art){anchor=measure();if(!anchor)stop();else{layer.style.left=`${-anchor.inset}px`;layer.style.width=`${anchor.viewport}px`;art.style.left=`${anchor.inset}px`;}}},{passive:true});
  reduced.addEventListener('change',()=>{if(reduced.matches)stop();});
  addEventListener('pagehide',stop,{once:true});
  start();
})();
