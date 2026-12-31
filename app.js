/* Tienda online — cliente. Habla solo con la "nube" de Google (la misma que usa FeGest), así anda aunque la notebook esté apagada. */
(function () {
'use strict';
const CFGL = window.TIENDA_CONFIG || {};
const VER = '1.0.37';
/* Una sola app para todos los negocios: cada uno se identifica por su link  (…/?s=<id de su nube de Google>).
   Los datos de cada negocio (carrito, pedidos, usuario, catálogo) se guardan por separado en el celular. */
const RE_HUB = /^https:\/\/script\.google\.com\/(?:a\/macros\/[A-Za-z0-9.\-]+\/|macros\/)s\/[A-Za-z0-9_-]{15,200}\/exec$/;
const RE_ALIAS = /^[a-z0-9][a-z0-9-]{1,30}$/;
const idDe = hub => { let n = 7; for (let i = 0; i < hub.length; i++) n = (n * 31 + hub.charCodeAt(i)) >>> 0; return hub ? n.toString(36) : 'x'; };
let TENANT = (() => {
  let hub = '', enlace = '', alias = '', viaRuta = false;
  try {
    const q = new URLSearchParams(location.search), s = q.get('s'), h = q.get('h'), t = (q.get('t') || '').toLowerCase(), fga = String(window.FG_ALIAS || '').toLowerCase();
    if (fga && RE_ALIAS.test(fga)) { alias = fga; viaRuta = true; }       // link corto de verdad: .../nombre  (la carpeta "nombre" la crea publicar_tienda.py)
    else if (s && /^[A-Za-z0-9_-]{15,200}$/.test(s)) { hub = 'https://script.google.com/macros/s/' + s + '/exec'; enlace = 's=' + s; }
    else if (h && RE_HUB.test(h)) { hub = h; enlace = 'h=' + encodeURIComponent(h); }
    else if (t) { alias = RE_ALIAS.test(t) ? t : ''; enlace = alias ? 't=' + alias : ''; }       // link corto: se resuelve en resolverAlias()
    if (hub) { try { localStorage.setItem('fgt__ultima', JSON.stringify({ hub, enlace })); } catch (e) { /* sin espacio */ } }
    else if (!t && !alias) { const u = JSON.parse(localStorage.getItem('fgt__ultima') || 'null'); if (u && RE_HUB.test(u.hub)) { hub = u.hub; enlace = u.enlace; } }
  } catch (e) { /* sigue */ }
  if (!hub && !alias && CFGL.hub) hub = String(CFGL.hub);        // tienda alojada aparte con su propio config.js
  return { hub, enlace, alias, viaRuta, id: idDe(hub), noExiste: false, sinRed: false };
})();
/* Link corto  (…/nombre  o  …/?t=nombre): el creador lo registra en tiendas.json (junto a la app) y apunta a la nube del negocio.
   Para …/nombre existe una carpeta "nombre" con un index.html que fija window.FG_ALIAS y apunta a los archivos de la app con "../". */
const RAIZ = () => (TENANT.viaRuta ? '../' : '');
async function resolverAlias() {
  if (!TENANT.alias || TENANT.hub) return;
  const alias = TENANT.alias, fijar = hub => {
    TENANT.hub = hub; TENANT.id = idDe(hub);
    try { localStorage.setItem('fgt__ultima', JSON.stringify({ hub, enlace: 't=' + alias })); localStorage.setItem('fgt__alias_' + alias, JSON.stringify({ hub })); } catch (e) { /* sin espacio */ }
  };
  let reg = null;
  try { const r = await fetch(RAIZ() + 'tiendas.json', { cache: 'no-cache' }); if (r.ok) reg = await r.json(); } catch (e) { reg = null; }
  const v = reg && reg.tiendas && typeof reg.tiendas[alias] === 'string' ? reg.tiendas[alias].trim() : '';
  const hub = /^[A-Za-z0-9_-]{15,200}$/.test(v) ? 'https://script.google.com/macros/s/' + v + '/exec' : (RE_HUB.test(v) ? v : '');
  if (hub) { fijar(hub); return; }
  if (!reg) {                                                      // sin internet: la última vez que se abrió este link
    try { const g = JSON.parse(localStorage.getItem('fgt__alias_' + alias) || 'null'); if (g && RE_HUB.test(g.hub)) { fijar(g.hub); return; } } catch (e) { /* sigue */ }
    TENANT.sinRed = true; return;
  }
  TENANT.noExiste = true;
}
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
const LS = {
  get(k, d) { try { const v = localStorage.getItem('fgt_' + TENANT.id + '_' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('fgt_' + TENANT.id + '_' + k, JSON.stringify(v)); } catch (e) { /* sin espacio */ } }
};
const ICON = {
  home: '<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-2-4-6-3-5 0 .5 1.3 3 1 5 0zm0 0c2-4 6-3 5 0-.5 1.3-3 1-5 0z"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  bag: '<path d="M5 8h14l-1 12H6L5 8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  wa: '<path d="M20 12a8 8 0 1 1-14.8 4.2L4 20l3.9-1.1A8 8 0 0 1 20 12z"/><path d="M9 9c0 3 3 6 6 6l1-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z"/>'
};
const ic = (n, s) => '<svg class="ic" width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[n] || '') + '</svg>';

/* ───────── estado ───────── */
const S = { cat: null, P: new Map(), C: new Map(), ok: false, err: '', ts: '', pag: 1, q: '', co: null, ult: 0 };
let CF = {};            // configuración pública de la tienda (viene del catálogo)
const PAL = { tienda: null, rosa: ['#8a1c4a', '#c2467d', '#f2799f'], verde: ['#1d4d3a', '#3b8a68', '#8ac9a4'], azul: ['#14305c', '#2f6db5', '#7fb3ea'], negro: ['#1a1a1a', '#4a4a4a', '#c9a24a'] };
function mon(n) { n = r2(n); const neg = n < 0; n = Math.abs(n); const e = Math.floor(n), d = Math.round((n - e) * 100); return (neg ? '-' : '') + (CF.moneda || '$') + ' ' + String(e).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (d ? ',' + String(d).padStart(2, '0') : ''); }

/* ───────── nube ───────── */
async function hub(a, datos, ms) {
  if (!TENANT.hub) throw new Error('La tienda todavía no está conectada.');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), ms || 25000);
  try {
    const r = await fetch(TENANT.hub, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ a }, datos || {})), signal: ctl.signal });
    return await r.json();
  } catch (e) {
    throw new Error(e && e.name === 'AbortError' ? 'Tardó demasiado. Revisá tu conexión y probá de nuevo.' : 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.');
  } finally { clearTimeout(t); }
}

/* ───────── apariencia ───────── */
function ui() { return Object.assign({ tema: 'auto', fuente: 'elegante', tam: 1, pal: 'tienda' }, LS.get('ui', {})); }
function aplicarUI() {
  const u = ui(), h = document.documentElement;
  const oscuro = u.tema === 'oscuro' || (u.tema === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  h.dataset.tema = oscuro ? 'oscuro' : 'claro';
  h.dataset.fuente = u.fuente;
  h.style.setProperty('--fs', [14.5, 16, 18, 20][u.tam] + 'px');
  const base = [CF.color1 || '#25364a', CF.color2 || '#4a6b8a', CF.color3 || '#e07a3f'];
  const c = PAL[u.pal] || base;
  h.style.setProperty('--c1', c[0]); h.style.setProperty('--c2', c[1]); h.style.setProperty('--c3', c[2]);
  const m = $('#metaTheme'); if (m) m.content = c[0];
}
function guardarUI(cambios) { LS.set('ui', Object.assign(ui(), cambios)); aplicarUI(); }

/* ───────── marca del negocio: logo, íconos y "instalar app" propios de cada tienda ───────── */
function imgCargar(src) { return new Promise(ok => { const i = new Image(); if (!/^data:/.test(src)) i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; }); }
function hacerIconos(img, nombre, c1, c2) {
  let fondoLogo = '#ffffff';
  if (img) {                      // logo clarito → el ícono lleva fondo de color para que se vea
    try {
      const m = document.createElement('canvas'); m.width = m.height = 40; const g = m.getContext('2d'); g.drawImage(img, 0, 0, 40, 40);
      const px = g.getImageData(0, 0, 40, 40).data; let suma = 0, n = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i + 3] > 128) { suma += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]; n++; }
      if (n && suma / n > 205) fondoLogo = c1;
    } catch (e) { /* sigue */ }
  }
  const inicial = (String(nombre || 'T').trim().match(/[A-Za-zÀ-ÿ0-9]/) || ['T'])[0].toUpperCase();
  const dibujar = (w, modo) => {
    const cv = document.createElement('canvas'); cv.width = cv.height = w; const g = cv.getContext('2d');
    const redondo = modo === 'any' || modo === 'logo';
    const forma = () => { g.beginPath(); if (redondo && g.roundRect) g.roundRect(0, 0, w, w, w * .2); else g.rect(0, 0, w, w); g.closePath(); };
    if (img) {
      if (modo !== 'logo') { forma(); g.fillStyle = fondoLogo; g.fill(); }
      const pad = modo === 'maskable' ? .22 : (modo === 'logo' ? .04 : .12), caja = w * (1 - 2 * pad);
      const iw0 = img.naturalWidth || 256, ih0 = img.naturalHeight || 256, k = Math.min(caja / iw0, caja / ih0);
      g.drawImage(img, (w - iw0 * k) / 2, (w - ih0 * k) / 2, iw0 * k, ih0 * k);
    } else {
      forma(); const gr = g.createLinearGradient(0, 0, w, w); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 ' + Math.round(w * (modo === 'maskable' ? .4 : .56)) + 'px system-ui,-apple-system,Segoe UI,Roboto,sans-serif';
      g.fillText(inicial, w / 2, w / 2 + w * .03);
    }
    return cv.toDataURL('image/png');
  };
  return { i192: dibujar(192, 'any'), i512: dibujar(512, 'any'), mask: dibujar(512, 'maskable'), apple: dibujar(180, 'full'), favicon: dibujar(64, 'any'), logo: dibujar(128, 'logo') };
}
let marcaClave = '', manifestUrl = '';
async function aplicarMarca() {
  const nombre = CF.nombre || 'Tienda', c1 = CF.color1 || '#25364a', c2 = CF.color2 || '#4a6b8a', logo = String(CF.logo || '');
  const clave = [nombre, c1, c2, logo.length, logo.slice(-40)].join('|');
  if (clave === marcaClave) return; marcaClave = clave;
  const img = logo ? await imgCargar(logo) : null;
  if (clave !== marcaClave) return;
  let ic; try { ic = hacerIconos(img, nombre, c1, c2); } catch (e) { return; }
  const lg = $('#brandLogo'); if (lg) { lg.src = ic.logo; lg.hidden = false; }
  const link = (rel, href) => { let l = document.querySelector('link[rel="' + rel + '"]'); if (!l) { l = document.createElement('link'); l.rel = rel; document.head.appendChild(l); } l.href = href; };
  link('icon', ic.favicon); link('apple-touch-icon', ic.apple);
  let mt = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (!mt) { mt = document.createElement('meta'); mt.name = 'apple-mobile-web-app-title'; document.head.appendChild(mt); }
  mt.content = nombre.slice(0, 20);
  const dir = location.origin + location.pathname.replace(/[^/]*$/, ''), inicio = dir + (TENANT.enlace ? '?' + TENANT.enlace : '');
  const pal = nombre.split(/\s+/)[0], corto = nombre.length <= 12 ? nombre : (pal.length >= 3 && pal.length <= 12 ? pal : nombre.slice(0, 12));
  const man = {
    id: inicio, name: nombre.slice(0, 45), short_name: corto, description: CF.lema || 'Tienda online', lang: 'es-AR', start_url: inicio, scope: dir,
    display: 'standalone', orientation: 'portrait', background_color: '#ffffff', theme_color: c1, categories: ['shopping'],
    icons: [{ src: ic.i192, sizes: '192x192', type: 'image/png', purpose: 'any' }, { src: ic.i512, sizes: '512x512', type: 'image/png', purpose: 'any' }, { src: ic.mask, sizes: '512x512', type: 'image/png', purpose: 'maskable' }]
  };
  try {
    const url = URL.createObjectURL(new Blob([JSON.stringify(man)], { type: 'application/manifest+json' }));
    const viejo = manifestUrl; link('manifest', url); manifestUrl = url; if (viejo) setTimeout(() => URL.revokeObjectURL(viejo), 5000);
  } catch (e) { /* el celular usa el manifest genérico */ }
}

