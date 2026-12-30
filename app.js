'use strict';

const menu = document.querySelector('.nav-toggle');
const nav = document.getElementById('main-nav');
const pickers = [...document.querySelectorAll('.language-picker')];
if (menu && nav) {
  document.documentElement.classList.add('nav-enhanced');
  menu.hidden = false;
  const setMenu = open => {
    menu.setAttribute('aria-expanded', String(open));
    nav.toggleAttribute('data-open', open);
  };
  menu.addEventListener('click', () => setMenu(!nav.hasAttribute('data-open')));
  nav.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || menu.offsetWidth === 0) return;
    setMenu(false);
    if (link.hash && link.pathname === location.pathname) {
      const target = document.getElementById(link.hash.slice(1));
      if (target) { target.tabIndex = -1; target.focus({preventScroll: true}); }
    }
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const picker = pickers.find(item => item.open);
    if (picker) { picker.open = false; picker.querySelector('summary').focus(); }
    else if (nav.hasAttribute('data-open') && menu.offsetWidth) { setMenu(false); menu.focus(); }
  });
}
document.addEventListener('click', event => {
  pickers.forEach(picker => { if (!picker.contains(event.target)) picker.open = false; });
});

const carousel = document.querySelector('.gallery-carousel');
if (carousel) {
  document.querySelectorAll('[data-carousel-step]').forEach(button => {
    button.addEventListener('click', () => {
      const card = carousel.querySelector('figure');
      if (!card) return;
      const gap = parseFloat(getComputedStyle(carousel).columnGap) || 0;
      carousel.scrollBy({left: Number(button.dataset.carouselStep) * (card.getBoundingClientRect().width + gap), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
    });
  });
}

const viewer = document.querySelector('.photo-viewer');
const photos = [...document.querySelectorAll('a[data-photo]')];
if (viewer && photos.length && typeof viewer.showModal === 'function') {
  const image = viewer.querySelector('img');
  const caption = viewer.querySelector('#viewer-caption');
  const counter = viewer.querySelector('#viewer-count');
  let selected = 0;
  let opener;
  const show = index => {
    selected = (index + photos.length) % photos.length;
    const link = photos[selected];
    const thumb = link.querySelector('img');
    const source = link.closest('figure').querySelector('small');
    image.src = link.href;
    image.alt = thumb.alt;
    caption.textContent = `${thumb.alt} · ${source.textContent}`;
    counter.textContent = viewer.dataset.counter.replace('{current}', selected + 1).replace('{total}', photos.length);
  };
  photos.forEach((link, index) => link.addEventListener('click', event => {
    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    opener.focus({preventScroll: true});
    show(index);
    viewer.showModal();
  }));
  const closeViewer = () => {
    viewer.close();
    image.removeAttribute('src');
    opener?.focus({preventScroll: true});
  };
  viewer.addEventListener('cancel', event => { event.preventDefault(); closeViewer(); });
  viewer.querySelector('[data-close]').addEventListener('click', closeViewer);
  viewer.querySelectorAll('[data-step]').forEach(button => button.addEventListener('click', () => show(selected + Number(button.dataset.step))));
  viewer.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeViewer();
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      show(selected + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });

}

const form = document.querySelector('[data-contact]');
if (form) {
  const email = form.querySelector('input');
  const message = form.querySelector('textarea');
  const status = form.querySelector('[role=status]');
  const button = form.querySelector('button');
  let direct = false;
  const endpoint = form.dataset.endpoint;
  form.hidden = false;
  if (location.protocol !== 'file:' && endpoint) fetch(endpoint).then(async response => {
    if (response.ok && (await response.json()).enabled === true) {
      direct = true;
      button.textContent = form.dataset.send;
      button.disabled = false;
      status.textContent = '';
      form.querySelector('#form-hint').textContent = form.dataset.directHint;
    }
  }).catch(() => {});
  form.addEventListener('input', () => { if (direct) status.textContent = ''; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const reply = email.value.trim();
    const body = message.value.trim();
    if (!reply || !body || body.length > 1000 || !form.checkValidity()) {
      status.textContent = form.dataset.invalid;
      return;
    }
    if (!direct) { status.textContent = form.dataset.error; return; }
    button.disabled = true;
    status.textContent = form.dataset.sending;
    try {
      const response = await fetch(endpoint, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({reply, body})});
      if (!response.ok || !(await response.json()).accepted) throw new Error('Delivery unavailable');
      form.reset();
      status.textContent = form.dataset.sent;
    } catch { status.textContent = form.dataset.error; }
    finally { button.disabled = false; }
  });
}
