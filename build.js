// Builds the website: reads content/ and src/, writes the finished pages to docs/.
// Run it with:  node build.js
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'docs');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'content', f), 'utf8'));

const site = read('settings.json');
const T = read('texts.json');
const featured = read('featured.json');

// A year appears on the site as soon as its file contains at least one action.
const years = fs.readdirSync(path.join(ROOT, 'content/years'))
  .filter(f => f.endsWith('.json'))
  .map(f => read('years/' + f))
  .filter(y => (y.actions || []).length)
  .sort((a, b) => a.year - b.year);
const COLOURS = ['blue', 'teal', 'deep'];
years.forEach((y, i) => { y.colour = COLOURS[i % COLOURS.length]; });

const LANGS = [
  { code: 'fr', dir: 'ltr', name: 'Français', folder: '' },
  { code: 'ar', dir: 'rtl', name: 'العربية', folder: 'ar/' },
  { code: 'en', dir: 'ltr', name: 'English', folder: 'en/' }
];

let L;            // language being built
let base;         // path from the page to the site root
let missing = []; // photos named in content/ but absent from src/images/

// ---------- helpers ----------
const raw = v => v == null ? '' : typeof v === 'object' ? (v[L.code] || v.fr || '') : String(v);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = v => esc(raw(v));
// Text for the page. Arabic names inside French or English get their own direction and font shaping.
const t = v => {
  const s = esc(raw(v)).replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0');
  if (L.dir === 'rtl') return s;
  return s.replace(/[\u0600-\u06FF](?:[\u0600-\u06FF\s.…]*[\u0600-\u06FF])?(?:\s\d+(?![\d]))?/g, m => `<bdi lang="ar" dir="rtl">${m}</bdi>`);
};
const ltr = v => `<bdi dir="ltr">${esc(raw(v))}</bdi>`;
const img = f => {
  if (!fs.existsSync(path.join(ROOT, 'src/images', f))) missing.push(f);
  return `${base}images/${encodeURIComponent(f)}`;
};
// "planned": true in a year file marks a programme that has not happened yet.
const yearName = y => y.planned ? `${t(T.common.programme)} ${y.year}` : String(y.year);

// ---------- pieces ----------
const photoStyle = p => {
  const s = [];
  if (p.pos) s.push(`object-position:${p.pos}`);
  if (p.poster) s.push(`object-fit:contain;background:${p.poster}`);
  return s.length ? ` style="${s.join(';')}"` : '';
};
const picture = (p, eager) => `<img src="${img(p.file)}" alt="${attr(p.alt)}"${photoStyle(p)}${eager ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"'}>`;
const zoom = p => `<a class="zoom" href="${img(p.file)}">${picture(p)}</a>`;
const gallery = list => `<div class="g g${Math.min(list.length, 6)}" data-gallery>${list.slice(0, 6).map(zoom).join('')}</div>`;

const facts = list => !list || !list.length ? '' :
  `<dl class="facts">${list.map(f => `<div><dt>${t(f.label)}</dt><dd>${t(f.value)}</dd></div>`).join('')}</dl>`;

const card = (a, extra = '') => `<article class="card ${extra}">
${a.photos && a.photos.length ? `<div>${gallery(a.photos)}${a.caption ? `<p class="caption">${t(a.caption)}</p>` : ''}</div>` : ''}
<div class="card-head">${a.logo ? `<img src="${img(a.logo.file)}" alt="${attr(a.logo.alt)}" width="76" height="76" loading="lazy">` : ''}<div>${a.date ? `<p class="date">${t(a.date)}</p>` : ''}<h3>${t(a.title)}</h3></div></div>
${a.text ? `<p>${t(a.text)}</p>` : ''}${facts(a.facts)}
</article>`;