/* ───────── catálogo ───────── */
function cargarCat(cat) {
  S.cat = cat; S.P = new Map(); S.C = new Map();
  CF = cat.cfg || {};
  (cat.prods || []).forEach(p => S.P.set(p.i, p));
  (cat.combos || []).forEach(c => S.C.set(c.i, c));
  S.ts = cat.ts || ''; S.ok = true;
  aplicarUI();
  document.title = CF.nombre || 'Tienda';
  $('#brandName').textContent = CF.nombre || 'Tienda';
  aplicarMarca();
  const av = $('#avisoCerrada'); av.hidden = CF.abierta !== false; av.textContent = CF.mensaje_cerrada || 'Por ahora no estamos tomando pedidos. Podés mirar el catálogo.';
}
async function traerCat(forzar) {
  try {
    const r = await hub('t_cat', { ts: forzar ? '' : S.ts }, 20000);
    if (r && r.ok && r.json) { const cat = JSON.parse(r.json); cat.ts = r.ts || cat.ts; LS.set('cat', cat); const cambio = cat.ts !== S.ts; cargarCat(cat); S.err = ''; return cambio; }
    if (r && r.ok && r.vacio) { S.err = 'vacio'; }
    return false;
  } catch (e) { if (!S.ok) S.err = e.message; return false; }
}
const agotado = p => (p.vs && p.vs.length) ? p.vs.every(v => v[1] <= 0) || p.s <= 0 : p.s <= 0;
const esProx = p => p.s <= 0 && !!p.px;
const enOferta = p => p.pa && p.pa > p.p;
const pctOf = p => Math.round((1 - p.p / p.pa) * 100);
function stockTxt(s) {
  if (s <= 0) return ['Sin stock', 'no'];
  const m = CF.mostrar_stock || 'pocas';
  if (m === 'exacto') return [s <= (CF.stock_pocas || 3) ? '¡Últimas ' + s + ' unidades!' : 'Stock: ' + s + ' u.', s <= (CF.stock_pocas || 3) ? 'poco' : ''];
  if (m === 'pocas' && s <= (CF.stock_pocas || 3)) return ['¡Últimas unidades!', 'poco'];
  return ['Disponible', ''];
}
function fallbackImg(el) {
  const m = /\/d\/([\w-]+)/.exec(el.src);
  if (m && !el.dataset.f) { el.dataset.f = 1; el.src = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w1000'; }
  else { el.replaceWith(Object.assign(document.createElement('div'), { className: 'ph', textContent: '🛍' })); }
}
document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG' && e.target.dataset.fb) fallbackImg(e.target); }, true);
const imgTag = (u, alt, lazy) => u ? '<img data-fb="1" src="' + esc(u) + '" alt="' + esc(alt || '') + '" ' + (lazy === false ? '' : 'loading="lazy" ') + 'decoding="async">' : '<div class="ph">🛍</div>';

/* ───────── carrito ───────── */
const cartGet = () => LS.get('cart', []);
function cartSet(c) { LS.set('cart', c); pintarCarrito(); }
const keyOf = (k, v) => k + '|' + (v || '');
function resolver() {
  const lineas = [], avisos = [];
  let cart = cartGet(), cambio = false;
  const nuevo = [];
  for (const it of cart) {
    let p, max, nom, img, pr, cat = '';
    const id = Number(it.k.slice(1));
    if (it.k[0] === 'p') {
      p = S.P.get(id); if (!p) { avisos.push('Un producto ya no está disponible y lo sacamos del carrito.'); cambio = true; continue; }
      nom = p.n + (it.v ? ' - ' + it.v : ''); pr = p.p; img = (p.im || [])[0];
      if (it.v) { const v = (p.vs || []).find(x => x[0] === it.v); if (!v) { avisos.push('"' + p.n + ' - ' + it.v + '" ya no está disponible.'); cambio = true; continue; } max = Math.min(v[1], p.s); if (v[2]) img = v[2]; }
      else max = p.s;
    } else {
      p = S.C.get(id); if (!p) { avisos.push('Un combo ya no está disponible y lo sacamos del carrito.'); cambio = true; continue; }
      nom = p.n; pr = p.p; img = (p.im || [])[0]; max = p.s;
    }
    if (max <= 0) { avisos.push('"' + nom + '" se quedó sin stock y lo sacamos del carrito.'); cambio = true; continue; }
    let c = it.c; if (c > max) { avisos.push('De "' + nom + '" solo quedan ' + max + '. Ajustamos la cantidad.'); c = max; cambio = true; }
    lineas.push({ key: keyOf(it.k, it.v), k: it.k, v: it.v || '', c, name: nom, pr, img, max, combo: it.k[0] === 'c' });
    nuevo.push({ k: it.k, v: it.v || '', c });
  }
  if (cambio) LS.set('cart', nuevo);
  return { lineas, avisos };
}
function totales(lineas, entrega, pago) {
  const sub = r2(lineas.reduce((s, l) => s + l.pr * l.c, 0));
  const dto = pago === 'transferencia' ? Number(CF.dto_transferencia || 0) : 0;
  const desc = r2(sub * dto / 100);
  let envio = 0;
  if (entrega === 'envio') envio = (CF.envio_gratis_desde > 0 && sub >= CF.envio_gratis_desde) ? 0 : Number(CF.envio_costo || 0);
  return { sub, dto, desc, envio, total: r2(sub - desc + envio) };
}
function agregar(k, v, n) {
  if (CF.abierta === false) { toast('Por ahora no estamos tomando pedidos.', 1); return; }
  const id = Number(k.slice(1)), p = k[0] === 'p' ? S.P.get(id) : S.C.get(id); if (!p) return;
  let max = p.s; if (v) { const x = (p.vs || []).find(z => z[0] === v); max = x ? Math.min(x[1], p.s) : 0; }
  const cart = cartGet(), f = cart.find(x => x.k === k && (x.v || '') === (v || ''));
  const ya = f ? f.c : 0;
  if (max <= 0) { toast('Sin stock por ahora.', 1); return; }
  if (ya + (n || 1) > max) { toast('Solo quedan ' + max + ' unidades.', 1); if (ya >= max) return; }
  if (f) f.c = Math.min(max, ya + (n || 1)); else cart.push({ k, v: v || '', c: Math.min(max, n || 1) });
  cartSet(cart); toast('Agregado al carrito 🛍');
}
function cambiarCant(key, d) {
  const cart = cartGet(), i = cart.findIndex(x => keyOf(x.k, x.v) === key); if (i < 0) return;
  const { lineas } = resolver(), l = lineas.find(x => x.key === key);
  const c = cart[i].c + d;
  if (c <= 0) cart.splice(i, 1); else if (l && c > l.max) { toast('Solo quedan ' + l.max + ' unidades.', 1); return; } else cart[i].c = c;
  cartSet(cart); if (location.hash.startsWith('#/carrito') || location.hash.startsWith('#/pedir')) ruta();
}
function pintarCarrito() {
  const { lineas } = S.ok ? resolver() : { lineas: [] };
  const n = lineas.reduce((s, l) => s + l.c, 0), t = totales(lineas, '', '').sub;
  const b = $('#cartCount'); b.hidden = !n; b.textContent = n;
  const bar = $('#cartbar'), enCarrito = /^#\/(carrito|pedir|listo)/.test(location.hash);
  bar.hidden = !n || enCarrito;
  bar.innerHTML = '<span>' + ic('bag', 20) + ' Ver carrito (' + n + ')</span><b>' + mon(t) + '</b>';
}

/* ───────── utilidades de interfaz ───────── */
function toast(m, err) { const d = document.createElement('div'); d.className = 'toast' + (err ? ' err' : ''); d.textContent = m; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 2600); }
function abrirHoja(html) {
  $('#sheet').innerHTML = '<button class="cerrar" id="hojaX" aria-label="Cerrar">✕</button>' + html;
  $('#layer').hidden = false; $('#hojaX').onclick = cerrarHoja; document.body.style.overflow = 'hidden';
}
function cerrarHoja() { $('#layer').hidden = true; document.body.style.overflow = ''; }
$('#scrim').onclick = cerrarHoja;
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarHoja(); });
const wa = (tel, txt) => { let d = String(tel || '').replace(/\D/g, ''); if (d.length === 10) d = '549' + d; return 'https://wa.me/' + d + (txt ? '?text=' + encodeURIComponent(txt) : ''); };
function copiar(txt, el) { const ok = () => { toast('Copiado ✔'); }; if (navigator.clipboard) navigator.clipboard.writeText(txt).then(ok, () => toast('No se pudo copiar', 1)); else { const t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) { toast('No se pudo copiar', 1); } t.remove(); } }

