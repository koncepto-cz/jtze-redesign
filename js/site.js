// JTZE prototyp – přepínání stránek, filtr firem, kotvy, reference, formuláře.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---- Data: 6 firem je z wireframu, zbytek jsou zástupné položky do počtu 19 ---- */
const FIRMS = [
  { n: 'Statek Sobětice', p: 'Sobětice · Plzeňský kraj', r: 'cz', x: 150, y: 250 },
  { n: 'Eurofarms Jihlava', p: 'Heroltice · kraj Vysočina', r: 'cz', x: 300, y: 262 },
  { n: 'Eurofarms Agro-B', p: 'obec · Jihočeský kraj', r: 'cz', x: 222, y: 296 },
  { n: 'Rolana', p: 'obec · Ústecký a Středočeský kraj', r: 'cz', x: 236, y: 196 },
  { n: 'Salix Morava', p: 'obec · Olomoucký kraj', r: 'mo', x: 396, y: 214 },
  { n: 'Agrosumak', p: 'obec · Moravskoslezský kraj', r: 'mo', x: 440, y: 204 },
];
const fill = (r, count, label, pts) => { for (let i = 0; i < count; i++) FIRMS.push({ n: 'Společnost – doplnit', p: label, r, x: pts[i][0], y: pts[i][1], ph: true }); };
fill('cz', 7, 'obec · kraj (Čechy)', [[180,214],[270,180],[330,170],[196,262],[260,240],[340,220],[150,290]]);
fill('mo', 3, 'obec · kraj (Morava)', [[380,250],[420,240],[360,226]]);
fill('sk', 3, 'obec · kraj (Slovensko)', [[380,300],[450,290],[510,306]]);

/* ---- Seznam firem + body na mapě + filtr ---- */
const firmsEl = $('#firms'), map = $('#map');
FIRMS.forEach((f, i) => {
  const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  c.setAttribute('cx', f.x); c.setAttribute('cy', f.y); c.setAttribute('r', 9); c.setAttribute('class', 'dot'); c.dataset.i = i;
  map.appendChild(c);
});
function renderFirms(r) {
  firmsEl.innerHTML = '';
  FIRMS.forEach((f, i) => {
    const show = r === 'all' || f.r === r;
    $(`.dot[data-i="${i}"]`).classList.toggle('off', !show);
    if (!show) return;
    const a = document.createElement('a');
    a.href = '#home'; a.dataset.i = i; if (f.ph) a.className = 'ph-note';
    a.innerHTML = `<span><b>${f.n}</b><small>${f.p}</small></span><span aria-hidden="true">→</span>`;
    a.onmouseenter = a.onfocus = () => $(`.dot[data-i="${i}"]`).classList.add('hi');
    a.onmouseleave = a.onblur = () => $(`.dot[data-i="${i}"]`).classList.remove('hi');
    firmsEl.appendChild(a);
  });
  firmsEl.scrollTop = 0;
}
$$('#tabs button').forEach(b => b.onclick = () => {
  $$('#tabs button').forEach(x => x.setAttribute('aria-selected', x === b));
  renderFirms(b.dataset.r);
});
renderFirms('all');
addEventListener('claude:export', e => e.detail.setRows('#firms', FIRMS.map(f => ({ 'Společnost': f.n, 'Místo': f.p }))));

/* ---- Kontakty podle kraje ---- */
$('#contacts').innerHTML = [['Eurofarms Jihlava','kraj Vysočina'],['Eurofarms Agro-B','Jihočeský kraj'],['Rolana','Ústecký a Středočeský kraj'],['Salix Morava','Olomoucký kraj'],['firma – doplnit','Zlínský kraj'],['Agrosumak','Moravskoslezský kraj']]
  .map(([n, k]) => `<article><h3>${n}</h3><div class="k">${k}</div><div class="person"><i></i><div><b>Jméno Příjmení</b><small>správa pozemků</small><span>+420 XXX XXX XXX · e-mail</span></div></div><a class="link" href="#vlastnici">Stránka firmy</a></article>`).join('');