// Actions that have photos become cards; the others become a clean list, so no empty frame is ever shown.
const actionList = list => {
  const withPhotos = list.filter(a => a.photos && a.photos.length);
  const plain = list.filter(a => !a.photos || !a.photos.length);
  return (withPhotos.length ? `<div class="cards two${withPhotos.length === 1 ? ' single' : ''}">${withPhotos.map(a => card(a, a.important ? 'lead-card' : '')).join('')}</div>` : '') +
    (plain.length ? `<div class="rows">${plain.map(a => `<article><p class="date">${t(a.date)}</p><div><h3>${t(a.title)}</h3>${a.text ? `<p>${t(a.text)}</p>` : ''}${facts(a.facts)}</div></article>`).join('')}</div>` : '');
};

const stats = list => `<div class="stats">${list.map(s => `<div><strong>${ltr(s.value)}</strong><span>${t(s.label)}</span></div>`).join('')}</div>`;
const head = (title, intro) => `<section class="page-head"><div class="wrap split"><h1>${t(title)}</h1><div>${[].concat(intro).map(p => `<p class="lead">${t(p)}</p>`).join('')}</div></div></section>`;
const planned = (titles, ...lists) => `<div class="split top">${lists.map((l, i) => l ? `<div><h3 class="h-small">${t(titles[i])}</h3><ul class="agenda">${l.map(x => `<li><strong>${t(x.title)}</strong><span>${t(x.when)}</span></li>`).join('')}</ul></div>` : '').join('')}</div>`;

const socials = () => Object.entries(site.social).filter(([, u]) => u).map(([k, u]) => `<a href="${esc(u)}">${t(T.common[k])}</a>`).join('');
const digits = site.phone.replace(/\D/g, '');
const phoneLink = () => site.phone ? `<a href="tel:+${digits}">${ltr(site.phone)}</a>` : '';
const whatsappLink = () => site.phone && site.whatsapp ? `<a href="https://wa.me/${digits}">${t(T.contact.whatsappLink)}</a>` : '';
const emailLink = () => site.email ? `<a href="mailto:${esc(site.email)}">${ltr(site.email)}</a>` : '';