/* ───────── tarjetas ───────── */
function cardProd(p) {
  const ag = agotado(p) && !esProx(p), px = esProx(p), [st, sc] = stockTxt(p.s);
  const conVar = p.vs && p.vs.length;
  const href = ag ? '' : (px ? '' : ' href="#/p/' + p.i + '"');
  const q = (cartGet().find(x => x.k === 'p' + p.i && !x.v) || {}).c || 0;
  let btn;
  if (ag) btn = '<button class="btn-add" disabled>Sin stock</button>';
  else if (px) btn = '<button class="btn-add" data-av="' + p.i + '">🔔 Avisame cuando llegue</button>';
  else if (conVar) btn = '<a class="btn-add"' + href + '>Elegir opción</a>';
  else if (q > 0) btn = '<div class="step"><button data-dec="p' + p.i + '" aria-label="Quitar uno">' + ic('minus', 18) + '</button><b>' + q + '</b><button data-inc="p' + p.i + '" aria-label="Agregar uno"' + (q >= p.s ? ' disabled' : '') + '>' + ic('plus', 18) + '</button></div>';
  else btn = '<button class="btn-add" data-add="p' + p.i + '" aria-label="Agregar ' + esc(p.n) + ' al carrito">' + ic('bag', 18) + ' Agregar al carrito</button>';
  return '<article class="card' + (ag ? ' agot' : '') + (px ? ' prox' : '') + '"' + (ag ? ' aria-disabled="true"' : '') + '>' +
    '<' + (href ? 'a' : 'div') + ' class="pic"' + href + (ag ? ' tabindex="-1"' : '') + '>' + imgTag((p.im || [])[0], p.n) +
    '<div class="badges">' + (p.nu && !ag ? '<span class="badge">NUEVO</span>' : '') + (enOferta(p) && !ag ? '<span class="badge of">-' + pctOf(p) + '%</span>' : '') + (p.de && !ag ? '<span class="badge dest">⭐ Destacado</span>' : '') + (px ? '<span class="badge px">PRÓXIMAMENTE</span>' : '') + '</div></' + (href ? 'a' : 'div') + '>' +
    '<div class="info"><span class="cat">' + esc(p.c) + '</span><h3>' + esc(p.n) + '</h3>' +
    '<div class="precio"><b>' + mon(p.p) + '</b>' + (enOferta(p) ? '<s>' + mon(p.pa) + '</s>' : '') + '</div>' +
    (p.a ? '<p class="nota">' + esc(p.a) + '</p>' : '') +
    (px ? '<span class="stock poco">' + esc(p.px.t || 'Próximo ingreso') + (p.px.f ? ' · ' + esc(p.px.f) : '') + '</span>' : (CF.mostrar_stock === 'oculto' && !ag ? '<span class="stock">Disponible</span>' : '<span class="stock ' + sc + '">' + st + '</span>')) +
    btn + '</div></article>';
}
function cardCombo(c) {
  const ag = c.s <= 0, q = (cartGet().find(x => x.k === 'c' + c.i) || {}).c || 0, [st, sc] = stockTxt(c.s);
  const href = ag ? '' : ' href="#/combo/' + c.i + '"';
  const btn = ag ? '<button class="btn-add" disabled>Sin stock</button>' : q > 0
    ? '<div class="step"><button data-dec="c' + c.i + '" aria-label="Quitar uno">' + ic('minus', 18) + '</button><b>' + q + '</b><button data-inc="c' + c.i + '" aria-label="Agregar uno"' + (q >= c.s ? ' disabled' : '') + '>' + ic('plus', 18) + '</button></div>'
    : '<button class="btn-add" data-add="c' + c.i + '">' + ic('bag', 18) + ' Agregar combo</button>';
  return '<article class="card' + (ag ? ' agot' : '') + '"' + (ag ? ' aria-disabled="true"' : '') + '><' + (href ? 'a' : 'div') + ' class="pic"' + href + (ag ? ' tabindex="-1"' : '') + '>' + imgTag((c.im || [])[0], c.n) +
    '<div class="badges"><span class="badge px">🎁 COMBO</span></div></' + (href ? 'a' : 'div') + '>' +
    '<div class="info"><h3>' + esc(c.n) + '</h3><span class="cat">' + c.it.map(i => i.c + '× ' + esc(i.n)).join(' + ') + '</span>' +
    '<div class="precio"><b>' + mon(c.p) + '</b></div><span class="stock ' + sc + '">' + st + '</span>' + btn + '</div></article>';
}