/* ---- Přepínání stránek podle #hash ---- */
const views = { home: $('#view-home'), vlastnici: $('#view-vlastnici') };
let pendingScroll = null;
function route() {
  const name = location.hash.slice(1) in views ? location.hash.slice(1) : 'home';
  const changed = views[name].hidden;
  for (const k in views) views[k].hidden = k !== name;
  $$('[data-nav]').forEach(a => a.toggleAttribute('aria-current', a.dataset.nav === name));
  document.title = name === 'home' ? 'JTZE – prototyp webu' : 'Pro vlastníky půdy – JTZE (prototyp)';
  $('#nav').classList.remove('open');
  if (pendingScroll) { const id = pendingScroll; pendingScroll = null; requestAnimationFrame(() => scrollToId(id)); }
  else if (changed) scrollTo(0, 0);
}
function scrollToId(id) {
  const el = document.getElementById(id); if (!el) return;
  const off = el.closest('#view-vlastnici') ? 120 : 56;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - off, behavior: 'smooth' });
}
addEventListener('hashchange', route);
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) {
    const target = go.getAttribute('href').slice(1);
    if ((location.hash.slice(1) || 'home') === target) { e.preventDefault(); scrollToId(go.dataset.go); $('#nav').classList.remove('open'); }
    else pendingScroll = go.dataset.go;
    return;
  }
  const to = e.target.closest('[data-to]');
  if (to) {
    e.preventDefault();
    if (to.dataset.pick) $('#z-' + to.dataset.pick).click();
    scrollToId(to.dataset.to);
    return;
  }
  const same = e.target.closest('a[href^="#"]');
  if (same && same.getAttribute('href') === (location.hash || '#home') && !same.closest('.firms,.jobs,.art,.tile')) scrollTo({ top: 0, behavior: 'smooth' });
});
route();

/* ---- Hlavička, mobilní menu, aktivní kotva ---- */
const hdr = $('#hdr');
const onScroll = () => {
  hdr.classList.toggle('solid', scrollY > 40);
  if (!views.vlastnici.hidden) {
    let cur = null;
    $$('.anch button').forEach(b => { const s = document.getElementById(b.dataset.to); if (s && s.getBoundingClientRect().top < 180) cur = b; });
    $$('.anch button').forEach(b => b.classList.toggle('on', b === (cur || $('.anch button'))));
  }
};
addEventListener('scroll', onScroll, { passive: true }); onScroll();
$('#burger').onclick = () => { const o = $('#nav').classList.toggle('open'); $('#burger').setAttribute('aria-expanded', o); hdr.classList.add('solid'); };

/* ---- Reference: posun šipkami ---- */
const refs = $('#refs');
const step = d => refs.scrollBy({ left: d * (refs.firstElementChild.offsetWidth + 24), behavior: 'smooth' });
$('#rp').onclick = () => step(-1); $('#rn').onclick = () => step(1);
refs.addEventListener('keydown', e => { if (e.key === 'ArrowRight') step(1); if (e.key === 'ArrowLeft') step(-1); });

/* ---- Formuláře: jen ukázka, nic se neodesílá ---- */
$('#form').addEventListener('submit', e => {
  e.preventDefault();
  const msg = $('#form-msg'); msg.hidden = false;
  const miss = ['f-jmeno', 'f-email', 'f-zprava'].filter(id => !$('#' + id).value.trim());
  if (miss.length || !$('#f-souhlas').checked) { msg.className = 'full note'; msg.textContent = 'Vyplňte prosím jméno, e-mail a zprávu a potvrďte souhlas.'; if (miss[0]) $('#' + miss[0]).focus(); return; }
  msg.className = 'full note ok'; msg.textContent = 'Tohle je prototyp – formulář vypadá vyplněný správně, ale nic se neodeslalo.';
  e.target.reset();
});
$('#nl').addEventListener('submit', e => {
  e.preventDefault();
  const ok = /.+@.+\..+/.test($('#nl-email').value), msg = $('#nl-msg');
  msg.className = ok ? 'note ok' : 'note';
  msg.textContent = ok ? 'Tohle je prototyp – přihlášení k odběru se neodeslalo.' : 'Zadejte prosím platný e-mail.';
  if (ok) e.target.reset();
});