// The form sends through Formspree once "formspreeId" is filled in; until then it opens WhatsApp.
const form = () => {
  const F = T.form, online = !!site.formspreeId;
  return `<form class="form" id="form" method="post" action="${online ? `https://formspree.io/f/${esc(site.formspreeId)}` : `https://wa.me/${digits}`}" data-mode="${online ? 'formspree' : 'whatsapp'}" data-sending="${attr(F.sending)}" data-ok="${attr(F.ok)}" data-error="${attr(F.error)}">
<div class="pair"><p><label for="name">${t(F.name)}</label><input id="name" name="name" type="text" autocomplete="name" required></p>
<p><label for="org">${t(F.org)}</label><input id="org" name="organisation" type="text" autocomplete="organization"></p></div>
<p><label for="email">${t(F.email)}</label><input id="email" name="email" type="email" autocomplete="email" dir="ltr"${online ? ' required' : ''}></p>
<p><label for="topic">${t(F.topic)}</label><select id="topic" name="topic"><option data-topic="partner">${t(F.topicPartner)}</option><option data-topic="member">${t(F.topicMember)}</option><option data-topic="question">${t(F.topicQuestion)}</option></select></p>
<p><label for="message">${t(F.message)}</label><textarea id="message" name="message" rows="5" required></textarea></p>
<input class="trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">
<button class="btn" type="submit">${t(online ? F.send : F.sendWhatsapp)}</button>
${online ? '' : `<p class="note">${t(F.whatsappNote)}</p>`}<p class="status" role="status"></p></form>`;
};
const contactBand = () => `<section class="band sky"><div class="wrap split top"><div class="stack"><h2>${t(T.form.title)}</h2><p>${t(T.form.text)}</p><div class="contact-links">${phoneLink()}${whatsappLink()}${emailLink()}</div></div>${form()}</div></section>`;

const boardList = list => `<ul class="board">${list.map(m => `<li>${m.photo ? `<img src="${img(m.photo)}" alt="${attr(m.name)}" loading="lazy">` : `<span class="initials" aria-hidden="true">${esc(raw(m.name).split(/\s+/).map(w => w[0]).slice(0, 2).join(L.dir === 'rtl' ? ' ' : ''))}</span>`}<strong>${t(m.name)}</strong><span>${t(m.role)}</span></li>`).join('')}</ul>`;

// Opens the recruitment form in a new tab. Without "memberForm" in settings.json it leads to the contact page.
const memberButton = (cls, fallback = 'contact.html#join') => site.memberForm
  ? `<a class="${cls}" href="${esc(site.memberForm)}" target="_blank" rel="noopener">${t(T.common.becomeMember)}</a>`
  : `<a class="${cls}" href="${fallback}" data-topic="member">${t(T.common.becomeMember)}</a>`;

// ---------- page frame ----------
function page(file, title, description, body, current) {
  const C = T.common;
  const link = (f, label) => `<a href="${f}"${current === f ? ' aria-current="page"' : ''}>${t(label)}</a>`;
  const inYears = /^\d{4}\.html$/.test(file);
  const url = l => `${site.siteUrl.replace(/\/$/, '')}/${l.folder}${file === 'index.html' ? '' : file}`;
  const fullTitle = file === 'index.html' ? `${raw(C.siteName)} | ${raw(title)}` : `${raw(title)} | ${raw(C.siteName)}`;
  const html = `<!doctype html>
<html lang="${L.code}" dir="${L.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${attr(description)}">
<meta name="theme-color" content="#130F2D">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(fullTitle)}">
<meta property="og:description" content="${attr(description)}">
${site.siteUrl ? `<meta property="og:url" content="${esc(url(L))}">
<meta property="og:image" content="${esc(site.siteUrl.replace(/\/$/, ''))}/images/share.jpg">
<link rel="canonical" href="${esc(url(L))}">
${LANGS.map(l => `<link rel="alternate" hreflang="${l.code}" href="${esc(url(l))}">`).join('\n')}
` : ''}<link rel="icon" href="${base}images/favicon.png">
<link rel="apple-touch-icon" href="${base}images/apple-touch-icon.png">
<link rel="stylesheet" href="${base}style.css">
</head>
<body${{ 'index.html': ' class="home"', 'about.html': ' class="about"' }[file] || ''}>
<a class="skip" href="#main">${t(C.skip)}</a>
<header class="site-head"><div class="wrap">
<a class="logo" href="index.html"><img src="${base}images/logo.png" alt="${attr(C.siteName)}" width="127" height="64"></a>
<button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu">${t(C.menu)}</button>
<div class="menu" id="menu">
<nav aria-label="${attr(C.mainMenu)}">
${link('about.html', T.about.nav)}
<div class="drop"><a href="projects.html"${current === 'projects.html' ? ' aria-current="page"' : ''}>${t(T.projects.nav)}</a><button type="button" class="drop-btn" aria-expanded="false" aria-label="${attr(T.projects.yearsTitle)}"></button><div class="drop-list">${years.map(y => `<a href="${y.year}.html"${inYears && file === y.year + '.html' ? ' aria-current="page"' : ''}>${yearName(y)}</a>`).join('')}</div></div>
${link('programs.html', T.programs.nav)}
${link('partners.html', T.partners.nav)}
${link('contact.html', T.contact.nav)}
</nav>
<nav class="langs" aria-label="${attr(C.language)}"><div class="drop"><button type="button" class="lang-btn" aria-expanded="false" aria-label="${attr(C.language)} : ${L.name}"><svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M2 10h16M10 2c5 5 5 11 0 16M10 2c-5 5-5 11 0 16"/></svg>${L.name}</button><div class="drop-list">${LANGS.map(l => `<a href="${base}${l.folder}${file}" lang="${l.code}" hreflang="${l.code}"${l === L ? ' aria-current="true"' : ''}>${l.name}</a>`).join('')}</div></div></nav>
<div class="actions">${memberButton('btn ghost small')}<a class="btn small" href="contact.html#partner">${t(C.becomePartner)}</a></div>
</div></div></header>
<main id="main">
${body}
</main>
<footer class="site-foot"><div class="wrap"><div><img src="${base}images/logo-white.png" alt="${attr(C.siteName)}" width="159" height="80"><p>${t(C.footer)}</p></div>
<div class="foot-links">${phoneLink()}${emailLink()}<nav aria-label="${attr(C.socialLabel)}">${socials()}</nav></div></div></footer>
<dialog class="viewer" aria-label="${attr(T.projects.nav)}"><button type="button" class="v-close" aria-label="${attr(C.close)}">✕</button><button type="button" class="v-prev" aria-label="${attr(C.previousPhoto)}"></button><figure><img alt=""><figcaption></figcaption></figure><button type="button" class="v-next" aria-label="${attr(C.nextPhoto)}"></button></dialog>
<script src="${base}script.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, L.folder, file), html);
}

