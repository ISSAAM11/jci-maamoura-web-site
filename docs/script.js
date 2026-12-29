// ---------- mobile menu and year list ----------
const menuBtn = document.querySelector('.menu-btn');
const menu = document.querySelector('.menu');
menuBtn.addEventListener('click', () => {
  const open = menu.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});

// The two lists of the menu: years and languages.
const drops = [...document.querySelectorAll('.drop')];
const setDrop = (drop, open) => {
  drop.classList.toggle('open', open);
  drop.querySelector('button').setAttribute('aria-expanded', open);
};
drops.forEach(drop => drop.querySelector('button').addEventListener('click', () => setDrop(drop, !drop.classList.contains('open'))));
document.addEventListener('click', e => drops.forEach(drop => { if (!drop.contains(e.target)) setDrop(drop, false); }));
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = drops.find(drop => drop.classList.contains('open'));
  if (open) { setDrop(open, false); open.querySelector('button').focus(); }
  else if (menu.classList.contains('open')) { menuBtn.click(); menuBtn.focus(); }
});

// ---------- photo viewer ----------
const viewer = document.querySelector('.viewer');
const vImg = viewer.querySelector('img');
const vText = viewer.querySelector('figcaption');
const vPrev = viewer.querySelector('.v-prev');
const vNext = viewer.querySelector('.v-next');
let photos = [];
let index = 0;

const show = i => {
  index = (i + photos.length) % photos.length;
  const alt = photos[index].querySelector('img').alt;
  vImg.src = photos[index].href;
  vImg.alt = alt;
  vText.textContent = alt;
};
document.querySelectorAll('[data-gallery]').forEach(gallery => {
  const links = [...gallery.querySelectorAll('a.zoom')];
  links.forEach((link, i) => link.addEventListener('click', e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    photos = links;
    vPrev.hidden = vNext.hidden = links.length < 2;
    show(i);
    viewer.showModal();
  }));
});
vPrev.addEventListener('click', () => show(index - 1));
vNext.addEventListener('click', () => show(index + 1));
viewer.querySelector('.v-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', e => { if (e.target === viewer || e.target.tagName === 'FIGURE') viewer.close(); });
viewer.addEventListener('keydown', e => {
  const rtl = document.documentElement.dir === 'rtl' ? -1 : 1;
  if (e.key === 'ArrowRight') show(index + rtl);
  if (e.key === 'ArrowLeft') show(index - rtl);
});

// ---------- contact form ----------
const form = document.querySelector('.form');
if (form) {
  const topic = form.elements.topic;
  const choose = name => {
    const option = topic.querySelector(`option[data-topic="${name}"]`);
    if (option) option.selected = true;
  };
  const fromAddress = () => {
    if (location.hash === '#join') choose('member');
    if (location.hash === '#partner') choose('partner');
  };
  fromAddress();
  addEventListener('hashchange', fromAddress);
  document.querySelectorAll('a[data-topic]').forEach(a => a.addEventListener('click', () => {
    choose(a.dataset.topic);
    form.elements.name.focus({ preventScroll: true });
  }));

  const status = form.querySelector('.status');
  const button = form.querySelector('button');
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);

    if (form.dataset.mode === 'whatsapp') {
      const lines = ['name', 'organisation', 'email', 'topic'].filter(k => data.get(k))
        .map(k => `${form.elements[k].labels[0].textContent}: ${data.get(k)}`);
      window.open(`${form.action}?text=${encodeURIComponent(lines.join('\n') + '\n\n' + data.get('message'))}`, '_blank', 'noopener');
      return;
    }

    button.disabled = true;
    status.className = 'status';
    status.textContent = form.dataset.sending;
    try {
      const answer = await fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!answer.ok) throw new Error(answer.status);
      form.reset();
      status.textContent = form.dataset.ok;
      status.classList.add('ok');
    } catch {
      status.textContent = form.dataset.error;
      status.classList.add('bad');
    }
    button.disabled = false;
  });
}