/* ───────── vistas ───────── */
const main = () => $('#main');
function pintar(html, titulo) { main().innerHTML = '<div class="wrap">' + html + '</div>'; if (titulo) document.title = titulo + ' · ' + (CF.nombre || 'Tienda'); window.scrollTo(0, 0); }
function ordenar(l) { return l.slice().sort((a, b) => (agotado(a) - agotado(b)) || ((b.de || 0) - (a.de || 0)) || a.n.localeCompare(b.n, 'es')); }
function vistaInicio() {
  const P = [...S.P.values()];
  const nuevos = P.filter(p => p.nu && !agotado(p)).sort((a, b) => (b.fa || '').localeCompare(a.fa || '')).slice(0, 16);
  const dest = P.filter(p => p.de && !agotado(p)).slice(0, 12);
  const combos = [...S.C.values()].filter(c => c.s > 0);
  const prox = P.filter(esProx);
  const ofertas = P.filter(p => enOferta(p) && !agotado(p)).slice(0, 12);
  const cats = S.cat.cats || [];
  const rail = (t, l, fn, ver) => l.length ? '<section class="sec"><div class="sec-h"><h2>' + t + '</h2>' + (ver ? '<a href="' + ver + '">Ver todo →</a>' : '') + '</div><div class="rail">' + l.map(fn).join('') + '</div></section>' : '';
  pintar('<div class="hero"><h1>' + esc(CF.nombre || 'Tienda') + '</h1><p>' + esc(CF.bienvenida || CF.lema || '') + '</p></div>' +
    (CF.banner ? '<div class="banner">' + esc(CF.banner) + '</div>' : '') +
    rail('✨ Nuevos ingresos', nuevos, cardProd, '#/nuevos') +
    '<section class="sec"><div class="sec-h"><h2>Categorías</h2></div><div class="chips">' + cats.map(c => '<a class="chip" href="#/cat/' + encodeURIComponent(c) + '">' + esc(c) + '</a>').join('') + '</div></section>' +
    rail('🏷 Ofertas', ofertas, cardProd, '#/ofertas') + rail('⭐ Destacados', dest, cardProd) + rail('🎁 Combos', combos, cardCombo, '#/combos') + rail('⏳ Próximamente', prox, cardProd, '#/proximos') +
    '<section class="sec"><div class="sec-h"><h2>Todos los productos</h2><a href="#/catalogo">Ver catálogo →</a></div><div class="grid">' + ordenar(P).slice(0, 12).map(cardProd).join('') + '</div></section>', CF.nombre);
}
function filtrarCat(opts) {
  let L = [...S.P.values()];
  if (opts.cat) L = L.filter(p => p.c === opts.cat);
  if (opts.q) { const t = norm(opts.q).split(/\s+/).filter(Boolean); L = L.filter(p => { const h = norm(p.n + ' ' + p.c + ' ' + (p.d || '') + ' ' + (p.x || '') + ' ' + (p.a || '')); return t.every(w => h.includes(w)); }); }
  if (opts.stock) L = L.filter(p => !agotado(p));
  if (opts.sub === 'nuevos') L = L.filter(p => p.nu);
  if (opts.sub === 'ofertas') L = L.filter(enOferta);
  if (opts.sub === 'proximos') L = L.filter(esProx);
  const o = opts.orden || 'rel';
  if (o === 'min') L.sort((a, b) => a.p - b.p); else if (o === 'max') L.sort((a, b) => b.p - a.p); else if (o === 'az') L.sort((a, b) => a.n.localeCompare(b.n, 'es')); else L = ordenar(L);
  return L;
}
function vistaCatalogo(opts) {
  opts = opts || {}; const st = LS.get('filtros', { stock: false, orden: 'rel' });
  opts.stock = st.stock; opts.orden = st.orden;
  const L = filtrarCat(opts), n = S.pag * 24, cats = S.cat.cats || [];
  const tit = opts.sub === 'nuevos' ? '✨ Nuevos ingresos' : opts.sub === 'ofertas' ? '🏷 Ofertas' : opts.sub === 'proximos' ? '⏳ Próximamente' : opts.q ? 'Resultados para "' + esc(opts.q) + '"' : (opts.cat || 'Todos los productos');
  pintar('<div class="sec"><div class="sec-h"><h2>' + tit + '</h2><span style="color:var(--apagado)">' + L.length + ' productos</span></div>' +
    '<div class="chips"><a class="chip ' + (!opts.cat && !opts.sub ? 'on' : '') + '" href="#/catalogo">Todo</a>' + cats.map(c => '<a class="chip ' + (opts.cat === c ? 'on' : '') + '" href="#/cat/' + encodeURIComponent(c) + '">' + esc(c) + '</a>').join('') + '</div>' +
    '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:6px 0 14px"><label style="display:flex;gap:6px;align-items:center;font-size:.9rem"><input type="checkbox" id="fStock" ' + (st.stock ? 'checked' : '') + '> Solo con stock</label>' +
    '<select id="fOrden" class="campo" style="margin:0;padding:8px 12px;border-radius:12px;border:1.5px solid var(--linea);background:var(--card)"><option value="rel" ' + (st.orden === 'rel' ? 'selected' : '') + '>Más relevantes</option><option value="min" ' + (st.orden === 'min' ? 'selected' : '') + '>Menor precio</option><option value="max" ' + (st.orden === 'max' ? 'selected' : '') + '>Mayor precio</option><option value="az" ' + (st.orden === 'az' ? 'selected' : '') + '>A → Z</option></select></div>' +
    (L.length ? '<div class="grid">' + L.slice(0, n).map(cardProd).join('') + '</div>' + (L.length > n ? '<p style="text-align:center;margin-top:18px"><button class="btn sec2" id="verMas">Ver más productos</button></p>' : '') : '<div class="vacio"><div class="big">🔍</div><p>No encontramos productos con eso.</p><p><a class="btn chico" href="#/catalogo">Ver todo el catálogo</a></p></div>') + '</div>', 'Catálogo');
  $('#fStock').onchange = e => { LS.set('filtros', { stock: e.target.checked, orden: $('#fOrden').value }); ruta(); };
  $('#fOrden').onchange = e => { LS.set('filtros', { stock: $('#fStock').checked, orden: e.target.value }); ruta(); };
  const vm = $('#verMas'); if (vm) vm.onclick = () => { S.pag++; ruta(true); };
}
function vistaCombos() {
  const L = [...S.C.values()].sort((a, b) => (a.s <= 0) - (b.s <= 0));
  pintar('<div class="sec"><div class="sec-h"><h2>🎁 Combos</h2></div>' + (L.length ? '<div class="grid">' + L.map(cardCombo).join('') + '</div>' : '<div class="vacio"><div class="big">🎁</div><p>Por ahora no hay combos.</p></div>') + '</div>', 'Combos');
}
let _sel = { v: '', c: 1, f: 0 };
function vistaProducto(id) {
  const p = S.P.get(id);
  if (!p) { pintar('<div class="vacio"><div class="big">🤔</div><p>No encontramos ese producto.</p><a class="btn chico" href="#/catalogo">Ver catálogo</a></div>'); return; }
  if (_sel.id !== id) _sel = { id, v: '', c: 1, f: 0 };
  const ag = agotado(p), vs = p.vs || [];
  let max = p.s; if (_sel.v) { const x = vs.find(z => z[0] === _sel.v); max = x ? Math.min(x[1], p.s) : 0; }
  let fotos = (p.im || []).slice(); const vSel = vs.find(z => z[0] === _sel.v); if (vSel && vSel[2]) { fotos = [vSel[2]].concat(fotos.filter(f => f !== vSel[2])); }
  const [st, sc] = stockTxt(max || p.s);
  const [stt] = stockTxt(p.s);
  pintar('<div class="crumbs"><a href="#/">Inicio</a> › <a href="#/cat/' + encodeURIComponent(p.c) + '">' + esc(p.c) + '</a></div><div class="det"><div><div class="gal-main">' + imgTag(fotos[_sel.f] || fotos[0], p.n, false) + '<div class="badges">' + (p.nu ? '<span class="badge">NUEVO</span>' : '') + (enOferta(p) ? '<span class="badge of">-' + pctOf(p) + '%</span>' : '') + '</div></div>' +
    (fotos.length > 1 ? '<div class="thumbs">' + fotos.map((f, i) => '<button data-f="' + i + '" class="' + (i === _sel.f ? 'on' : '') + '" aria-label="Foto ' + (i + 1) + '">' + imgTag(f, '', true) + '</button>').join('') + '</div>' : '') + '</div>' +
    '<div><span class="cat" style="color:var(--apagado);text-transform:uppercase;font-size:.8rem;letter-spacing:.05em">' + esc(p.c) + '</span><h1>' + esc(p.n) + '</h1>' +
    '<div class="precio" style="margin:8px 0"><b>' + mon(p.p) + '</b>' + (enOferta(p) ? '<s>' + mon(p.pa) + '</s><span class="off">-' + pctOf(p) + '%</span>' : '') + '</div>' +
    (CF.dto_transferencia > 0 ? '<p style="color:var(--ok);font-weight:500">💸 ' + CF.dto_transferencia + '% de descuento pagando por transferencia: ' + mon(p.p * (1 - CF.dto_transferencia / 100)) + '</p>' : '') +
    '<p class="stock ' + sc + '" style="margin:6px 0">' + (CF.mostrar_stock === 'oculto' ? (ag ? 'Sin stock' : 'Disponible') : (vs.length && !_sel.v ? stt : st)) + '</p>' +
    (p.a ? '<p class="nota nota-det">' + esc(p.a) + '</p>' : '') +
    (vs.length ? '<div class="box"><h4>Elegí una opción</h4><div class="vars">' + vs.map(v => '<button class="var ' + (v[0] === _sel.v ? 'on' : '') + '" data-v="' + esc(v[0]) + '" ' + (v[1] <= 0 ? 'disabled' : '') + '>' + esc(v[0]) + (v[1] <= 0 ? ' (sin stock)' : '') + '</button>').join('') + '</div></div>' : '') +
    (p.d ? '<div class="box"><h4>Descripción</h4><p class="desc">' + esc(p.d) + '</p></div>' : '') + (p.x ? '<div class="box"><h4>Más información</h4><p class="desc">' + esc(p.x) + '</p></div>' : '') +
    '<div class="box"><div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div class="qty"><button id="qm" aria-label="Menos">−</button><b id="qn">' + _sel.c + '</b><button id="qp" aria-label="Más">+</button></div>' +
    '<button class="btn-add" id="dAdd" style="flex:1;margin:0" ' + (ag || (vs.length && !_sel.v) ? 'disabled' : '') + '>' + (ag ? 'Sin stock' : (vs.length && !_sel.v ? 'Elegí una opción' : ic('bag', 20) + ' Agregar al carrito')) + '</button></div></div>' +
    '<p style="margin-top:12px"><a class="btn sec2 chico" target="_blank" rel="noopener" href="' + wa(CF.tel, 'Hola! Quería consultar por: ' + p.n + ' ' + location.href.split('#')[0] + '#/p/' + p.i) + '">' + ic('wa', 18) + ' Consultar por WhatsApp</a> <button class="btn sec2 chico" id="comp">Compartir</button></p></div></div>', p.n);
  $$('.thumbs [data-f]').forEach(b => b.onclick = () => { _sel.f = +b.dataset.f; vistaProducto(id); });
  $$('.var').forEach(b => b.onclick = () => { _sel.v = b.dataset.v; _sel.c = 1; _sel.f = 0; vistaProducto(id); });
  $('#qm').onclick = () => { _sel.c = Math.max(1, _sel.c - 1); $('#qn').textContent = _sel.c; };
  $('#qp').onclick = () => { if (_sel.c + 1 > max && max > 0) { toast('Solo quedan ' + max + ' unidades.', 1); return; } _sel.c++; $('#qn').textContent = _sel.c; };
  $('#dAdd').onclick = () => { agregar('p' + p.i, _sel.v, _sel.c); _sel.c = 1; $('#qn').textContent = 1; };
  $('#comp').onclick = () => { const u = location.href; if (navigator.share) navigator.share({ title: p.n, url: u }).catch(() => {}); else copiar(u); };
}
function vistaCombo(id) {
  const c = S.C.get(id);
  if (!c) { pintar('<div class="vacio"><div class="big">🤔</div><p>No encontramos ese combo.</p><a class="btn chico" href="#/combos">Ver combos</a></div>'); return; }
  const ag = c.s <= 0, [st, sc] = stockTxt(c.s);
  pintar('<div class="crumbs"><a href="#/">Inicio</a> › <a href="#/combos">Combos</a></div><div class="det"><div><div class="gal-main">' + imgTag((c.im || [])[0], c.n, false) + '</div></div><div><span class="badge px" style="display:inline-block">🎁 COMBO</span><h1>' + esc(c.n) + '</h1>' +
    '<div class="precio" style="margin:8px 0"><b>' + mon(c.p) + '</b></div><p class="stock ' + sc + '">' + st + '</p>' +
    (c.d ? '<div class="box"><p class="desc">' + esc(c.d) + '</p></div>' : '') + '<div class="box"><h4>Incluye</h4>' + c.it.map(i => '<div class="lin"><span>' + i.c + ' × ' + esc(i.n) + '</span></div>').join('') + '</div>' +
    '<div class="box"><button class="btn-add" id="cAdd" ' + (ag ? 'disabled' : '') + '>' + (ag ? 'Sin stock' : ic('bag', 20) + ' Agregar combo al carrito') + '</button></div></div></div>', c.n);
  $('#cAdd').onclick = () => agregar('c' + c.i, '', 1);
}
function vistaCarrito() {
  const { lineas, avisos } = resolver();
  if (!lineas.length) { pintar((avisos.length ? '<div class="nota-aviso">' + avisos.map(esc).join('<br>') + '</div>' : '') + '<div class="vacio"><div class="big">🛍</div><h2 style="font-family:var(--f-titulo)">Tu carrito está vacío</h2><p>Mirá los nuevos ingresos y sumá lo que te guste.</p><p><a class="btn" href="#/">Ir a la tienda</a></p></div>', 'Carrito'); pintarCarrito(); return; }
  const t = totales(lineas, '', '');
  const falta = CF.envio_activo && CF.envio_gratis_desde > 0 && t.sub < CF.envio_gratis_desde ? CF.envio_gratis_desde - t.sub : 0;
  pintar('<div class="sec"><div class="sec-h"><h2>🛍 Tu carrito</h2></div>' + (avisos.length ? '<div class="nota-aviso">' + avisos.map(esc).join('<br>') + '</div>' : '') +
    '<div class="panel" style="margin-top:0">' + lineas.map(l => '<div class="item">' + (l.img ? '<img data-fb="1" src="' + esc(l.img) + '" alt="">' : '<div class="ph">🛍</div>') + '<div><div class="nm">' + esc(l.name) + '</div><div style="color:var(--apagado);font-size:.88rem">' + mon(l.pr) + ' c/u</div>' +
      '<div class="qty" style="margin-top:6px"><button data-ci="' + esc(l.key) + '" data-d="-1" aria-label="Quitar uno">−</button><b>' + l.c + '</b><button data-ci="' + esc(l.key) + '" data-d="1" aria-label="Agregar uno">+</button></div></div><div style="text-align:right"><b>' + mon(l.pr * l.c) + '</b><br><button class="copiar" data-rm="' + esc(l.key) + '" style="margin-top:8px;border-color:var(--apagado);color:var(--apagado)">Quitar</button></div></div>').join('') +
    '<div class="lin tot"><span>Subtotal</span><span>' + mon(t.sub) + '</span></div>' + (falta > 0 ? '<p class="nota-aviso">Te faltan ' + mon(falta) + ' para el envío gratis 🚚</p>' : '') +
    (CF.dto_transferencia > 0 ? '<p style="color:var(--ok);font-size:.9rem">💸 Pagando por transferencia tenés ' + CF.dto_transferencia + '% de descuento (se aplica al confirmar).</p>' : '') + '</div>' +
    '<p style="margin-top:16px"><a class="btn full" href="#/pedir">Continuar con el pedido →</a></p><p style="margin-top:10px;text-align:center"><a href="#/catalogo" style="color:var(--c2);font-weight:500">Seguir mirando productos</a></p></div>', 'Carrito');
  pintarCarrito();
  $$('[data-ci]').forEach(b => b.onclick = () => cambiarCant(b.dataset.ci, +b.dataset.d));
  $$('[data-rm]').forEach(b => b.onclick = () => { cartSet(cartGet().filter(x => keyOf(x.k, x.v) !== b.dataset.rm)); vistaCarrito(); });
}

