const menu = document.querySelector('#menu');
const nav = document.querySelector('#nav');
menu.onclick = () => menu.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) { menu.click(); menu.focus(); }
});
document.querySelectorAll('[data-filter]').forEach(button => button.onclick = () => {
  document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  document.querySelectorAll('[data-category]').forEach(card => card.hidden = button.dataset.filter !== 'Todos' && card.dataset.category !== button.dataset.filter);
});
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('arrive'); observer.unobserve(entry.target); }
  }));
  document.querySelectorAll('.gallery-head, .story > div, .parallax > div, .fttop, article, .contact-card, form, .title, .filters').forEach(el => observer.observe(el));
}
const form = document.querySelector('#consulta');
if (form) {
  const fields = form.elements;
  fields.pieza.value = new URLSearchParams(location.search).get('pieza') || '';
  fields.lugar.onchange = () => {
    const lugar = fields.lugar.value.trim();
    document.querySelector('#mapa').src = 'https://maps.google.com/maps?output=embed&q=' + encodeURIComponent(lugar || 'Argentina') + (lugar ? '&z=12' : '&z=4');
  };
  form.onsubmit = event => {
    event.preventDefault();
    const servicio = fields.pieza.selectedOptions[0]?.text || 'Otra consulta';
    const mensaje = ['Hola, Herrería Guerra. Soy ' + fields.nombre.value.trim() + '.', 'Localidad: ' + fields.lugar.value.trim(), 'Proyecto: ' + servicio, fields.detalle.value.trim()].join('\n');
    location.href = 'https://wa.me/5491170663840?text=' + encodeURIComponent(mensaje);
  };
}
const rail = document.querySelector('.rail');
const viewer = document.querySelector('dialog');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
if (viewer) {
  const [close, previous, next] = viewer.querySelectorAll('button');
  const image = viewer.querySelector('img');
  let photos, index, service;
  function show(position) {
    index = (position + photos.length) % photos.length;
    const photo = photos[index];
    image.src = photo.getAttribute('src');
    image.alt = photo.alt;
    viewer.querySelector('#caption').textContent = photo.dataset.description;
    viewer.querySelector('#zoom-title').textContent = photo.alt + ' · ' + (index+1) + '/' + photos.length;
    const piece = rail ? photo.parentElement.dataset.piece : service;
    viewer.querySelector('a').href = 'contacto.html?pieza=' + piece + '#consulta';
    previous.hidden = next.hidden = photos.length === 1;
    if (!reduced.matches) image.animate([{opacity:.45},{opacity:1}],240);
  }
  document.querySelectorAll('[data-piece]').forEach(button => button.onclick = () => {
    service = button.dataset.piece;
    const cover = button.querySelector('img');
    photos = rail ? [...rail.querySelectorAll('img')] :
      [cover, ...button.parentElement.querySelector('template').content.querySelectorAll('img')];
    show(Number(button.dataset.start ?? photos.indexOf(cover)));
    viewer.showModal();
  });
  close.onclick = () => viewer.close();
  previous.onclick = () => show(index-1);
  next.onclick = () => show(index+1);
  viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
  viewer.onkeydown = e => {
    if (e.key === 'ArrowLeft') previous.click();
    if (e.key === 'ArrowRight') next.click();
  };
  let start;
  image.ontouchstart = e => start = e.touches[0].clientX;
  image.ontouchend = e => {
    const distance = start - e.changedTouches[0].clientX;
    if (Math.abs(distance)>45) show(index+Math.sign(distance));
  };
}
if (rail) {
  const works = [...rail.children];

  const counter = document.querySelector('#current');
  const count = works.length;
  const wrap = n => ((n % count) + count) % count;
  let position = 0, target = null, stride, radius, frame, lastTime;
  let paused = reduced.matches, visible = false, drag = null, holdUntil = 0;
  rail.classList.add('loop');

  function paint() {
    works.forEach((work, i) => {
      const distance = wrap(i - position + count / 2) - count / 2;
      const depth = reduced.matches ? 0 : Math.min(1, Math.abs(distance) / radius);
      work.style.transform = 'translateX(calc(-50% + ' + distance * stride + 'px)) perspective(1000px) rotateY(' + (-Math.sign(distance)*depth*14) + 'deg) scale(' + (1-depth*.065) + ')';
      work.tabIndex = i === wrap(Math.round(position)) ? 0 : -1;
    });
    const label = String(wrap(Math.round(position))+1).padStart(2,'0')+' / '+count;
    if(counter.textContent !== label) counter.textContent = label;
  }
  function measure() {
    stride = works[0].offsetWidth + 14;
    radius = Math.max(1, rail.clientWidth / (2 * stride));
    paint();
  }
  function tick(now) {
    frame = null;
    const elapsed = Math.min(40, now - lastTime);
    lastTime = now;
    if (target !== null) {
      position += (target - position) * (1 - Math.exp(-elapsed/110));
      if (Math.abs(target-position)<.002) {
        position = wrap(target);
        target = null;
      }
    } else if (!paused && !drag && !viewer.open && !rail.querySelector(':focus-visible') &&
               !(matchMedia('(hover:hover)').matches && rail.matches(':hover')) && now>holdUntil) {
      position = wrap(position + elapsed/6500);
    }
    paint();
    if (visible && !document.hidden && (!paused || target !== null)) frame = requestAnimationFrame(tick);
  }
  function start() {
    if (frame == null) {
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  function move(step) {
    target = Math.round(target ?? position) + step;
    holdUntil = performance.now()+2400;
    if(reduced.matches) {
      position = wrap(target);
      target = null;
      paint();
    }
    start();
  }
  reduced.onchange = () => { paused = reduced.matches; start(); };
  rail.onkeydown = e => {
    if (e.key === ' ' && e.target === rail) { e.preventDefault(); paused = !paused; start(); return; }
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    rail.focus({preventScroll:true});
    move(e.key === 'ArrowLeft' ? -1 : 1);
  };
  rail.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    target = null;
    drag = {id:e.pointerId, x:e.clientX, origin:position, moved:false};
  };
  rail.onpointermove = e => {
    if (!drag || drag.id !== e.pointerId) return;
    const delta = drag.x-e.clientX;
    if (!drag.moved && Math.abs(delta)<7) return;
    drag.moved = true;
    rail.setPointerCapture(e.pointerId);
    position = drag.origin+delta/stride;
    paint();
  };
  function release(e) {
    if(!drag || drag.id !== e.pointerId) return;
    if(drag.moved) {
      const delta = position-drag.origin;
      target = Math.abs(delta)>.16 && Math.abs(delta)<1
        ? Math.round(drag.origin)+Math.sign(delta) : Math.round(position);
      if(rail.contains(document.activeElement)) document.activeElement.blur();
      move(0);
    }
    drag = null;
  }
  window.addEventListener('pointerup',release);
  window.addEventListener('pointercancel',release);
  new ResizeObserver(measure).observe(rail);
  new IntersectionObserver(([entry]) => {visible = entry.isIntersecting; if(visible) start();}).observe(rail);
  document.addEventListener('visibilitychange',start);
  measure();
  start();
}

document.querySelectorAll('.catalog article').forEach(card => {
  const cover = card.querySelector('.photo');
  const shots = [cover.querySelector('img'), ...card.querySelector('template').content.querySelectorAll('img')];
  if(shots.length < 2) return;
  const strip = document.createElement('div');
  strip.className = 'samples';
  shots.forEach((shot,i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label','Ampliar '+shot.alt);
    button.append(shot.cloneNode());
    button.onclick = () => {
      cover.dataset.start = i;
      cover.click();
      delete cover.dataset.start;
    };
    strip.append(button);
  });
  card.querySelector('details').before(strip);
});

document.addEventListener('click', event => {
  if (nav.classList.contains('open') && !event.target.closest('header')) menu.click();
});
