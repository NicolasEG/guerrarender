(() => {
 const root = document.getElementById('gallery');
 const cards=window.obras?.images||[];
 if(!cards.length){document.getElementById('coleccion').hidden=true;return}
 const openPhoto=i=>window.verObra(cards,i);
 const shift=delta=>root.querySelector(delta>0?'.cf-arrow:last-child,.next':'.cf-arrow:first-child,.prev')?.click();
 let drag=null,skip=false;
 root.addEventListener('keydown',e=>{
   if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}
 });
 root.addEventListener('click',e=>{
   const link=e.target.closest('[data-index],.cf-card');
   if(!link)return;
   e.preventDefault();
   if(!skip||!e.detail)openPhoto(Number(link.dataset.index??link.hash.slice(6)));
 });
 function mount(){
   root.dataset.engine='react';
   const sync=()=>root.querySelectorAll('.cf-card').forEach(el=>{
     const hidden=el.style.zIndex==='0';
     el.tabIndex=hidden?-1:0;
     el.style.pointerEvents=hidden?'none':'auto';
   });
   new MutationObserver(sync).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
   root.addEventListener('click',()=>setTimeout(sync,700));
   ReactDOM.createRoot(root).render(React.createElement(window.GuerraFan,{cards:cards.map((c,i)=>({...c,linkUrl:'#foto-'+i}))}));
 }
 // Alternativa local sin dependencias para uso offline y movimiento reducido.
 root.dataset.engine='local';
 root.innerHTML='<div class="track"></div><div class="controls fan"><button class="prev" aria-label="Anterior">←</button><div class="dots"></div><button class="next" aria-label="Siguiente">→</button></div>';
 const track=root.querySelector('.track'),dots=root.querySelector('.dots');
 let center=cards.length>7?3:Math.floor(cards.length/2);
 const buttons=cards.map((c,i)=>{
   const b=document.createElement('button'),img=new Image();
   img.src=c.imgUrl;img.alt=c.alt;img.draggable=false;b.dataset.index=i;
   b.append(img);track.append(b);dots.append(document.createElement('i'));
   b.onpointerenter=e=>{if(!drag&&e.pointerType==='mouse')layout(i)};
   b.onpointerleave=e=>{if(!drag&&e.pointerType==='mouse')layout()};
   return b;
 });
 const n=cards.length;
 const wrap=i=>(i%n+n)%n;
 const steps=[0,11,22,30,38];
 const scales=[1,.935,.85,.776,.56];
 const lerp=(values,a)=>{
   const i=Math.min(3,Math.floor(a));
   return values[i]+(values[i+1]-values[i])*(Math.min(4,a)-i);
 };
 function layout(hover=-1,position=center){
   const width=track.clientWidth;
   const spread=Math.min(width/(width<760?1570:1420),1)*16;
   const relative=i=>n<=7?i-position:wrap(i-position+n/2)-n/2;
   buttons.forEach((b,i)=>{
     const d=relative(i),a=Math.abs(d),active=i===hover,visible=a<4;
     const x=lerp(steps,a)*Math.sign(d)*spread+(hover<0?0:Math.sign(d-relative(hover))*14);
     b.inert=!visible;
     b.style.zIndex=active?150:visible?100-Math.round(20*a):0;
     b.style.opacity=Math.min(1,Math.max(0,4-a));
     b.style.transform='translate3d('+x+'px,'+(Math.min(a,4)**2*2.4-(active?10:0))+'%,0) rotate('+Math.max(-4,Math.min(4,d))*7+'deg) scale('+(lerp(scales,a)*(active?1.08:1))+')';
     dots.children[i].classList.toggle('on',i===wrap(Math.round(position)));
   });
 }
 track.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||n<=7)return;
   skip=false;
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,position:center,step:Math.max(58,Math.min(165,track.clientWidth*.17))};
 };
 track.onpointermove=e=>{
   if(!drag||drag.id!==e.pointerId)return;
   const dx=drag.x-e.clientX,dy=drag.y-e.clientY;
   if(!drag.active){
     if(Math.max(Math.abs(dx),Math.abs(dy))<7)return;
     if(Math.abs(dy)>Math.abs(dx)){drag=null;return}
     drag.active=skip=true;
     if(track.hasPointerCapture(e.pointerId)||e.isTrusted)track.setPointerCapture(e.pointerId);
     track.classList.add('dragging');
     buttons.forEach(b=>b.getAnimations().forEach(a=>a.cancel()));
   }
   drag.position=center+dx/drag.step;
   layout(-1,drag.position);
 };
 function finish(e){
   if(e.type==='lostpointercapture'&&e.target!==track)return;
   if(!drag||drag.id!==e.pointerId)return;
   if(drag.active){
     const delta=drag.position-center;
     if(e.type==='pointerup')center=wrap(center+(Math.abs(delta)>.32&&Math.abs(delta)<1?Math.sign(delta):Math.round(delta)));
     track.classList.remove('dragging');
     layout();
   }
   drag=null;
 }
 track.onpointerup=track.onpointercancel=track.onlostpointercapture=finish;
 root.querySelector('.fan').hidden=cards.length<=7;
 root.querySelector('.prev').onclick=()=>{center=(center+cards.length-1)%cards.length;layout()};
 root.querySelector('.next').onclick=()=>{center=(center+1)%cards.length;layout()};
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
   const observer=new IntersectionObserver(([entry])=>{
     if(!entry.isIntersecting)return;
     observer.disconnect();if(drag||skip)return;
     buttons.filter(b=>!b.inert).forEach((b,i)=>{
       const motion=b.animate([{transform:'translateY(95px) scale(.45)',opacity:0},{transform:b.style.transform,opacity:1}],{duration:1050,delay:i*60,easing:'cubic-bezier(.2,.95,.23,1.23)',fill:'backwards'});
       b.addEventListener('pointerenter',()=>motion.cancel(),{once:true});
     });
   });
   observer.observe(track);
 }
 const resize=new ResizeObserver(()=>layout());
 resize.observe(track);
 layout();

 // La versión local permanece disponible incluso si la CDN no responde.
 function load(src){
   return new Promise((resolve,reject)=>{
     const script=document.createElement('script');
     script.src=src;script.onload=resolve;script.onerror=reject;document.head.append(script);
   });
 }
 if(!matchMedia('(prefers-reduced-motion: reduce), (any-pointer: coarse), (max-width: 900px)').matches){
   const cdn='https://cdn.jsdelivr.net/npm/';
   Promise.all([load(cdn+'react@18.3.1/umd/react.production.min.js').then(()=>load(cdn+'react-dom@18.3.1/umd/react-dom.production.min.js')),load(cdn+'gsap@3.15.0/dist/gsap.min.js')])
   .then(()=>load('components/ui/card-fan-carousel.js')).then(()=>{
     if(drag||!window.GuerraFan||root.contains(document.activeElement)||document.querySelector('dialog').open)return;
     resize.disconnect();mount();
   }).catch(()=>{root.dataset.engine='local'});
 }
})();


