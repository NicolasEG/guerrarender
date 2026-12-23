(()=>{
 const d=window.obras;
 if(!d)return;
 const s=d.settings;
 Object.assign(d,{phone:s.phone,instagram:s.instagram,parallax:d.media[3].imgUrl});
 const all=(selector,fn)=>document.querySelectorAll(selector).forEach(fn);
 const text=(selector,value)=>all(selector,e=>e.textContent=value);
 const heading=(selector,value,original,ending)=>all(selector,e=>{
   if(value===original)return;
   const words=value.trim().split(/\s+/);
   const em=document.createElement('em');em.textContent=words.splice(-ending).join(' ');
   e.replaceChildren(words.join(' ')+' ',em);
 });
 text('.wordmark h1',s.brand);text('.wordmark p,.brand small',s.rubro);
 all('.brand b',e=>e.firstChild.textContent=s.brand);
 text('.row small',s.eyebrow);heading('.row h2',s.gallery,'Obras de Guerra.',2);
 text('.story small',s.storyLabel);heading('.story h2',s.story,'Del hierro forjado al perfil de acero.',3);
 all('.story p',(p,i)=>p.textContent=i?s.paragraph2:s.paragraph);
 heading('.services h1',s.services,'Herrería a medida.',2);
 heading('.parallax h2',s.cta,'¿Qué tenés en mente?',2);
 text('.parallax small',s.parallaxLabel);text('.ftbot span:first-child',s.footer);
 heading('.contact-card h1',s.contact,'Hablemos de tu proyecto.',2);
 text('.contact-card p',s.intro);text('form h2',s.form);
 all('a.pill',a=>a.firstChild.textContent=s.button+' ');
 text('.fttop>a:last-child','@'+s.instagram.split('/').filter(Boolean).pop());
 ['.brand img,.wordmark img','.story img','.detail','.parallax'].forEach((sel,i)=>all(sel,el=>{
   const item=d.media[i];el.hidden=!!item.hidden;
   if(i<3){el.src=item.imgUrl;if(i)el.alt=item.title}
 }));
 if(d.media[1].hidden)all('.story',el=>el.style.gridTemplateColumns='1fr');
 if(!d.images.length)all('a[href$="#coleccion"]',a=>a.hidden=true);
 if(!d.media[0].hidden)document.querySelector('link[rel=icon]').href=d.media[0].imgUrl;
 if(s.brand.length>7)all('.wordmark h1',el=>el.style.fontSize=Math.min(15,128/s.brand.length)+'vw');
 const section=document.querySelector('.barrios');
 if(!section||!d.barrios.length)return;
 section.hidden=false;text('.barrios h2',s.barrios);
 const row=section.querySelector('.logos'),controls=section.querySelector('.controls');
 d.barrios.forEach(b=>{
   const fig=document.createElement('figure'),logo=new Image(),name=document.createElement('figcaption');
   logo.src=b.imgUrl;logo.alt='Escudo de '+b.title;logo.loading='lazy';name.textContent=b.title;fig.append(logo,name);row.append(fig);
 });
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function move(dir){
   const max=row.scrollWidth-row.clientWidth;
   const step=row.children[1]?.offsetLeft-row.children[0].offsetLeft||row.clientWidth;
   const left=dir>0&&row.scrollLeft>=max-2?0:dir<0&&row.scrollLeft<=2?max:row.scrollLeft+step*dir;
   row.scrollTo({left,behavior:reduced.matches?'instant':'smooth'});
 }
 controls.children[0].onclick=()=>move(-1);controls.children[1].onclick=()=>move(1);
 new ResizeObserver(()=>controls.hidden=row.scrollWidth<=row.clientWidth+1).observe(row);
 let hold=0;
 section.addEventListener('pointerdown',()=>hold=Date.now()+8000);
 setInterval(()=>{if(Date.now()>hold&&!controls.hidden&&!document.hidden&&!reduced.matches&&!section.matches(':hover,:focus-within'))move(1)},4200);
})();