// ---------- pages ----------
function home() {
  const H = T.home;
  page('index.html', H.title, H.description, `
<section class="hero"><div class="wrap"><h1>${ltr(H.title)}</h1>
<div class="hero-photo"><img src="${img('home.jpg')}" alt="${attr(H.photoAlt)}" width="761" height="450" fetchpriority="high"></div>
<div class="hero-text"><p class="hero-lead">${t(H.lead)}</p><p class="lead">${t(H.text)}</p>
<div class="btns"><a class="btn" href="projects.html">${t(H.discover)}</a><a class="btn ghost" href="contact.html#partner">${t(T.common.becomePartner)}</a></div></div></div></section>
<section class="band blue figures"><div class="wrap">${stats(site.figures)}</div></section>
<section class="band"><div class="wrap stack"><h2>${t(H.projectsTitle)}</h2><div class="cards highlights">${featured.slice(0, 4).map((a, i) => card(a, ['lead-card', 'lead-card flip'][i])).join('')}</div><p><a class="more" href="projects.html">${t(H.allProjects)}</a></p></div></section>
<section class="band mist"><div class="wrap stack"><h2>${t(H.partnersTitle)}</h2><ul class="logos">${site.partners.filter(p => p.logo).map(p => `<li><a href="partners.html"><img src="${img(p.logo)}" alt="${attr(p.name)}" loading="lazy"></a></li>`).join('')}</ul></div></section>
<section class="choices"><div class="choice blue"><h2>${t(T.common.becomePartner)}</h2><p>${t(H.partnerCard)}</p><a class="btn" href="contact.html#partner">${t(T.common.becomePartner)}</a></div><div class="choice teal"><h2>${t(T.common.becomeMember)}</h2><p>${t(H.memberCard)}</p>${memberButton('btn')}</div></section>`, 'index.html');
}

function about() {
  const A = T.about;
  const team = site.team.filter(m => raw(m.name));
  const photo = (file, alt, pos) => ({ file, alt, pos });
  page('about.html', A.title, A.intro[0], `
<section class="about-top"><div class="wrap"><div class="about-text"><h1>${t(A.title)}</h1>${A.intro.map(p => `<p>${t(p)}</p>`).join('')}</div>${gallery([
    photo('members-guests-gathered-stage-founding-assembly.jpg', T.home.photoAlt),
    photo('members-raise-hands-together-circle.jpg', findAlt('members-raise-hands-together-circle.jpg')),
    photo('about-twenty-founding-members-pose-selfie.jpg', findAlt('about-twenty-founding-members-pose-selfie.jpg'), '0% 50%')])}</div></section>
<section class="band mist"><div class="wrap stack"><div class="cards three ruled"><div><h3>${t(A.visionTitle)}</h3><p>${t(A.vision)}</p></div><div><h3>${t(A.missionTitle)}</h3><p>${t(A.mission)}</p></div><div><h3>${t(A.valuesTitle)}</h3><ul class="plain">${A.values.map(v => `<li>${t(v)}</li>`).join('')}</ul></div></div><p class="note">${t(A.visionNote)}</p></div></section>
<section class="band"><div class="wrap stack"><h2>${t(A.storyTitle)}</h2><dl class="story">${A.story.map(s => `<div><dt>${t(s.date)}</dt><dd>${t(s.text)}</dd></div>`).join('')}</dl></div></section>
${team.length ? `<section class="band mist"><div class="wrap stack"><h2>${t(A.teamTitle)}</h2>${boardList(team)}</div></section>` : ''}
<section class="band deep"><div class="wrap stack"><h2>${t(A.networkTitle)}</h2><div class="cards two network">${A.network.map(n => `<div><h3>${t(n.title)}</h3>${n.text.map(p => `<p>${t(p)}</p>`).join('')}${stats(n.figures)}</div>`).join('')}</div></div></section>
<section class="band"><div class="wrap stack"><h2>${t(A.missionsTitle)}</h2><div class="cards four ruled">${A.missions.map(m => `<div><h3>${t(m.title)}</h3><p>${t(m.text)}</p></div>`).join('')}</div></div></section>` + contactBand(), 'about.html');
}