/* ───────── pedido ───────── */
function usuario() { return LS.get('user', null); }
function borrador() { return Object.assign({ nombre: '', apellido: '', tel: '', email: '', tipo: '', direccion: '', ciudad: '', cp: '', horario: '', hasta: '', notas: '', pago: '', nota: '', acepto: true }, (usuario() || {}), LS.get('borrador', {})); }
function vistaPedir() {
  const { lineas, avisos } = resolver();
  if (!lineas.length) { location.hash = '#/carrito'; return; }
  const b = borrador();
  const tipos = [['envio', '🚚', 'Envío a domicilio', CF.envio_activo, CF.envio_zonas || 'Te lo llevamos a tu casa'], ['retiro', '🏬', 'Retiro en sucursal', CF.retiro_activo, (CF.retiro_direccion || CF.direccion || '') + (CF.retiro_horarios ? ' · ' + CF.retiro_horarios : '')], ['reserva', '📌', 'Reservar para más tarde', CF.reserva_activa, 'Te lo guardamos hasta la fecha que elijas (hasta ' + (CF.reserva_dias_max || 7) + ' días)']];
  if (!b.tipo || !tipos.find(t => t[0] === b.tipo && t[3])) { const f = tipos.find(t => t[3]); b.tipo = f ? f[0] : ''; }
  if (b.tipo === 'envio') b.pago = 'transferencia';
  if (!b.pago) b.pago = 'transferencia';
  const T = totales(lineas, b.tipo, b.pago);
  const hoy = new Date(), min = hoy.toISOString().slice(0, 10), max = new Date(hoy.getTime() + (CF.reserva_dias_max || 7) * 86400000).toISOString().slice(0, 10);
  const campo = (id, lab, val, extra) => '<div class="campo" id="c_' + id + '"><label for="f_' + id + '">' + lab + '</label><input id="f_' + id + '" value="' + esc(val) + '" ' + (extra || '') + '><span class="msg"></span></div>';
  pintar('<div class="sec"><div class="sec-h"><h2>Terminar mi pedido</h2><a href="#/carrito">← Carrito</a></div>' + (avisos.length ? '<div class="nota-aviso">' + avisos.map(esc).join('<br>') + '</div>' : '') +
    '<div class="panel"><h2>1 · Tus datos</h2><div class="fila2">' + campo('nombre', 'Nombre', b.nombre, 'autocomplete="given-name" maxlength="60"') + campo('apellido', 'Apellido', b.apellido, 'autocomplete="family-name" maxlength="60"') + '</div>' +
    campo('tel', 'Celular (con código de área, sin 0 ni 15)', b.tel, 'inputmode="numeric" autocomplete="tel" placeholder="Ej: 2615551234" maxlength="20"') + campo('email', 'Correo (opcional, te mandamos la confirmación)', b.email, 'type="email" autocomplete="email" maxlength="120"') + '</div>' +
    '<div class="panel"><h2>2 · ¿Cómo lo recibís?</h2>' + tipos.map(t => '<button type="button" class="opc ' + (b.tipo === t[0] ? 'on' : '') + (t[3] ? '' : ' off') + '" data-tipo="' + t[0] + '" ' + (t[3] ? '' : 'disabled') + '><span class="ic2">' + t[1] + '</span><span><b>' + t[2] + '</b>' + (t[0] === 'envio' && t[3] ? ' · ' + (T.envio ? mon(T.envio) : (CF.envio_costo > 0 ? 'GRATIS' : 'sin costo')) : '') + '<small>' + esc(t[4]) + '</small></span></button>').join('') +
    (b.tipo === 'envio' ? campo('direccion', 'Dirección (calle, número, piso/depto)', b.direccion, 'autocomplete="street-address" maxlength="160"') + '<div class="fila2">' + campo('ciudad', 'Ciudad / localidad', b.ciudad, 'maxlength="80"') + campo('cp', 'Código postal', b.cp, 'inputmode="numeric" maxlength="10"') + '</div>' : '') +
    (b.tipo === 'retiro' ? campo('horario', 'Día / horario en que pasás (opcional)', b.horario, 'maxlength="80" placeholder="Ej: mañana por la tarde"') : '') +
    (b.tipo === 'reserva' ? campo('hasta', 'Reservar hasta el día', b.hasta || max, 'type="date" min="' + min + '" max="' + max + '"') : '') +
    '<div class="campo"><label for="f_notas">Aclaraciones para la entrega (opcional)</label><textarea id="f_notas" rows="2" maxlength="300" placeholder="Escribí lo que necesitemos saber">' + esc(b.notas) + '</textarea></div></div>' +
    '<div class="panel"><h2>3 · Forma de pago</h2>' +
    '<button type="button" class="opc ' + (b.pago === 'transferencia' ? 'on' : '') + '" data-pago="transferencia"><span class="ic2">🏦</span><span><b>Transferencia bancaria</b>' + (CF.dto_transferencia > 0 ? ' · <span style="color:var(--ok)">' + CF.dto_transferencia + '% OFF</span>' : '') + '<small>Al confirmar te mostramos los datos y subís el comprobante acá mismo.</small></span></button>' +
    (b.tipo !== 'envio' ? '<button type="button" class="opc ' + (b.pago === 'a_acordar' ? 'on' : '') + '" data-pago="a_acordar"><span class="ic2">💵</span><span><b>Pago al retirar / a coordinar</b><small>Pagás en el local o lo coordinamos por WhatsApp.</small></span></button>' : '') + '</div>' +
    '<div class="panel"><h2>Resumen</h2>' + lineas.map(l => '<div class="lin"><span>' + l.c + ' × ' + esc(l.name) + '</span><span>' + mon(l.pr * l.c) + '</span></div>').join('') +
    '<div class="lin"><span>Subtotal</span><span>' + mon(T.sub) + '</span></div>' + (T.desc ? '<div class="lin dto"><span>Descuento transferencia (' + T.dto + '%)</span><span>−' + mon(T.desc) + '</span></div>' : '') +
    (b.tipo === 'envio' ? '<div class="lin"><span>Envío</span><span>' + (T.envio ? mon(T.envio) : 'Gratis') + '</span></div>' : '') + '<div class="lin tot"><span>Total</span><span>' + mon(T.total) + '</span></div>' +
    '<label style="display:flex;gap:8px;align-items:flex-start;margin:10px 0;font-size:.88rem"><input type="checkbox" id="f_acepto" ' + (b.acepto ? 'checked' : '') + ' style="margin-top:4px"> Acepto que me contacten por WhatsApp o correo por este pedido y por novedades de la tienda.</label>' +
    (CF.politicas ? '<details style="font-size:.85rem;color:var(--apagado);margin-bottom:10px"><summary>Políticas de la tienda</summary><p style="white-space:pre-line;margin-top:6px">' + esc(CF.politicas) + '</p></details>' : '') +
    '<div class="msg" id="errGen" style="color:var(--err);margin:6px 0"></div><button class="btn full" id="btnEnviar" ' + (CF.abierta === false || !b.tipo ? 'disabled' : '') + '>Confirmar pedido · ' + mon(T.total) + '</button><p style="text-align:center;font-size:.82rem;color:var(--apagado);margin-top:8px">Todavía no se cobra nada: después te mostramos cómo pagar.</p></div></div>', 'Pedido');
  const leer = () => { const g = i => { const e = $('#f_' + i); return e ? e.value.trim() : (b[i] || ''); }; return { nombre: g('nombre'), apellido: g('apellido'), tel: g('tel').replace(/\D/g, ''), email: g('email'), direccion: g('direccion'), ciudad: g('ciudad'), cp: g('cp'), horario: g('horario'), hasta: g('hasta'), notas: g('notas'), acepto: $('#f_acepto').checked }; };
  const guardar = extra => { const v = Object.assign(leer(), { tipo: b.tipo, pago: b.pago }, extra || {}); LS.set('borrador', v); return v; };
  $$('input,textarea', main()).forEach(e => e.addEventListener('change', () => guardar()));
  $$('[data-tipo]').forEach(x => x.onclick = () => { guardar({ tipo: x.dataset.tipo, pago: x.dataset.tipo === 'envio' ? 'transferencia' : b.pago }); vistaPedir(); });
  $$('[data-pago]').forEach(x => x.onclick = () => { guardar({ pago: x.dataset.pago }); vistaPedir(); });
  $('#btnEnviar').onclick = () => enviarPedido(lineas, guardar(), T);
}
function validar(v, T) {
  const err = {}; $$('.campo.err').forEach(c => { c.classList.remove('err'); c.querySelector('.msg').textContent = ''; });
  if (v.nombre.length < 2) err.nombre = 'Escribí tu nombre';
  if (v.apellido.length < 2) err.apellido = 'Escribí tu apellido';
  if (v.tel.length < 8 || v.tel.length > 15) err.tel = 'Revisá el celular (código de área + número)';
  if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) err.email = 'El correo no parece válido (o dejalo vacío)';
  if (v.tipo === 'envio') { if (v.direccion.length < 5) err.direccion = 'Escribí la dirección'; if (v.ciudad.length < 2) err.ciudad = 'Escribí la ciudad'; }
  if (v.tipo === 'reserva' && !v.hasta) err.hasta = 'Elegí hasta qué día';
  for (const k in err) { const c = $('#c_' + k); if (c) { c.classList.add('err'); c.querySelector('.msg').textContent = err[k]; } }
  const primero = Object.keys(err)[0]; if (primero) { const e = $('#f_' + primero); if (e) { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); e.focus(); } }
  return !primero;
}
let _enviando = false;
async function enviarPedido(lineas, v, T) {
  if (_enviando) return;
  if (!validar(v, T)) return;
  const btn = $('#btnEnviar'); _enviando = true; btn.disabled = true; btn.textContent = 'Enviando tu pedido…'; $('#errGen').textContent = '';
  const pedido = { cliente: { nombre: v.nombre, apellido: v.apellido, tel: v.tel, email: v.email }, items: lineas.map(l => ({ k: l.k, n: l.name, v: l.v, c: l.c, pr: l.pr })),
    subtotal: T.sub, dto: T.dto, desc: T.desc, envio: T.envio, total: T.total, entrega: { tipo: v.tipo, direccion: v.direccion, ciudad: v.ciudad, cp: v.cp, hasta: v.hasta, horario: v.horario, notas: v.notas }, pago: v.pago, nota: '', acepto: !!v.acepto };
  try {
    const r = await hub('t_pedido', { pedido }, 40000);
    if (!r || !r.ok) throw new Error((r && r.error) || 'No se pudo enviar el pedido.');
    const lista = LS.get('pedidos', []);
    lista.unshift({ c: r.codigo, k4: v.tel.slice(-4), ts: Date.now(), total: T.total, tipo: v.tipo, pago: v.pago, e: v.tipo === 'reserva' ? 'reservado' : 'nuevo', items: lineas.map(l => l.c + '× ' + l.name), tel: v.tel, nombre: v.nombre, email: v.email, dto: T.dto, envio: T.envio, hasta: v.hasta });
    LS.set('pedidos', lista.slice(0, 40));
    if (v.acepto || true) LS.set('user', { nombre: v.nombre, apellido: v.apellido, tel: v.tel, email: v.email });
    if (r.cfg) { Object.assign(CF, r.cfg); }
    LS.set('cart', []); LS.set('borrador', Object.assign({}, v, { notas: '', hasta: '' })); pintarCarrito();
    _enviando = false; location.hash = '#/listo/' + r.codigo;
  } catch (e) {
    _enviando = false; btn.disabled = false; btn.textContent = 'Reintentar enviar pedido'; $('#errGen').textContent = e.message + ' Tu carrito sigue guardado.';
  }
}
function resumenWA(p) {
  const l = ['Hola! Hice un pedido en la tienda 🛍', 'Código: ' + p.c, 'A nombre de: ' + (p.nombre || ''), ''];
  (p.items || []).forEach(i => l.push('• ' + i));
  l.push('', 'Total: ' + mon(p.total), 'Entrega: ' + ({ envio: 'envío a domicilio', retiro: 'retiro en sucursal', reserva: 'reserva' + (p.hasta ? ' hasta el ' + p.hasta : '') }[p.tipo] || ''), 'Pago: ' + (p.pago === 'transferencia' ? 'transferencia (te mando el comprobante)' : 'a coordinar'));
  return l.join('\n');
}
function vistaListo(codigo) {
  const p = LS.get('pedidos', []).find(x => x.c === codigo);
  if (!p) { pintar('<div class="vacio"><div class="big">🤔</div><p>No encontramos ese pedido en este dispositivo.</p><a class="btn chico" href="#/pedidos">Mis pedidos</a></div>'); return; }
  const tr = p.pago === 'transferencia', datos = [['Titular', CF.titular], ['Banco', CF.banco], ['Alias', CF.alias], ['CBU/CVU', CF.cbu]].filter(x => x[1]);
  pintar('<div class="sec"><div class="ok-box"><div style="font-size:2rem">🎉</div><h2 style="font-family:var(--f-titulo);font-size:1.7rem">¡Recibimos tu pedido!</h2><p>Guardá tu código: <b style="font-size:1.3rem;letter-spacing:2px">' + esc(p.c) + '</b></p>' + (p.email ? '<p style="font-size:.9rem">Te mandamos la confirmación a ' + esc(p.email) + '.</p>' : '') + '</div>' +
    '<div class="panel"><h2>Resumen</h2>' + (p.items || []).map(i => '<div class="lin"><span>' + esc(i) + '</span></div>').join('') + '<div class="lin tot"><span>Total</span><span>' + mon(p.total) + '</span></div></div>' +
    (tr ? '<div class="panel" id="boxPago"><h2>💳 Pagá por transferencia</h2><p>Transferí <b>' + mon(p.total) + '</b> a:</p><div class="datos">' + datos.map(d => '<span>' + d[0] + '</span><b>' + esc(d[1]) + '</b>' + (d[0] === 'Alias' || d[0] === 'CBU/CVU' ? '<button class="copiar" data-cp="' + esc(d[1]) + '">Copiar</button>' : '<i></i>')).join('') + '</div>' +
      '<p style="margin-top:12px"><b>Después subí el comprobante</b> (captura o foto) para que podamos preparar tu pedido:</p><input type="file" id="fComp" accept="image/*,application/pdf" style="display:none"><button class="btn full" id="btnComp">📎 Subir comprobante</button><div id="msgComp" style="margin-top:8px"></div></div>'
      : '<div class="panel"><h2>💵 Pago a coordinar</h2><p>' + (p.tipo === 'reserva' ? 'Te guardamos el pedido' + (p.hasta ? ' hasta el <b>' + esc(p.hasta) + '</b>' : '') + '. Pasá a retirarlo y pagás en el local.' : 'Pagás al retirar. Te vamos a escribir para coordinar.') + '</p></div>') +
    '<div class="panel"><h2>📲 Avisanos por WhatsApp</h2><p style="margin-bottom:10px">Tocá el botón y se abre WhatsApp con tu pedido listo para enviar. Así lo vemos al instante.</p><a class="btn wa full" target="_blank" rel="noopener" href="' + esc(wa(CF.tel, resumenWA(p))) + '">' + ic('wa', 22) + ' Enviar mi pedido por WhatsApp</a></div>' +
    '<p style="text-align:center;margin-top:16px"><a class="btn sec2" href="#/pedidos">Ver el estado de mis pedidos</a></p></div>', 'Pedido ' + p.c);
  $$('[data-cp]').forEach(b => b.onclick = () => copiar(b.dataset.cp));
  const fc = $('#fComp'); if (fc) { $('#btnComp').onclick = () => fc.click(); fc.onchange = () => subirComprobante(p, fc.files[0], $('#msgComp'), $('#btnComp')); }
}
function leerComo(file) {
  return new Promise((res, rej) => {
    if (file.type === 'application/pdf') {
      if (file.size > 2.8 * 1024 * 1024) return rej(new Error('El PDF pesa mucho (máximo 2,8 MB). Mandá una captura.'));
      const r = new FileReader(); r.onload = () => res({ mime: 'application/pdf', data: String(r.result).split(',')[1] }); r.onerror = () => rej(new Error('No se pudo leer el archivo')); r.readAsDataURL(file); return;
    }
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      try {
        let max = 1500, q = .82, out;
        for (let i = 0; i < 5; i++) {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', q); if (out.length < 2.6e6) break; max -= 250; q -= .07;
        }
        URL.revokeObjectURL(url); res({ mime: 'image/jpeg', data: out.split(',')[1] });
      } catch (e) { rej(new Error('No se pudo preparar la imagen')); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('No se pudo leer esa imagen. Probá con una captura de pantalla.')); };
    img.src = url;
  });
}
async function subirComprobante(p, file, msgEl, btn) {
  if (!file) return;
  btn.disabled = true; msgEl.innerHTML = 'Subiendo comprobante…';
  try {
    const a = await leerComo(file);
    const r = await hub('t_comp', { codigo: p.c, k4: p.k4, data: a.data, mime: a.mime }, 60000);
    if (!r || !r.ok) throw new Error((r && r.error) || 'No se pudo subir.');
    const L = LS.get('pedidos', []), x = L.find(z => z.c === p.c); if (x) { x.e = r.estado || 'pago_informado'; x.comp = (x.comp || 0) + 1; LS.set('pedidos', L); }
    msgEl.innerHTML = '<div class="ok-box">✔ ¡Comprobante recibido! Lo verificamos y empezamos a preparar tu pedido.</div>'; btn.textContent = '📎 Subir otro comprobante'; btn.disabled = false;
  } catch (e) { msgEl.innerHTML = '<div class="nota-aviso">' + esc(e.message) + ' Podés intentar de nuevo o mandarlo por WhatsApp.</div>'; btn.disabled = false; }
}

