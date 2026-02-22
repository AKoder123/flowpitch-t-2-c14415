"use strict";

async function loadContent(){
  try{
    const res = await fetch('./content.json');
    if(!res.ok) throw new Error('Could not load content.json');
    const data = await res.json();
    return data;
  }catch(err){
    console.error(err);
    return null;
  }
}

function createSlideElement(slide, index, total){
  const el = document.createElement('section');
  el.className = 'slide';
  el.setAttribute('data-index', index);

  // Cover
  if(slide.type === 'cover'){
    el.classList.add('cover');
    el.innerHTML = `<div style=\"display:flex;flex-direction:column;gap:6px\"><div class=\"title\">${escapeHTML(slide.title)}</div><div class=\"lead\">${escapeHTML(slide.subtitle || '')}</div></div>`;
    if(slide.note) el.appendChild(makeSpeaker(slide.note));
    return el;
  }

  // Regular slide
  const title = document.createElement('div');
  title.className = 'title';
  title.textContent = slide.title;
  el.appendChild(title);

  if(slide.subtitle){
    const sub = document.createElement('div');
    sub.className = 'subtitle';
    sub.textContent = slide.subtitle;
    el.appendChild(sub);
  }

  const contentWrap = document.createElement('div');
  contentWrap.className = 'content';

  // Left column: bullets
  if(slide.bullets && slide.bullets.length){
    const c = document.createElement('div');
    c.className = 'col';
    const ul = document.createElement('ul');
    ul.className = 'bullets';
    slide.bullets.forEach(b => {
      const li = document.createElement('li');
      li.textContent = b;
      ul.appendChild(li);
    });
    c.appendChild(ul);
    contentWrap.appendChild(c);
  }

  // Right column: optional example or notes
  if(slide.extra){
    const c2 = document.createElement('div');
    c2.className = 'col';
    const ex = document.createElement('div');
    ex.className = 'small';
    ex.textContent = slide.extra;
    c2.appendChild(ex);
    contentWrap.appendChild(c2);
  }

  el.appendChild(contentWrap);

  if(slide.note) el.appendChild(makeSpeaker(slide.note));

  return el;
}

function makeSpeaker(text){
  const s = document.createElement('div');
  s.className = 'speaker';
  s.textContent = text;
  return s;
}

function escapeHTML(str){
  if(!str) return '';
  return str.replace(/[&<>\"']/g, function(c){
    return { '&': '&amp;', '<': '&lt;', '>':'&gt;', '"':'&quot;', "'":"&#39;" }[c];
  });
}

function mountSlides(data){
  const container = document.getElementById('deck');
  container.innerHTML = '';
  const slides = data.slides.slice(0, 15); // safety cap
  slides.forEach((s,i)=>{
    const el = createSlideElement(s, i+1, slides.length);
    el.style.display = 'none';
    container.appendChild(el);
  });
  return slides.length;
}

function showSlide(index, total){
  const container = document.getElementById('deck');
  const slides = container.querySelectorAll('.slide');
  slides.forEach(s=>s.style.display='none');
  const cur = container.querySelector(`.slide[data-index=\"${index}\"]`);
  if(cur){
    cur.style.display = 'flex';
  }
  document.getElementById('progress').textContent = `${index} / ${total}`;
}

function toggleNotes(){
  const speakers = document.querySelectorAll('.speaker');
  const anyHidden = Array.from(speakers).some(s => s.style.display === '' || s.style.display === 'none');
  speakers.forEach(s=> s.style.display = anyHidden ? 'block' : 'none');
}

function initInteractions(total){
  let current = 1;
  showSlide(current, total);

  const nextBtn = document.getElementById('next');
  const prevBtn = document.getElementById('prev');
  const notesBtn = document.getElementById('notesToggle');

  nextBtn.addEventListener('click', ()=>{ if(current < total) current++; showSlide(current,total); });
  prevBtn.addEventListener('click', ()=>{ if(current > 1) current--; showSlide(current,total); });
  notesBtn.addEventListener('click', toggleNotes);

  // keyboard
  document.addEventListener('keydown', (e)=>{
    if(e.key === 'ArrowRight' || e.key === 'PageDown') { if(current < total) current++; showSlide(current,total); }
    if(e.key === 'ArrowLeft' || e.key === 'PageUp') { if(current > 1) current--; showSlide(current,total); }
    if(e.key.toLowerCase() === 'n') toggleNotes();
  });

  // touch swipe
  let startX = null;
  document.addEventListener('touchstart', e => { if(e.touches && e.touches[0]) startX = e.touches[0].clientX; });
  document.addEventListener('touchend', e => {
    if(startX === null) return;
    const endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : null;
    if(endX === null) return;
    const dx = endX - startX;
    if(Math.abs(dx) > 40){
      if(dx < 0 && current < total) current++;
      if(dx > 0 && current > 1) current--;
      showSlide(current, total);
    }
    startX = null;
  });
}

// bootstrap
(async function(){
  const data = await loadContent();
  if(!data) {
    document.getElementById('deck').textContent = 'Failed to load deck.';
    return;
  }
  const total = mountSlides(data);
  // set data-index attributes based on order
  const slidesEls = document.querySelectorAll('#deck .slide');
  slidesEls.forEach((el,i)=> el.setAttribute('data-index', i+1));
  initInteractions(total);
})();