// Photo descriptions already written in the year files are reused everywhere else.
function findAlt(file) {
  let found = '';
  const walk = o => {
    if (!o || typeof o !== 'object' || found) return;
    if (o.file === file && o.alt) { found = o.alt; return; }
    Object.values(o).forEach(walk);
  };
  walk(years);
  return found;
}

function projects() {
  const P = T.projects;
  const strip = y => {
    const seen = new Set(), list = [];
    [y.cover, ...(y.actions || []).flatMap(a => (a.photos || []).slice(0, 1)), ...(y.sessions || []).map(s => (s.photos || [])[0]), ...(y.actions || []).flatMap(a => a.photos || [])]
      .forEach(p => { if (p && !seen.has(p.file)) { seen.add(p.file); list.push(p); } });
    return list.slice(0, 5);
  };
  page('projects.html', P.nav, P.intro, head(P.nav, P.intro) + `
<section class="flush pad-bottom"><div class="wrap"><div class="cards three">${featured.map((a, i) => card(a, i ? '' : 'lead-card')).join('')}</div></div></section>
<section class="band mist" id="years"><div class="wrap stack"><div class="split"><h2>${t(P.yearsTitle)}</h2><p>${t(P.yearsIntro)}</p></div>
${years.map(y => `<article class="year-row"><a class="year-link" href="${y.year}.html"><span class="year-tag ${y.colour}"><strong>${y.year}</strong><span>${y.planned ? yearName(y) : `${t(P.see)} ${y.year}`}</span></span><span class="strip">${strip(y).map(p => picture(p)).join('')}</span></a>
<ul class="year-items">${y.actions.map(a => `<li>${t(a.title)}</li>`).join('')}</ul></article>`).join('')}</div></section>` + contactBand(), 'projects.html');
}

function programs() {
  const P = T.programs;
  page('programs.html', P.nav, P.intro, head(P.nav, P.intro) + `
<section class="flush pad-bottom"><div class="wrap areas">${P.areas.map(a => `<article>${gallery(a.photos.map(f => ({ file: f, alt: findAlt(f) })))}<div class="stack tight"><h2>${t(a.title)}</h2><p>${t(a.text)}</p><dl class="facts block"><div><dt>${t(P.examples)}</dt><dd>${t(a.examples)}</dd></div></dl></div></article>`).join('')}</div></section>
<section class="band mist"><div class="wrap stack"><h2>${t(P.themesTitle)}</h2><div class="themes">${P.themes.map(h => `<article><img src="${img(h.photo)}" alt="${attr(findAlt(h.photo))}" loading="lazy"><h3>${t(h.title)}</h3><ul>${h.projects.map(p => `<li><a href="${p.year}.html"><span>${t(p.title)}</span><span>${p.year}</span></a></li>`).join('')}</ul></article>`).join('')}</div></div></section>` + contactBand(), 'programs.html');
}

function partners() {
  const P = T.partners;
  page('partners.html', P.title, P.intro, head(P.title, P.intro) + `
<section class="flush pad-bottom"><div class="wrap"><div class="partner-grid">${site.partners.map(p => `<article><div class="frame">${p.logo ? `<img src="${img(p.logo)}" alt="" loading="lazy">` : `<span aria-hidden="true">${t(p.name)}</span>`}</div><h2>${t(p.name)}</h2><p>${t(p.text)}</p></article>`).join('')}</div></div></section>
<section class="band blue"><div class="wrap cta"><div><h2>${t(P.ctaTitle)}</h2><p class="lead">${t(P.ctaText)}</p></div><a class="btn" href="contact.html#partner">${t(T.common.becomePartner)}</a></div></section>`, 'partners.html');
}

