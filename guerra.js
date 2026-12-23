(() => {
 const $=selector=>document.querySelector(selector);
 if(!window.obras)return;
 const {scenes,services,images,phone,instagram,parallax}=window.obras;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const header=$('header'),menu=$('#menu'),nav=$('#nav');
 const toggle=open=>menu.setAttribute('aria-expanded',String(open));
 menu.onclick=()=>toggle(menu.getAttribute('aria-expanded')!=='true');
 document.addEventListener('click',e=>{if(!menu.contains(e.target))toggle(false)});
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){toggle(false);menu.focus()}
 });
 document.querySelectorAll('a[href^="https://wa.me/"]').forEach(a=>a.href='https://wa.me/'+phone);
 document.querySelectorAll('a[href^="https://www.instagram.com/"]').forEach(a=>a.href=instagram);
 const bg=$('.parallax');
 if(bg)bg.style.setProperty('--bg','url("'+parallax+'")');
 function scroll(){
   header.classList.toggle('solid',scrollY>35);
   if(!bg||reduced.matches)return;
   const {top,height}=bg.getBoundingClientRect();
   if(top<innerHeight&&top+height>0)bg.style.setProperty('--y',((innerHeight-top)/(innerHeight+height)-.5)*23+'%');
 }
 scroll();addEventListener('scroll',scroll,{passive:true});addEventListener('resize',scroll);
 const pad=n=>String(n).padStart(2,'0');
 const slides=$('.slides');
 if(slides&&scenes.length){
   let current=0;
   const photos=scenes.map(({imgUrl,position},i)=>{
     const img=i?new Image():slides.firstElementChild;
     img.alt='';img.src=imgUrl;img.style.objectPosition=position||'center';return img;
   });
   slides.replaceChildren(...photos);
   function move(step){
     current=(current+step+scenes.length)%scenes.length;
     photos.forEach((img,i)=>img.classList.toggle('active',i===current));
     $('.counter b').textContent=pad(current+1);
     $('.counter span').textContent=pad(scenes.length);
     $('.counter i').style.setProperty('--pct',100*(current+1)/scenes.length+'%');
     $('#scene').href='servicios.html'+(scenes[current].id?'#'+encodeURIComponent(scenes[current].id):'');
     $('#scene').textContent=scenes[current].title+' ↗';
   }
   move(0);
   $('.strip button:first-child').onclick=()=>move(-1);
   $('.strip button:last-child').onclick=()=>move(1);
   let start;
   $('.hero').onpointerdown=e=>start=e.clientX;
   $('.hero').onpointerup=e=>{if(Math.abs(start-e.clientX)>55)move(Math.sign(start-e.clientX))};
 }
 if(slides&&!scenes.length){slides.replaceChildren();$('.strip').hidden=true}
 const viewer=$('dialog');
 const url=(piece,ref='')=>'contacto.html?'+new URLSearchParams({pieza:piece,obra:ref})+'#consulta';
 if(viewer){
   let photos,index;
   const [close,prev,next]=viewer.querySelectorAll('button');
   function show(i){
     index=(i+photos.length)%photos.length;
     const {imgUrl,alt,text,service}=photos[index];
     const img=viewer.querySelector('img');img.src=imgUrl;img.alt=alt;
     $('#zoom-title').textContent=alt+' · '+(index+1)+' / '+photos.length;
     $('#caption').textContent=text;
     viewer.querySelector('a').href=url(service,alt);
     prev.hidden=next.hidden=photos.length===1;
     if(!reduced.matches)img.animate([{opacity:.35},{opacity:1}],260);
   }
   window.verObra=(items,i)=>{photos=items;show(i);viewer.showModal()};
   close.onclick=()=>viewer.close();prev.onclick=()=>show(index-1);next.onclick=()=>show(index+1);
   viewer.onclick=e=>{if(e.target===viewer)viewer.close()};
   viewer.onkeydown=e=>{if(e.key==='ArrowRight')next.click();if(e.key==='ArrowLeft')prev.click()};
   let start;
   viewer.onpointerdown=e=>start=e.clientX;
   viewer.onpointerup=e=>{if(Math.abs(start-e.clientX)>50)show(index+Math.sign(start-e.clientX))};
 }
 const catalog=$('.catalog');
 function make(tag,parent,text,css){
   const el=document.createElement(tag);if(css)el.className=css;
   if(text)el.textContent=text;parent.append(el);return el;
 }
 if(catalog){
   for(const category of new Set(['Todos',...services.map(s=>s.category)])){
     const filter=make('button',$('.filters'),category);
     filter.dataset.filter=category;
     filter.setAttribute('aria-pressed',String(category==='Todos'));
     filter.onclick=()=>{
       document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===filter)));
       for(const card of catalog.children)card.hidden=category!=='Todos'&&category!==card.dataset.category;
     };
   }
   services.forEach(({id,category,title,description,quote},n)=>{
     const shots=images.filter(img=>img.service===id);
     const card=make('article',catalog);
     card.id=id;card.dataset.category=category;
     function preview(parent,i,css){
       const btn=make('button',parent,'',css),img=make('img',btn);
       img.src=shots[i].imgUrl;img.alt=shots[i].alt;img.loading='lazy';
       btn.setAttribute('aria-label','Ampliar '+img.alt);
       btn.onclick=()=>window.verObra(shots,i);
       return btn;
     }
     if(shots.length){
       const cover=preview(card,0,'photo');
       make('span',cover,shots.length>1?'Ver '+shots.length+' fotos ↗':'Ampliar ↗');
       cover.onpointermove=e=>{
         const r=cover.getBoundingClientRect();
         cover.style.setProperty('--focus',(e.clientX-r.left)+'px '+(e.clientY-r.top)+'px');
       };
     }
     const copy=make('div',card,'','copy');
     make('small',copy,pad(n+1)+' / '+category);
     make('h2',copy,title);make('p',copy,description);
     if(shots.length>1){
       const samples=make('div',copy,'','samples');
       shots.forEach((_,i)=>preview(samples,i,'sample'));
     }
     const details=make('details',copy);
     make('summary',details,'Datos para cotizar');make('p',details,quote);
     const link=make('a',copy,window.obras.settings.button,'estimate');link.href=url(id);make('span',link,'↗');
   });
   function jump(){
     const item=document.getElementById(location.hash.slice(1));
     if(item?.parentElement===catalog){if(item.hidden)$('[data-filter]').click();item.scrollIntoView()}
   }
   jump();addEventListener('hashchange',jump);
 }
 const form=$('form');
 if(form){
   const {nombre,lugar,pieza,detalle}=form.elements;
   const params=new URLSearchParams(location.search);
   services.forEach(s=>pieza.add(new Option(s.title,s.id)));
   pieza.value=params.get('pieza')||'';
   if(pieza.selectedIndex<0)pieza.selectedIndex=0;
   const ref=params.get('obra');
   if(ref)detalle.value='Me interesa un trabajo similar a “'+ref.slice(0,100)+'”. ';
   const hint=make('p',pieza.parentNode,'','hint');
   function guide(){hint.textContent=services.find(s=>s.id===pieza.value)?.quote||''}
   pieza.onchange=guide;guide();
   const frame=$('#mapa'),link=$('.coverage-links a');
   const startMap=frame.dataset.src,fullMap=link.href;
   let request=0;
   async function showMap(url){
     const id=++request;
     frame.classList.remove('ready');
     try{
       await fetch(url,{mode:'no-cors',credentials:'omit'});
       if(id!==request)return;
       frame.onload=()=>{if(id===request)frame.classList.add('ready')};
       frame.src=url;
     }catch{ /* El esquema local queda visible sin conexión. */ }
   }
   showMap(startMap);
   window.addEventListener('online',()=>zones.find(b=>b.getAttribute('aria-pressed')==='true')?.click());
   window.addEventListener('offline',()=>{request++;frame.classList.remove('ready')});
   const zones=[...document.querySelectorAll('[data-place]')];
   for(const btn of zones)btn.onclick=()=>{
     const place=btn.dataset.place;
     const q=encodeURIComponent(place+', Provincia de Buenos Aires, Argentina');
     zones.forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
     showMap(place?'https://maps.google.com/maps?output=embed&z=13&q='+q:startMap);
     frame.title=(place||'Canning y San Vicente')+', provincia de Buenos Aires';
     link.href=place?'https://www.google.com/maps/search/?api=1&query='+q:fullMap;
   };
   form.onsubmit=e=>{
     e.preventDefault();
     for(const field of [nombre,lugar,detalle])field.value=field.value.trim();
     if(!form.reportValidity())return;
     const message=['Hola, Herrería Guerra. Soy '+nombre.value+'.','Localidad: '+lugar.value,'Proyecto: '+pieza.selectedOptions[0].text,detalle.value].join('\n');
     location.href='https://wa.me/'+phone+'?text='+encodeURIComponent(message);
   };
 }
 if(!reduced.matches){
   const reveal=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{
     if(!isIntersecting)return;
     target.animate([{opacity:.25,transform:'translateY(30px)'},{opacity:1,transform:'none'}],{duration:680,easing:'cubic-bezier(.18,.72,.25,1)'});
     reveal.unobserve(target);
   }));
   document.querySelectorAll('.row,.story>*,.parallax>div,article,.contact-card,form,.services h1').forEach(el=>reveal.observe(el));
 }
})();