/* ───────── mis pedidos ───────── */
const EST = { nuevo: ['Recibido', ''], pago_informado: ['Comprobante recibido', ''], pagado: ['Pago confirmado', 'bien'], preparando: ['Preparando tu pedido', 'bien'], enviado: ['Enviado', 'bien'], listo_retiro: ['Listo para retirar', 'bien'], reservado: ['Reservado', ''], entregado: ['Entregado', 'bien'], cancelado: ['Cancelado', 'mal'], desconocido: ['Sin novedades', ''] };
function pasosDe(p) {
  const fin = p.tipo === 'envio' ? ['enviado', 'Enviado'] : ['listo_retiro', 'Listo para retirar'];
  return [['nuevo', 'Recibido'], ['pagado', 'Pago confirmado'], ['preparando', 'Preparando'], fin, ['entregado', 'Entregado']];
}
function indice(p) { const o = ['nuevo', 'pago_informado', 'pagado', 'preparando', p.tipo === 'envio' ? 'enviado' : 'listo_retiro', 'entregado']; const i = o.indexOf(p.e === 'reservado' ? 'nuevo' : p.e); return i < 0 ? 0 : (i >= 2 ? i - 1 : 0); }
async function refrescarPedidos() {
  const L = LS.get('pedidos', []).filter(p => !['entregado', 'cancelado'].includes(p.e) || Date.now() - p.ts < 3 * 86400000).slice(0, 20);
  if (!L.length) return false;
  try {
    const r = await hub('t_estado', { items: L.map(p => ({ c: p.c, k: p.k4 })) }, 20000);
    if (!r || !r.ok) return false;
    const todos = LS.get('pedidos', []); let cambio = false;
    for (const x of r.items || []) { const p = todos.find(z => z.c === x.c); if (!p || x.e === 'desconocido') continue; if (p.e !== x.e || p.msg !== x.msg || p.seg !== x.seg || p.comp !== x.comp) { cambio = true; p.e = x.e; p.msg = x.msg; p.seg = x.seg; p.comp = x.comp; p.est_ts = x.ts; } }
    if (cambio) LS.set('pedidos', todos); return cambio;
  } catch (e) { return false; }
}
/* el cliente puede cancelar solo si todavía no pagó (el script de Google también lo verifica) */
function puedeCancelar(p) { return !!(CF.cx && ['nuevo', 'reservado'].includes(p.e) && !p.comp); }
function pedirCancelar(b) {
  const cod = b.dataset.cancelar, caja = b.parentElement;
  caja.innerHTML = '<div class="nota-aviso" style="width:100%">¿Seguro que querés cancelar el pedido <b>' + esc(cod) + '</b>? Todavía no pagaste, así que no se cobra nada.</div>' +
    '<button class="btn chico" data-si="1">Sí, cancelar pedido</button><button class="btn sec2 chico" data-no="1">No, mantenerlo</button><span id="msgCan" style="width:100%;font-size:.85rem"></span>';
  caja.querySelector('[data-no]').onclick = () => vistaPedidos();
  caja.querySelector('[data-si]').onclick = async (ev) => {
    const btn = ev.target, msg = caja.querySelector('#msgCan'), todos = LS.get('pedidos', []), p = todos.find(z => z.c === cod);
    if (!p) return vistaPedidos();
    btn.disabled = true; msg.textContent = 'Cancelando…';
    try {
      const r = await hub('t_cancelar', { codigo: cod, k4: p.k4 }, 30000);
      if (!r || !r.ok) throw new Error(r && r.error && r.error !== 'accion' ? r.error : 'No se pudo cancelar desde acá. Escribinos por WhatsApp (botón Consultar).');
      p.e = 'cancelado'; p.msg = 'Cancelado por el cliente.'; LS.set('pedidos', todos); vistaPedidos(); toast('Pedido cancelado');
    } catch (e) { msg.innerHTML = '<span style="color:#c0392b">' + esc(e.message) + '</span>'; btn.disabled = false; }
  };
}
function vistaPedidos() {
  const L = LS.get('pedidos', []);
  const html = L.length ? L.map(p => { const e = EST[p.e] || EST.nuevo, ps = pasosDe(p), idx = indice(p);
    return '<div class="pedcard"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>Pedido ' + esc(p.c) + '</b><span class="est ' + e[1] + '">' + e[0] + '</span></div><div style="color:var(--apagado);font-size:.85rem">' + new Date(p.ts).toLocaleDateString('es-AR') + ' · ' + mon(p.total) + ' · ' + ({ envio: '🚚 Envío', retiro: '🏬 Retiro', reserva: '📌 Reserva' }[p.tipo] || '') + '</div>' +
      (p.e === 'cancelado' ? '' : '<div class="pasos">' + ps.map((s, i) => '<div class="paso ' + (i < idx || p.e === 'entregado' ? 'hecho' : i === idx ? 'ahora' : '') + '">' + s[1] + '</div>').join('') + '</div>') +
      '<div style="font-size:.88rem">' + (p.items || []).map(esc).join('<br>') + '</div>' + (p.msg ? '<div class="nota-aviso">💬 ' + esc(p.msg) + '</div>' : '') + (p.seg ? '<div class="nota-aviso">📦 Seguimiento: <b>' + esc(p.seg) + '</b></div>' : '') +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + (p.pago === 'transferencia' && ['nuevo', 'pago_informado'].includes(p.e) ? '<a class="btn chico" href="#/listo/' + esc(p.c) + '">' + (p.comp ? '📎 Ver datos / subir otro comprobante' : '📎 Pagar / subir comprobante') + '</a>' : '') + '<a class="btn sec2 chico" target="_blank" rel="noopener" href="' + esc(wa(CF.tel, 'Hola! Consulta por mi pedido ' + p.c)) + '">' + ic('wa', 16) + ' Consultar</a>' +
      (puedeCancelar(p) ? '<button class="btn sec2 chico" data-cancelar="' + esc(p.c) + '">✖ Cancelar pedido</button>' : '') +
      (p.e === 'cancelado' ? '<button class="btn sec2 chico" data-quitar="' + esc(p.c) + '">Quitar de mi lista</button>' : '') + '</div>' +
      (p.e === 'pago_informado' || ['pagado', 'preparando', 'enviado', 'listo_retiro'].includes(p.e) ? '<div style="font-size:.8rem;color:var(--apagado);margin-top:8px">¿Querés cancelarlo? Como ya pagaste, escribinos por WhatsApp (botón Consultar) y lo resolvemos.</div>' : '') +
      '</div>'; }).join('')
    : '<div class="vacio"><div class="big">📦</div><p>Todavía no hiciste pedidos desde este dispositivo.</p><a class="btn" href="#/">Ir a la tienda</a></div>';
  pintar('<div class="sec"><div class="sec-h"><h2>📦 Mis pedidos</h2><button class="btn chico sec2" id="rPed">Actualizar</button></div>' + html + '<p style="font-size:.82rem;color:var(--apagado);margin-top:10px">Los pedidos se guardan en este dispositivo. El estado se actualiza solo.</p></div>', 'Mis pedidos');
  $('#rPed').onclick = async () => { await refrescarPedidos(); vistaPedidos(); toast('Actualizado'); };
  $$('[data-cancelar]').forEach(b => b.onclick = () => pedirCancelar(b));
  $$('[data-quitar]').forEach(b => b.onclick = () => { LS.set('pedidos', LS.get('pedidos', []).filter(z => z.c !== b.dataset.quitar)); vistaPedidos(); toast('Pedido quitado de tu lista'); });
  refrescarPedidos().then(c => { if (c && location.hash === '#/pedidos') vistaPedidos(); });
}