function contact() {
  const C = T.contact;
  page('contact.html', C.title, C.intro, `
<section class="band sky"><div class="wrap split top contact-top"><div class="stack"><h1>${t(C.title)}</h1><p class="lead">${t(C.intro)}</p>
<dl class="details">${site.phone ? `<div><dt>${t(C.phone)}</dt><dd>${phoneLink()}${whatsappLink()}</dd></div>` : ''}${site.email ? `<div><dt>${t(C.email)}</dt><dd>${emailLink()}</dd></div>` : ''}<div><dt>${t(C.follow)}</dt><dd>${socials()}</dd></div></dl></div>${form()}${site.map && site.map.embed ? `
<div class="map"><p><strong>${t(C.mapTitle)}</strong><span>${t(C.mapPlace)}</span><a href="${esc(site.map.link)}">${t(C.mapLink)}</a></p><iframe src="${esc(site.map.embed.replace('{lang}', L.code))}" title="${attr(C.mapTitle)} : ${attr(C.mapPlace)}" loading="lazy" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe></div>` : ''}</div></section>
<section class="band" id="partner"><div class="wrap stack"><div class="split"><h2>${t(C.partnerTitle)}</h2><p>${t(C.partnerIntro)}</p></div><div class="cards three ruled">${C.partnerWays.map(w => `<div><h3>${t(w.title)}</h3><p>${t(w.text)}</p><p class="get">${t(w.get)}</p></div>`).join('')}</div><p><a class="btn" href="#form" data-topic="partner">${t(T.common.becomePartner)}</a></p></div></section>
<section class="band mist" id="join"><div class="wrap stack"><h2>${t(C.joinTitle)}</h2><div class="cards three ruled">${C.joinSteps.map(w => `<div><h3>${t(w.title)}</h3><p>${t(w.text)}</p></div>`).join('')}</div><p>${memberButton('btn', '#form')}</p></div></section>`, 'contact.html');
}

function yearPage(y, i) {
  const Y = T.year;
  const hasTraining = y.trainings || y.sessions || y.forum || (y.plannedTrainings && !y.actionsIntro);
  const jump = [['actions', Y.actions, true], ['members', Y.members, y.members], ['training', Y.trainings, hasTraining], ['meetings', Y.meetings, y.meetings]].filter(j => j[2]);
  const cover = y.cover || y.actions.flatMap(a => a.photos || [])[0];
  let b = `<section class="year-hero ${y.colour}${cover ? '' : ' plain'}"><div><h1>${y.year}</h1><p>${t(y.summary)}</p>${y.stats ? stats(y.stats) : ''}
${jump.length > 1 ? `<p class="jump">${jump.map(j => `<a href="#${j[0]}">${t(j[1])}</a>`).join('')}</p>` : ''}</div>${cover ? picture(cover, true) : ''}</section>`;

  const actions = `<section class="band" id="actions"><div class="wrap stack"><h2>${t(y.actionsTitle)}</h2>${y.actionsIntro ? `<p>${t(y.actionsIntro)}</p>` : ''}${actionList(y.actions)}${y.actionsIntro && y.plannedTrainings ? planned(y.plannedTitles, y.plannedTrainings, y.plannedMeetups) : ''}</div></section>`;

  let training = '';
  if (hasTraining) {
    training = `<section class="band mist" id="training"><div class="wrap stack">${y.trainingsTitle && !(y.plannedTrainings && !y.trainings && !y.sessions) ? `<div class="split"><h2>${t(y.trainingsTitle)}</h2><p>${t(y.trainingsIntro)}</p></div>` : ''}
${y.trainings ? `<ul class="thumbs">${y.trainings.map(s => `<li>${s.photo ? `<div data-gallery>${zoom(s.photo)}</div>` : ''}<strong>${t(s.title)}</strong><span>${t(s.date)}</span>${s.participants ? `<span>${t(s.participants)}</span>` : ''}</li>`).join('')}</ul>` : ''}
${y.sessions ? `<div class="sessions">${y.sessions.map(s => card(s)).join('')}</div>` : ''}
${y.forum ? `<div class="forum"><div data-gallery>${zoom(y.forum.photos[0])}</div><div class="stack tight"><div><p class="date">${t(y.forum.date)}</p><h3>${t(y.forum.title)}</h3></div><p>${t(y.forum.text)}</p>${facts(y.forum.facts)}</div></div><div class="cards three posters">${y.forum.sessions.map(s => card(s)).join('')}</div>` : ''}
${y.plannedTrainings && !y.actionsIntro ? planned(y.plannedTitles, y.plannedTrainings, y.plannedMeetups) : ''}</div></section>`;
  }
  // 2021 was mostly a training year: its trainings come first, then the planned projects.
  b += y.actionsIntro ? training + actions : actions +
    (y.members ? `<section class="band sky" id="members"><div class="wrap stack"><div class="split"><h2>${t(y.membersTitle)}</h2><p>${t(y.membersIntro)}</p></div><div class="cards three">${y.members.map(a => card(a)).join('')}</div></div></section>` : '') + training;

  if (y.meetings) {
    b += `<section class="band" id="meetings"><div class="wrap stack"><div class="split"><h2>${t(y.meetingsTitle)}</h2><p>${t(y.meetingsIntro)}</p></div><div class="split top meetings">${y.meetingsPhotos ? gallery(y.meetingsPhotos) : ''}<ul class="agenda">${y.meetings.map(m => `<li><strong>${t(m.title)}</strong><span>${t(m.when)}${m.place ? `<br>${t(m.place)}` : ''}</span></li>`).join('')}</ul></div></div></section>`;
  }
  if (y.figures) {
    b += `<section class="band"><div class="wrap stack"><h2>${t(y.figuresTitle)}</h2><div class="cards three">${y.figures.map(f => {
      const max = Math.max(...f.rows.map(r => r.value));
      return `<div class="bars"><h3>${t(f.title)}</h3><ul>${f.rows.map(r => `<li><span>${t(r.label)}</span><strong>${r.value}</strong><i style="width:${Math.round(r.value / max * 100)}%"></i></li>`).join('')}</ul></div>`;
    }).join('')}</div></div></section>`;
  }
  if (y.board) b += `<section class="band mist"><div class="wrap stack"><h2>${t(y.boardTitle)}</h2>${boardList(y.board)}${y.thanks ? `<p>${t(y.thanks)}</p>` : ''}</div></section>`;

  const prev = years[i - 1], next = years[i + 1];
  b += `<nav class="year-nav" aria-label="${attr(Y.otherYears)}"><div class="wrap">${prev ? `<a href="${prev.year}.html">${t(Y.previous)} ${prev.year}</a>` : '<span></span>'}<a href="projects.html#years">${t(Y.all)}</a>${next ? `<a href="${next.year}.html">${t(Y.next)} ${next.year}</a>` : '<span></span>'}</div></nav>`;
  const title = y.planned ? `${raw(T.common.programme)} ${y.year}` : String(y.year);
  page(`${y.year}.html`, title, y.summary || T.home.description, b + contactBand(), 'projects.html');
}

// ---------- run ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
fs.cpSync(path.join(ROOT, 'src'), OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

for (const lang of LANGS) {
  L = lang;
  base = L.folder ? '../' : '';
  fs.mkdirSync(path.join(OUT, L.folder), { recursive: true });
  home(); about(); projects(); programs(); partners(); contact();
  years.forEach(yearPage);
}

if (site.siteUrl) {
  const root = site.siteUrl.replace(/\/$/, '');
  const files = ['', 'about.html', 'projects.html', 'programs.html', 'partners.html', 'contact.html', ...years.map(y => `${y.year}.html`)];
  fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${LANGS.flatMap(l => files.map(f => `<url><loc>${root}/${l.folder}${f}</loc></url>`)).join('\n')}\n</urlset>\n`);
}

console.log(`Site built in docs/ : ${LANGS.length * (6 + years.length)} pages, years ${years.map(y => y.year).join(', ')}`);
if (missing.length) console.warn('Missing photos in src/images/ :\n  ' + [...new Set(missing)].join('\n  '));