/* ───────── cuenta ───────── */
function vistaCuenta() {
  const u = usuario() || {}, a = ui();
  const campo = (id, lab, val, extra) => '<div class="campo"><label for="u_' + id + '">' + lab + '</label><input id="u_' + id + '" value="' + esc(val || '') + '" ' + (extra || '') + '></div>';
  const op = (k, v, t) => '<button class="chip ' + (a[k] === v ? 'on' : '') + '" data-ui="' + k + '" data-v="' + v + '">' + t + '</button>';
  pintar('<div class="sec"><div class="sec-h"><h2>👤 Mi cuenta</h2></div><div class="panel" style="margin-top:0"><h2>Mis datos</h2><p style="font-size:.9rem;color:var(--apagado);margin-bottom:10px">Sin contraseña: se guardan en tu dispositivo para completar tus pedidos más rápido.</p>' +
    '<div class="fila2">' + campo('nombre', 'Nombre', u.nombre) + campo('apellido', 'Apellido', u.apellido) + '</div>' + campo('tel', 'Celular (con código de área)', u.tel, 'inputmode="numeric"') + campo('email', 'Correo (opcional)', u.email, 'type="email"') +
    '<button class="btn full" id="uGuardar">Guardar mis datos</button><p id="uMsg" style="margin-top:8px"></p></div>' +
    panelInstalar() +
    '<div class="panel"><h2>🎨 Apariencia</h2><p style="font-size:.88rem;color:var(--apagado)">Tema</p><div class="ajustes-fila">' + op('tema', 'auto', '🌗 Automático') + op('tema', 'claro', '☀️ Claro') + op('tema', 'oscuro', '🌙 Oscuro') + '</div>' +
    '<p style="font-size:.88rem;color:var(--apagado);margin-top:12px">Letra</p><div class="ajustes-fila">' + op('fuente', 'elegante', 'Elegante') + op('fuente', 'moderna', 'Moderna') + op('fuente', 'clasica', 'Clásica') + '</div>' +
    '<p style="font-size:.88rem;color:var(--apagado);margin-top:12px">Tamaño</p><div class="ajustes-fila">' + [['0', 'A−'], ['1', 'A'], ['2', 'A+'], ['3', 'A++']].map(x => '<button class="chip ' + (String(a.tam) === x[0] ? 'on' : '') + '" data-ui="tam" data-v="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>' +
    '<p style="font-size:.88rem;color:var(--apagado);margin-top:12px">Colores</p><div class="ajustes-fila">' + Object.keys(PAL).map(k => { const c = PAL[k] || [CF.color1 || '#25364a', CF.color2 || '#4a6b8a', CF.color3 || '#e07a3f']; return '<button class="pal ' + (a.pal === k ? 'on' : '') + '" data-ui="pal" data-v="' + k + '" style="background:linear-gradient(135deg,' + c[0] + ',' + c[2] + ')" aria-label="Paleta ' + k + '"></button>'; }).join('') + '</div></div>' +
    '<div class="panel"><h2>⟳ Aplicación</h2><p style="font-size:.9rem;color:var(--apagado)">Versión ' + VER + '. Los precios, el stock y los productos nuevos se actualizan solos. Si ves algo raro, podés forzar la actualización.</p><button class="btn sec2 full" id="uAct" style="margin-top:8px">Buscar actualización ahora</button></div></div>', 'Mi cuenta');
  $$('[data-ui]').forEach(b => b.onclick = () => { const v = b.dataset.v; guardarUI({ [b.dataset.ui]: b.dataset.ui === 'tam' ? Number(v) : v }); vistaCuenta(); });
  $('#uGuardar').onclick = async () => {
    const g = i => $('#u_' + i).value.trim(), d = { nombre: g('nombre'), apellido: g('apellido'), tel: g('tel').replace(/\D/g, ''), email: g('email') }, m = $('#uMsg');
    if (d.nombre.length < 2 || d.apellido.length < 2 || d.tel.length < 8) { m.innerHTML = '<span style="color:var(--err)">Completá nombre, apellido y celular.</span>'; return; }
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { m.innerHTML = '<span style="color:var(--err)">El correo no parece válido.</span>'; return; }
    LS.set('user', d); m.textContent = 'Guardando…';
    try { await hub('t_reg', d); m.innerHTML = '<span style="color:var(--ok)">✔ Listo, ya estás registrado/a.</span>'; } catch (e) { m.innerHTML = '<span style="color:var(--ok)">✔ Guardado en tu dispositivo.</span>'; }
  };
  $('#uAct').onclick = actualizarApp;
  const bi = $('#uInst'); if (bi) bi.onclick = instalarAhora;
  const bc = $('#uChrome'); if (bc) bc.onclick = () => { try { location.href = urlChrome(); } catch (e) { copiar(location.href); } };
}
async function actualizarApp() {
  toast('Buscando actualización…');
  try { if ('serviceWorker' in navigator) { const rs = await navigator.serviceWorker.getRegistrations(); for (const r of rs) await r.update(); } if (window.caches) { const ks = await caches.keys(); for (const k of ks) await caches.delete(k); } } catch (e) { /* sigue */ }
  await traerCat(true); toast('Todo al día ✔'); setTimeout(() => location.reload(), 600);
}

/* ───────── avisame ───────── */
function avisame(id) {
  const p = S.P.get(id); if (!p) return; const u = usuario() || {};
  abrirHoja('<h2>🔔 Avisame</h2><p style="margin-bottom:12px">Te escribimos por WhatsApp apenas llegue <b>' + esc(p.n) + '</b>.</p><div class="campo"><label for="a_n">Tu nombre</label><input id="a_n" value="' + esc(u.nombre || '') + '"></div><div class="campo"><label for="a_t">Tu celular (con código de área)</label><input id="a_t" inputmode="numeric" value="' + esc(u.tel || '') + '"></div><button class="btn full" id="a_ok">Avisame</button><p id="a_m" style="margin-top:8px"></p>');
  $('#a_ok').onclick = async () => {
    const n = $('#a_n').value.trim(), t = $('#a_t').value.replace(/\D/g, ''); if (t.length < 8) { $('#a_m').innerHTML = '<span style="color:var(--err)">Revisá el celular.</span>'; return; }
    try { const r = await hub('t_aviso', { nombre: n, tel: t, producto: p.n }); if (r && r.ok) { $('#a_m').innerHTML = '<span style="color:var(--ok)">✔ ¡Listo! Te avisamos apenas llegue.</span>'; setTimeout(cerrarHoja, 1400); } else $('#a_m').textContent = (r && r.error) || 'No se pudo.'; } catch (e) { $('#a_m').textContent = e.message; }
  };
}

/* ───────── navegación ───────── */
function navegacion() {
  const h = location.hash || '#/', tabs = [['#/', 'home', 'Inicio'], ['#/catalogo', 'grid', 'Catálogo'], ['#/combos', 'gift', 'Combos'], ['#/pedidos', 'box', 'Mis pedidos'], ['#/cuenta', 'user', 'Mi cuenta']];
  const on = t => (t === '#/' ? h === '#/' || h === '' : h.startsWith(t) || (t === '#/catalogo' && /^#\/(cat|p|buscar|nuevos|ofertas|proximos)/.test(h)));
  $('#tabbar').innerHTML = tabs.map(t => '<a href="' + t[0] + '" class="' + (on(t[0]) ? 'on' : '') + '">' + ic(t[1], 23) + '<span>' + t[2] + '</span></a>').join('');
  $('#topnav').innerHTML = tabs.map(t => '<a href="' + t[0] + '" class="' + (on(t[0]) ? 'on' : '') + '">' + t[2] + '</a>').join('');
}
function pie() {
  const f = []; if (CF.direccion) f.push('<div><b>📍 Dónde estamos</b><br>' + esc(CF.direccion) + '</div>'); if (CF.horarios) f.push('<div><b>🕒 Horarios</b><br>' + esc(CF.horarios) + '</div>');
  const cont = []; if (CF.tel) cont.push('<a href="' + esc(wa(CF.tel)) + '" target="_blank" rel="noopener">💬 WhatsApp</a>'); if (CF.instagram) cont.push('<a href="https://instagram.com/' + encodeURIComponent(String(CF.instagram).replace(/^@/, '')) + '" target="_blank" rel="noopener">📷 Instagram @' + esc(String(CF.instagram).replace(/^@/, '')) + '</a>');
  if (cont.length) f.push('<div><b>Contacto</b><br>' + cont.join('<br>') + '</div>');
  $('#foot').innerHTML = '<div class="wrap">' + f.join('') + '</div>';
}
function ruta(sinScroll) {
  navegacion(); cerrarHoja();
  if (!S.ok) { pintar(S.err && S.err !== 'vacio' ? '<div class="vacio"><div class="big">📡</div><h2 style="font-family:var(--f-titulo)">No pudimos cargar la tienda</h2><p>' + esc(S.err) + '</p><p><button class="btn" id="reint">Reintentar</button></p></div>' : (S.err === 'vacio' ? '<div class="vacio"><div class="big">🛍</div><h2 style="font-family:var(--f-titulo)">Estamos preparando la tienda</h2><p>Volvé en un ratito.</p></div>' : '<div class="grid" style="margin-top:20px"><div class="skel"></div><div class="skel"></div><div class="skel"></div><div class="skel"></div></div>')); const b = $('#reint'); if (b) b.onclick = () => { S.err = ''; ruta(); iniciar(); }; return; }
  const h = (location.hash || '#/').slice(2), [a, b] = h.split('/'), arg = decodeURIComponent(h.slice(a.length + 1));
  if (a !== 'buscar' && $('#q').value && document.activeElement !== $('#q')) $('#q').value = '';
  const y = window.scrollY;
  if (!sinScroll) S.pag = 1;
  if (a === '' ) vistaInicio();
  else if (a === 'catalogo') vistaCatalogo({});
  else if (a === 'cat') vistaCatalogo({ cat: arg });
  else if (a === 'buscar') vistaCatalogo({ q: arg });
  else if (a === 'nuevos' || a === 'ofertas' || a === 'proximos') vistaCatalogo({ sub: a });
  else if (a === 'p') vistaProducto(Number(b));
  else if (a === 'combos') vistaCombos();
  else if (a === 'combo') vistaCombo(Number(b));
  else if (a === 'carrito') vistaCarrito();
  else if (a === 'pedir') vistaPedir();
  else if (a === 'listo') vistaListo(b);
  else if (a === 'pedidos') vistaPedidos();
  else if (a === 'cuenta') vistaCuenta();
  else vistaInicio();
  if (sinScroll) window.scrollTo(0, y);
  pintarCarrito(); pie();
}
/* clics en tarjetas (agregar, +, −, avisame) */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-add],[data-inc],[data-dec],[data-av]'); if (!t) return;
  if (t.closest('.card.agot')) return;
  e.preventDefault();
  if (t.dataset.add) { agregar(t.dataset.add, '', 1); ruta(true); }
  else if (t.dataset.inc) { agregar(t.dataset.inc, '', 1); ruta(true); }
  else if (t.dataset.dec) { cambiarCant(keyOf(t.dataset.dec, ''), -1); ruta(true); }
  else if (t.dataset.av) avisame(Number(t.dataset.av));
});
$('#q').addEventListener('keydown', e => { if (e.key === 'Enter') { const v = e.target.value.trim(); if (v) location.hash = '#/buscar/' + encodeURIComponent(v); e.target.blur(); } });
$('#btnTema').onclick = () => { const o = document.documentElement.dataset.tema === 'oscuro'; guardarUI({ tema: o ? 'claro' : 'oscuro' }); };
window.addEventListener('hashchange', () => ruta());

/* ───────── instalar como app ───────── */
/* Ningún navegador deja instalar una app "en silencio": siempre pide un toque del cliente. Esto lo deja en UN toque:
   en Android/PC aparece el botón "Instalar"; en iPhone se explica el paso; y si abrió el link desde Instagram/WhatsApp
   (navegador interno, que no puede instalar) se le pide abrirlo en Chrome/Safari. */
let evInstalar = null;
const UA = navigator.userAgent || '';
const esIOS = /iPhone|iPad|iPod/i.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const enOtraApp = /Instagram|FBAN|FBAV|FB_IAB|MicroMessenger|TikTok|Snapchat|Twitter|; wv\)/i.test(UA);
function esStandalone() { try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; } catch (e) { return false; } }
function modoInstalar() {
  if (evInstalar) return 'nativo';                                   // el navegador avisó que se puede instalar (y que todavía no está instalada)
  if (esStandalone() || LS.get('instalada', 0)) return '';
  if (enOtraApp) return 'otraapp';
  if (esIOS) return 'ios';
  return '';
}
const esAndroid = /Android/i.test(UA);
/* [v1.0.37] Abrir ESTE link en Chrome (Android) desde el navegador de Instagram/Facebook/etc. En iPhone no existe forma de forzarlo: se explica el paso. */
function urlChrome() {
  return 'intent://' + location.host + location.pathname + location.search + '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
}
const TXT_INST = {
  nativo: 'Entrá más rápido, sin abrir el navegador y con el ícono en tu pantalla.',
  ios: 'Tocá <b>Compartir</b> (el cuadrado con la flecha ⬆) y elegí <b>«Agregar a pantalla de inicio»</b>.',
  otraapp: esAndroid ? 'Desde acá no se puede instalar. Tocá <b>«Abrir en Chrome»</b> y ahí te aparece «Instalar».'
    : 'Desde acá no se puede instalar. Tocá <b>⋯</b> (arriba a la derecha) y elegí <b>«Abrir en el navegador»</b> (Safari); ahí podés agregarla a tu pantalla de inicio.'
};
function mostrarInstalar() {
  if ($('#instalar')) return;
  const m = modoInstalar(); if (!m) return;
  if (Date.now() - LS.get('instalar_no', 0) < (m === 'otraapp' ? 86400000 : 7 * 86400000)) return;     // en navegadores internos se vuelve a ofrecer cada día
  if (/^#\/(pedir|listo)/.test(location.hash)) return;
  const d = document.createElement('div'); d.id = 'instalar'; d.className = 'instalar'; d.setAttribute('role', 'region'); d.setAttribute('aria-label', 'Instalar la app');
  d.innerHTML = '<div class="i-t"><b>📲 Instalá la app de ' + esc(CF.nombre || 'la tienda') + '</b><span>' + TXT_INST[m] + '</span></div><div class="i-b">' +
    (m === 'nativo' ? '<button class="btn chico" id="iOk">Instalar</button>' : m === 'otraapp' ? (esAndroid ? '<button class="btn chico" id="iOk">Abrir en Chrome</button><button class="btn sec2 chico" id="iCp">Copiar link</button>' : '<button class="btn chico" id="iOk">Copiar link</button>') : '') +
    '<button class="btn sec2 chico" id="iNo">' + (m === 'ios' ? 'Entendido' : 'Ahora no') + '</button></div>';
  const ref = $('#avisoCerrada'); if (ref) ref.before(d); else document.body.prepend(d);
  $('#iNo').onclick = () => { LS.set('instalar_no', Date.now()); d.remove(); };
  const ok = $('#iOk'); if (ok) ok.onclick = () => { if (m === 'nativo') instalarAhora(); else if (m === 'otraapp' && esAndroid) { try { location.href = urlChrome(); } catch (e) { copiar(location.href); } } else copiar(location.href); };
  const cp = $('#iCp'); if (cp) cp.onclick = () => copiar(location.href);
}
async function instalarAhora() {
  if (!evInstalar) return false;
  const ev = evInstalar; evInstalar = null;
  try { ev.prompt(); const r = await ev.userChoice; if (r && r.outcome === 'accepted') LS.set('instalada', Date.now()); else LS.set('instalar_no', Date.now()); } catch (e) { /* sigue */ }
  const b = $('#instalar'); if (b) b.remove();
  return true;
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); evInstalar = e; setTimeout(mostrarInstalar, 3000); });
/* [v1.0.37] Cuenta de visitas e instalaciones: solo manda un código al azar por celular (sin nombre, teléfono ni nada personal) a la nube DE ESTE negocio. */
function evtDatos(tipo) {
  let id = LS.get('did', ''); if (!id) { id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); LS.set('did', id); }
  const via = /Instagram/i.test(UA) ? 'instagram' : /FBAN|FBAV|FB_IAB/i.test(UA) ? 'facebook' : /TikTok/i.test(UA) ? 'tiktok' : /WhatsApp/i.test(UA) ? 'whatsapp' : enOtraApp ? 'otraapp' : esStandalone() ? 'app' : 'navegador';
  const so = esIOS ? 'ios' : esAndroid ? 'android' : 'pc';
  return { e: tipo, id, via, so };
}
function evt(tipo) { try { if (TENANT.hub) hub('t_evt', evtDatos(tipo), 8000).catch(() => { }); } catch (e) { /* nunca molesta */ } }
function contarVisita() {
  const ahora = Date.now();
  if (ahora - LS.get('ev_v', 0) > 30 * 60000) { LS.set('ev_v', ahora); evt('visita'); }
  if (esStandalone() && ahora - LS.get('ev_a', 0) > 20 * 3600000) { LS.set('ev_a', ahora); evt('app'); }
}
window.addEventListener('appinstalled', () => { evt('instalada'); evInstalar = null; LS.set('instalada', Date.now()); const b = $('#instalar'); if (b) b.remove(); toast('¡App instalada! 🎉'); });
function panelInstalar() {
  const m = modoInstalar(), est = 'font-size:.9rem;color:var(--apagado)';
  let cuerpo;
  if (esStandalone()) cuerpo = '<p style="' + est + '">Ya estás usando la app instalada ✔</p>';
  else if (m === 'nativo') cuerpo = '<p style="' + est + '">' + TXT_INST.nativo + '</p><button class="btn full" id="uInst" style="margin-top:8px">📲 Instalar la app</button>';
  else if (m === 'otraapp' && esAndroid) cuerpo = '<p style="' + est + '">' + TXT_INST[m] + '</p><button class="btn full" id="uChrome" style="margin-top:8px">🌐 Abrir en Chrome</button>';
  else if (m) cuerpo = '<p style="' + est + '">' + TXT_INST[m] + '</p>';
  else cuerpo = '<p style="' + est + '">Desde el menú de tu navegador elegí <b>«Instalar app»</b> o <b>«Agregar a pantalla de inicio»</b>.</p>';
  return '<div class="panel"><h2>📲 Instalar la app</h2>' + cuerpo + '</div>';
}

/* ───────── arranque y actualización automática ───────── */
async function iniciar() {
  if (!TENANT.hub) {
    aplicarUI(); $('#q').disabled = true;
    const msg = TENANT.noExiste ? ['Esa tienda no existe', 'Revisá que el link esté bien escrito o pedile el link de nuevo al negocio.']
      : TENANT.sinRed ? ['No pudimos abrir la tienda', 'Revisá tu conexión a internet y volvé a intentar.']
      : ['Falta el link de la tienda', 'Abrí el link completo que te pasó el negocio.'];
    pintar('<div class="vacio"><div class="big">🛍</div><h2 style="font-family:var(--f-titulo)">' + msg[0] + '</h2><p>' + msg[1] + '</p></div>');
    return;
  }
  const c = LS.get('cat', null);
  if (c) { cargarCat(c); ruta(); }
  else { aplicarUI(); ruta(); }
  const cambio = await traerCat(!c);
  if (cambio || !c) ruta(true);
  pintarCarrito();
  contarVisita();
  setTimeout(mostrarInstalar, 3500);
}
async function ciclo() {
  if (document.hidden || !TENANT.hub) return;
  const cambio = await traerCat(false);
  if (cambio && !/^#\/(pedir|listo)/.test(location.hash) && !document.activeElement.matches('input,textarea,select')) ruta(true);
  else if (cambio) pintarCarrito();
}
setInterval(ciclo, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { ciclo(); if (location.hash === '#/pedidos') refrescarPedidos().then(c => c && vistaPedidos()); } });
setInterval(async () => { if (!document.hidden && LS.get('pedidos', []).some(p => !['entregado', 'cancelado'].includes(p.e))) { const c = await refrescarPedidos(); if (c && location.hash === '#/pedidos') vistaPedidos(); } }, 45000);
if (window.matchMedia) { try { matchMedia('(prefers-color-scheme: dark)').addEventListener('change', aplicarUI); } catch (e) { /* viejo */ } }
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(RAIZ() + 'sw.js').then(reg => {
      reg.update().catch(() => {});
      setInterval(() => reg.update().catch(() => {}), 30 * 60 * 1000);
    }).catch(() => {});
    let recargo = false;
    const teniaSW = !!navigator.serviceWorker.controller;       // solo recargamos cuando se REEMPLAZA una versión vieja
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargo || !teniaSW) return; recargo = true; if (!/^#\/(pedir|listo)/.test(location.hash)) location.reload(); });
  });
}
(async () => { await resolverAlias(); aplicarUI(); iniciar(); })();
})();
