/* Cuadra: prototipo funcional. Notas y tareas en una sola app.
   Los datos se guardan solo en este navegador (localStorage + IndexedDB para adjuntos). */
(function () {
'use strict';

/* ---------- Utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const KEY = 'cuadra.v1';
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

const IC = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="3"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  sliders: '<path d="M4 7h8m4 0h4M4 17h4m4 0h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
  repeat: '<path d="M17 2l3 3-3 3M4 11V9a4 4 0 014-4h12M7 22l-3-3 3-3M20 13v2a4 4 0 01-4 4H4"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  clip: '<path d="M20 11l-8.5 8.5a5 5 0 01-7-7L13 4a3.5 3.5 0 015 5l-8.5 8.5a2 2 0 01-3-3L14 7"/>',
  folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
  book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>',
  tag: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  grid: '<rect x="3" y="3" width="8" height="8" rx="1.5"/><rect x="13" y="3" width="8" height="8" rx="1.5"/><rect x="3" y="13" width="8" height="8" rx="1.5"/><rect x="13" y="13" width="8" height="8" rx="1.5"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  pin: '<path d="M12 17v5M8 3h8l-1 6 3 4H6l3-4z"/>',
  chevron: '<path d="M6 9l6 6 6-6"/>',
  kanban: '<rect x="3" y="4" width="5" height="16" rx="1.5"/><rect x="9.5" y="4" width="5" height="10" rx="1.5"/><rect x="16" y="4" width="5" height="13" rx="1.5"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  note: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h7M9 17h5"/>',
  all: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  vid: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.5v5l4.5-2.5z"/>',
  share: '<path d="M12 15V3M7.5 7.5L12 3l4.5 4.5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 012-2h10"/>'
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n] || ''}</svg>`;

/* ---------- Fechas ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const isMobile = () => window.matchMedia('(max-width:959px)').matches;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diffDays = s => Math.round((parseISO(s) - today()) / 86400000);
const DOW = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function fmtDate(s) {
  const n = diffDays(s), d = parseISO(s);
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n === -1) return 'Ayer';
  if (n > 1 && n < 7) return cap(DOW[d.getDay()]);
  return `${d.getDate()} ${MES[d.getMonth()]}` + (d.getFullYear() !== today().getFullYear() ? ` ${d.getFullYear()}` : '');
}
function fmtStamp(ms) {
  const d = new Date(ms), t = today();
  if (iso(d) === iso(t)) return `Hoy ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return `${d.getDate()} ${MES[d.getMonth()]}`;
}
const REP_LABEL = { dia: 'Cada día', semana: 'Cada semana', mes: 'Cada mes' };

/* ---------- Datos de ejemplo ---------- */
function seed() {
  const t = today(), d = n => iso(addDays(t, n)), now = Date.now();
  const cl = (txt, on) => `<div class="cl"><input type="checkbox" contenteditable="false"${on ? ' checked' : ''}><span>${txt}</span></div>`;
  const task = (o) => Object.assign({ notes: '', time: null, rep: null, prio: 4, labels: [], done: false, subs: [], q: null, att: [], created: now }, o);
  return {
    v: 1,
    settings: { method: 'cuadrantes' },
    folders: [{ id: 'f1', name: 'Empezar acá', open: true }],
    notebooks: [
      { id: 'n1', folder: 'f1', name: 'Primeros pasos' },
      { id: 'n2', folder: 'f1', name: 'Ayuda' }
    ],
    notes: [
      { id: 'a1', nb: 'n1', title: 'Acá podés escribir tus notas', tags: ['ayuda'], updated: now - 60e3,
        html: '<div>Tocá el título o este texto y empezá a escribir. Se guarda solo.</div><h3>Formato</h3><ul><li>Negrita, cursiva y subtítulos desde la barra de formato</li><li>Listas con viñetas</li><li>Listas de tareas, con casillas para tildar</li></ul>' + cl('Probá tildar esta casilla') + cl('Y esta otra') + '<div>También podés insertar imágenes con el botón de imagen.</div>' },
      { id: 'a2', nb: 'n1', title: 'Carpetas, cuadernos y etiquetas', tags: ['ayuda'], updated: now - 120e3,
        html: '<ul><li>Las carpetas agrupan cuadernos, y los cuadernos agrupan notas.</li><li>Con "Organizar" movés, ordenás, renombrás y borrás tus carpetas y cuadernos.</li><li>Las etiquetas (como "ayuda") te dejan encontrar notas de distintos cuadernos.</li><li>El buscador encuentra palabras del título y del texto de todas tus notas.</li></ul>' },
      { id: 'a3', nb: 'n2', title: 'Notas y tareas, en una sola app', tags: ['ayuda'], updated: now - 180e3,
        html: '<div>Esta app tiene dos secciones: <b>Notas</b> y <b>Tareas</b>. Cambiás de una a otra desde el menú.</div><div>En Tareas elegís cómo organizarte: <b>Lista</b>, <b>Cuadrantes</b>, <b>Tablero</b> o <b>Calendario</b>. Probá las cuatro.</div>' },
      { id: 'a4', nb: 'n2', title: 'Tus datos y el modo oscuro', tags: ['ayuda'], updated: now - 240e3,
        html: '<ul><li>En Ajustes elegís modo claro, oscuro o automático.</li><li>Tus datos se guardan solo en este dispositivo. En Ajustes, dentro de Datos, podés descargar una copia y restaurarla en otro.</li><li>Cuando quieras empezar de cero, en Ajustes, dentro de Datos, tocá «Empezar de cero».</li></ul>' }
    ],
    lists: [
      { id: 'in', name: 'Entrada', c: 'var(--ink3)' },
      { id: 'l1', name: 'Mi primera lista', g: 'g1', c: 'var(--cobalt)' }
    ],
    lgroups: [{ id: 'g1', name: 'Personal', open: true }],
    tasks: [
      task({ id: 't1', title: 'Tocá esta tarea para ver su detalle', notes: 'Acá podés escribir notas de la tarea, ponerle fecha y prioridad, agregar subtareas y adjuntar imágenes o videos.', list: 'l1', due: d(0), prio: 1, subs: [{ id: 's1', t: 'Probá tildar esta subtarea', done: false }, { id: 's2', t: 'Agregá otra con el campo de abajo', done: false }] }),
      task({ id: 't2', title: 'Escribí una tarea nueva en la barra de arriba', notes: 'Entiende lenguaje natural. Probá: "Llamar al contador mañana a las 10h #Entrada p1". Con # elegís la lista, con p1 a p4 la prioridad, y con "todos los lunes" la repetís.', list: 'l1', due: d(5), prio: 2 }),
      task({ id: 't3', title: 'Arrastrame a otro cuadrante', notes: 'En la vista Cuadrantes podés arrastrar las tareas entre "Hacer ahora", "Planificar", "Delegar" y "Eliminar".', list: 'l1', due: d(1), prio: 3 }),
      task({ id: 't4', title: 'Cambiá a la vista Tablero o Calendario', notes: 'Los botones están arriba de la lista de tareas. En el Tablero movés las tareas entre Por hacer, En curso y Hecho.', list: 'l1', prio: 4, q: 4 }),
      task({ id: 't5', title: 'Tildame para completar la tarea', notes: 'Una tarea que se repite vuelve a aparecer sola con la próxima fecha.', list: 'in', due: d(0), rep: 'semana', prio: 4 }),
      task({ id: 't6', title: 'Borrá estos ejemplos cuando quieras', list: 'in', due: d(-1), prio: 2 }),
      task({ id: 't7', title: 'Abrir la app por primera vez', list: 'in', due: d(0), prio: 4, done: true, doneAt: now - 60e3 })
    ]
  };
}
function load() { try { const r = localStorage.getItem(KEY); const s = r && JSON.parse(r); return s && s.v === 1 ? s : null; } catch (e) { return null; } }
let S = load() || seed();
if (!S.lgroups) S.lgroups = [];
function applyTheme() { const t = (S.settings && S.settings.theme) || 'auto'; if (t === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.setAttribute('data-theme', t); }
applyTheme();
let saveT;
function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('No se pudo guardar: el navegador se quedó sin espacio.'); } }, 150);
}

/* ---------- Estado de pantalla ---------- */
const U = {
  section: 'tareas',
  scope: { tareas: { k: 'todas' }, notas: { k: 'all' } },
  sel: { tareas: null, notas: null },
  pane: isMobile() ? 'home' : 'list', search: '', adding: null, range: null, quick: '', cal: { y: new Date().getFullYear(), m: new Date().getMonth() }, calSel: iso(today()), calView: 'mes'
};
const getTask = id => S.tasks.find(t => t.id === id);
const getNote = id => S.notes.find(n => n.id === id);
const getList = id => S.lists.find(l => l.id === id);
const getNb = id => S.notebooks.find(n => n.id === id);

/* ---------- Adjuntos (IndexedDB con respaldo en memoria) ---------- */
const DB = {
  db: null, tried: false, mem: new Map(), urls: new Map(),
  open() {
    if (this.tried) return Promise.resolve(this.db);
    this.tried = true;
    return new Promise(res => {
      try {
        const r = indexedDB.open('cuadra', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('att');
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  },
  async put(id, blob) { this.mem.set(id, blob); const db = await this.open(); if (db) { try { db.transaction('att', 'readwrite').objectStore('att').put(blob, id); } catch (e) { /* queda en memoria */ } } },
  async get(id) {
    if (this.mem.has(id)) return this.mem.get(id);
    const db = await this.open(); if (!db) return null;
    return new Promise(res => { try { const q = db.transaction('att').objectStore('att').get(id); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } });
  },
  async del(id) { this.mem.delete(id); this.urls.delete(id); const db = await this.open(); if (db) { try { db.transaction('att', 'readwrite').objectStore('att').delete(id); } catch (e) { /* nada */ } } }
};
function hydrateAtts() {
  $$('[data-att]').forEach(el => {
    const id = el.dataset.att;
    if (DB.urls.has(id)) { el.src = DB.urls.get(id); return; }
    DB.get(id).then(b => { if (b) { const u = URL.createObjectURL(b); DB.urls.set(id, u); el.src = u; } });
  });
}
function resizeToBlob(file, max, q) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(new Error('blob')), 'image/jpeg', q);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('img')); };
    img.src = url;
  });
}
const blobToDataURL = b => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

/* ---------- Cuadrantes ---------- */
const QN = { 1: 'Hacer ahora', 2: 'Planificar', 3: 'Delegar', 4: 'Eliminar' };
const QD = { 1: 'Urgente e importante', 2: 'Importante, no urgente', 3: 'Urgente, no importante', 4: 'Ni urgente ni importante' };
const isUrgent = t => t.due != null && diffDays(t.due) <= 2;
const isImportant = t => t.prio <= 2;
const autoQ = t => isUrgent(t) ? (isImportant(t) ? 1 : 3) : (isImportant(t) ? 2 : 4);
const quadOf = t => t.q || autoQ(t);

/* ---------- Tareas: filtros ---------- */
function tasksFor(sc) {
  const T = S.tasks;
  let r;
  switch (sc.k) {
    case 'dia': r = T.filter(t => !t.done && t.due && diffDays(t.due) <= 0); break;
    case 'prox': r = T.filter(t => !t.done && t.due && diffDays(t.due) >= 1); break;
    case 'todas': r = T.filter(t => !t.done); break;
    case 'lista': r = T.filter(t => !t.done && t.list === sc.id); break;
    case 'grupo': r = T.filter(t => !t.done && inGroup(t, sc.id)); break;
    case 'label': r = T.filter(t => !t.done && t.labels.includes(sc.id)); break;
    case 'hechas': r = T.filter(t => t.done); break;
    default: r = T.filter(t => !t.done);
  }
  return r.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || a.prio - b.prio || a.created - b.created);
}
const inGroup = (t, g) => { const l = getList(t.list); return !!l && l.g === g; };
const getLg = id => S.lgroups.find(g => g.id === id);
function scopeTitle(section, sc) {
  if (section === 'tareas') {
    return { dia: 'Mi día', prox: 'Próximo', todas: 'Todas las tareas', hechas: 'Completadas' }[sc.k] ||
      (sc.k === 'lista' ? (getList(sc.id) || {}).name : sc.k === 'grupo' ? (getLg(sc.id) || {}).name || 'Carpeta' : sc.k === 'label' ? '#' + sc.id : 'Tareas');
  }
  if (sc.k === 'all') return 'Todas las notas';
  if (sc.k === 'folder') return (S.folders.find(f => f.id === sc.id) || {}).name || 'Carpeta';
  if (sc.k === 'nb') return (getNb(sc.id) || {}).name || 'Cuaderno';
  if (sc.k === 'tag') return '#' + sc.id;
  return 'Notas';
}

/* ---------- Captura rápida en lenguaje natural ---------- */
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const WD = { domingo: 0, lunes: 1, martes: 2, miercoles: 3, jueves: 4, viernes: 5, sabado: 6 };
function nextWeekday(wd, inclusive) {
  const t = today(); let n = (wd - t.getDay() + 7) % 7;
  if (n === 0 && !inclusive) n = 7;
  return iso(addDays(t, n));
}
function parseQuick(text) {
  let t = text, n = norm(text);
  const out = { title: '', due: null, time: null, rep: null, prio: null, list: null, listName: null, labels: [] };
  const cut = re => {
    const m = re.exec(n); if (!m) return null;
    const i = m.index, l = m[0].length, o = t.slice(i, i + l);
    n = n.slice(0, i) + ' ' + n.slice(i + l); t = t.slice(0, i) + ' ' + t.slice(i + l);
    return { m, o };
  };
  let r;
  while ((r = cut(/(^|\s)#([^\s#@]+)/))) {
    const nm = norm(r.m[2]).replace(/_/g, ' ');
    const l = S.lists.find(x => norm(x.name) === nm) || S.lists.find(x => norm(x.name).startsWith(nm));
    if (l) { out.list = l.id; out.listName = l.name; }
  }
  while ((r = cut(/(^|\s)@([^\s#@]+)/))) out.labels.push(r.o.trim().slice(1).toLowerCase());
  if ((r = cut(/(^|\s)(?:p|!)([1-4])(?=\s|$)/))) out.prio = +r.m[2];
  // repetición
  if ((r = cut(/\b(?:todos los|todas los|cada)\s+(lunes|martes|miercoles|jueves|viernes|sabados?|domingos?)\b/))) {
    out.rep = 'semana'; out.due = nextWeekday(WD[r.m[1].replace(/^(sabado|domingo)s$/, '$1')], true);
  } else if (cut(/\b(?:todos los dias|cada dia|diariamente|a diario)\b/)) out.rep = 'dia';
  else if (cut(/\b(?:todas las semanas|cada semana|semanalmente)\b/)) out.rep = 'semana';
  else if (cut(/\b(?:todos los meses|cada mes|mensualmente)\b/)) out.rep = 'mes';
  // hora
  const tm = [/\b(?:a la?s?\s+)?(\d{1,2})(?::(\d{2}))?\s*(?:h|hs|hrs|horas)\b/, /\ba las?\s+(\d{1,2})(?::(\d{2}))?\b/, /\b(\d{1,2}):(\d{2})\b/];
  for (const re of tm) {
    const m = re.exec(n);
    if (m && +m[1] < 24 && (!m[2] || +m[2] < 60)) { cut(re); out.time = `${pad(+m[1])}:${m[2] || '00'}`; break; }
  }
  // fecha
  if (!out.due) {
    if (cut(/\bpasado manana\b/)) out.due = iso(addDays(today(), 2));
    else if (cut(/\bmanana\b/)) out.due = iso(addDays(today(), 1));
    else if (cut(/\bhoy\b/)) out.due = iso(today());
    else if ((r = cut(/\ben (\d{1,3}) dias?\b/))) out.due = iso(addDays(today(), +r.m[1]));
    else if (cut(/\b(?:la )?semana (?:proxima|que viene)\b/)) out.due = nextWeekday(1, false);
    else if ((r = cut(/\b(?:(?:el|este|proximo)\s+)*(lunes|martes|miercoles|jueves|viernes|sabado|domingo)\b/))) out.due = nextWeekday(WD[r.m[1]], false);
    else if ((r = cut(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/))) {
      const d = +r.m[1], mo = +r.m[2]; let y = r.m[3] ? +r.m[3] : today().getFullYear(); if (y < 100) y += 2000;
      if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) { let dt = new Date(y, mo - 1, d); if (!r.m[3] && dt < today()) dt = new Date(y + 1, mo - 1, d); out.due = iso(dt); }
    } else if ((r = cut(/\bel (\d{1,2})\b/))) {
      const d = +r.m[1]; if (d >= 1 && d <= 31) { const t0 = today(); let dt = new Date(t0.getFullYear(), t0.getMonth(), d); if (dt < t0) dt = new Date(t0.getFullYear(), t0.getMonth() + 1, d); out.due = iso(dt); }
    }
  }
  if ((out.rep || out.time) && !out.due) out.due = iso(today());
  let title = t.replace(/\s+/g, ' ').trim();
  while (/\s(el|para|a|de|este|esta|la|los|en|al|del|y)$/i.test(' ' + title)) title = title.replace(/\s*\b(el|para|a|de|este|esta|la|los|en|al|del|y)$/i, '').trim();
  out.title = title;
  return out;
}
function nextDue(t) {
  const base = t.due ? parseISO(t.due) : today();
  let d = new Date(base);
  const step = () => { if (t.rep === 'dia') d = addDays(d, 1); else if (t.rep === 'semana') d = addDays(d, 7); else { const dd = d.getDate(); d = new Date(d.getFullYear(), d.getMonth() + 1, 1); d = new Date(d.getFullYear(), d.getMonth(), Math.min(dd, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); } };
  step(); let guard = 0;
  while (d <= today() && guard++ < 400) step();
  return iso(d);
}

/* ---------- Acciones de datos ---------- */
function toggleTask(id) {
  const t = getTask(id); if (!t) return;
  if (!t.done && t.rep) {
    t.due = nextDue(t); t.subs.forEach(s => s.done = false); doneFx();
    toast(`Se repite: próxima vez ${fmtDate(t.due).toLowerCase()}.`);
  } else { t.done = !t.done; t.doneAt = t.done ? Date.now() : null; if (t.done) doneFx(); }
  save(); renderRail(); renderBody(); if (U.sel.tareas === id) renderDetail();
}
function removeTask(id) {
  const i = S.tasks.findIndex(t => t.id === id); if (i < 0) return;
  const [t] = S.tasks.splice(i, 1);
  if (U.sel.tareas === id) { U.sel.tareas = null; U.pane = 'list'; }
  save(); render();
  toast('Tarea eliminada.', 'Deshacer', () => { S.tasks.splice(i, 0, t); save(); render(); });
}
function removeNote(id) {
  const i = S.notes.findIndex(n => n.id === id); if (i < 0) return;
  const [n] = S.notes.splice(i, 1);
  if (U.sel.notas === id) { U.sel.notas = null; U.pane = 'list'; }
  save(); render();
  toast('Nota eliminada.', 'Deshacer', () => { S.notes.splice(i, 0, n); save(); render(); });
}
function setQuadrant(id, q) {
  const t = getTask(id); if (!t) return;
  t.q = (q === autoQ(t)) ? null : q;
  save(); renderBody(); if (U.sel.tareas === id) renderDetail();
}
function addTask(text) {
  const p = parseQuick(text);
  if (!p.title) { toast('Escribí un título para la tarea.'); return false; }
  const sc = U.scope.tareas;
  const t = {
    id: uid(), title: p.title, notes: '', list: p.list || (sc.k === 'lista' ? sc.id : 'in'),
    due: p.due || (S.settings.method === 'calendario' && U.calSel ? U.calSel : sc.k === 'dia' ? iso(today()) : null), time: p.time, rep: p.rep, prio: p.prio || 4,
    labels: p.labels.length ? p.labels : (sc.k === 'label' ? [sc.id] : []), done: false, subs: [], q: null, att: [], created: Date.now()
  };
  S.tasks.push(t); save(); renderRail(); renderBody();
  return true;
}

/* ---------- Vistas: riel y árbol ---------- */
function srow(act, data, label, icon, count, current, extra = '') {
  const attrs = Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' ');
  return `<button class="trow-s ${extra}" data-act="${act}" ${attrs} aria-current="${current}">${icon}<span>${esc(label)}</span>${count != null ? `<span class="n">${count}</span>` : ''}</button>`;
}
function ctxFolder() {
  const sc = U.scope.notas;
  if (sc.k === 'folder') return sc.id;
  if (sc.k === 'nb') return (getNb(sc.id) || {}).folder || '';
  return '';
}
const lgroupOpts = sel => `<option value=""${sel === '' ? ' selected' : ''}>Sin carpeta</option>` + S.lgroups.map(g => `<option value="${g.id}"${sel === g.id ? ' selected' : ''}>${esc(g.name)}</option>`).join('');
const folderOpts = sel => `<option value=""${sel === '' ? ' selected' : ''}>Sin carpeta</option>` + S.folders.map(f => `<option value="${f.id}"${sel === f.id ? ' selected' : ''}>${esc(f.name)}</option>`).join('');
function refreshTree() { if ($('#overlay .tree')) $('#overlay .tree').innerHTML = treeHTML(); renderRail(); if (U.renaming) focusRename(); }
function orgBtns(kind, id, first, last) {
  return `<span class="org-mv"><button data-act="mv" data-k="${kind}" data-id="${id}" data-v="-1" aria-label="Subir"${first ? ' disabled' : ''}>${ic('up')}</button><button data-act="mv" data-k="${kind}" data-id="${id}" data-v="1" aria-label="Bajar"${last ? ' disabled' : ''}>${ic('chevron')}</button></span>`;
}
const KIND_NAME = { folder: 'carpeta', notebook: 'cuaderno', list: 'lista', lgroup: 'carpeta' };
const arrOf = k => k === 'folder' ? S.folders : k === 'list' ? S.lists : k === 'lgroup' ? S.lgroups : S.notebooks;
function orgRow(kind, it, icon, list, extra = '', sel = '') {
  const i = list.indexOf(it), locked = kind === 'list' && it.id === 'in';
  const prevLocked = kind === 'list' && list[i - 1] && list[i - 1].id === 'in';
  const kn = KIND_NAME[kind];
  if (U.renaming && U.renaming.id === it.id) return `<div class="orow ${extra}">${icon}<input class="orename" data-rename="${kind}" data-id="${it.id}" value="${esc(it.name)}" aria-label="Nuevo nombre de la ${kn}" autocomplete="off"></div>`;
  const edit = `<span class="org-ed"><button data-act="rename" data-k="${kind}" data-id="${it.id}" aria-label="Renombrar ${kn} ${esc(it.name)}" title="Renombrar">${ic('pencil')}</button>${locked ? '' : `<button class="del" data-act="delgroup" data-k="${kind}" data-id="${it.id}" aria-label="Borrar ${kn} ${esc(it.name)}" title="Borrar">${ic('trash')}</button>`}</span>`;
  return `<div class="orow ${extra}">${icon}<span class="on">${esc(it.name)}</span>${sel}<span class="org-acts">${edit}${locked ? '' : orgBtns(kind, it.id, i === 0 || prevLocked, i === list.length - 1)}</span></div>`;
}
function focusRename() { const i = $('[data-rename]'); if (i) { i.focus(); i.select(); } }
function commitRename(input, keep) {
  const r = U.renaming; if (!r || r.id !== input.dataset.id) return;
  U.renaming = null;
  const arr = arrOf(r.k);
  const it = arr.find(x => x.id === r.id), name = input.value.trim();
  if (keep && it && name && name !== it.name) { it.name = name; save(); }
  refreshTree(); renderMain(); renderDetail();
}
/* Borra una carpeta, un cuaderno o una lista, con opción de deshacer. */
function deleteGroup(kind, id) {
  const snap = JSON.stringify(S), uSnap = JSON.stringify({ scope: U.scope, sel: U.sel });
  let msg;
  if (kind === 'folder') {
    const f = S.folders.find(x => x.id === id); if (!f) return;
    const nbs = S.notebooks.filter(n => n.folder === id);
    nbs.forEach(n => { n.folder = null; });
    S.folders = S.folders.filter(x => x.id !== id);
    if (U.scope.notas.k === 'folder' && U.scope.notas.id === id) U.scope.notas = { k: 'all' };
    msg = `Carpeta «${f.name}» borrada.` + (nbs.length ? ` ${nbs.length === 1 ? 'Su cuaderno quedó' : 'Sus cuadernos quedaron'} sin carpeta.` : '');
  } else if (kind === 'lgroup') {
    const g = getLg(id); if (!g) return;
    const ls = S.lists.filter(l => l.g === id);
    ls.forEach(l => { l.g = null; });
    S.lgroups = S.lgroups.filter(x => x.id !== id);
    if (U.scope.tareas.k === 'grupo' && U.scope.tareas.id === id) U.scope.tareas = { k: 'todas' };
    msg = `Carpeta «${g.name}» borrada.` + (ls.length ? ` ${ls.length === 1 ? 'Su lista quedó' : 'Sus listas quedaron'} sin carpeta.` : '');
  } else if (kind === 'notebook') {
    const b = getNb(id); if (!b) return;
    const gone = S.notes.filter(n => n.nb === id);
    S.notes = S.notes.filter(n => n.nb !== id);
    S.notebooks = S.notebooks.filter(x => x.id !== id);
    if (U.scope.notas.k === 'nb' && U.scope.notas.id === id) U.scope.notas = b.folder ? { k: 'folder', id: b.folder } : { k: 'all' };
    if (gone.some(n => n.id === U.sel.notas)) { U.sel.notas = null; if (U.section === 'notas') U.pane = 'list'; }
    msg = `Cuaderno «${b.name}» borrado` + (gone.length ? ` con ${gone.length === 1 ? 'su nota' : `sus ${gone.length} notas`}.` : '.');
  } else {
    const l = getList(id); if (!l || id === 'in') return;
    const gone = S.tasks.filter(t => t.list === id);
    S.tasks = S.tasks.filter(t => t.list !== id);
    S.lists = S.lists.filter(x => x.id !== id);
    if (U.scope.tareas.k === 'lista' && U.scope.tareas.id === id) U.scope.tareas = { k: 'todas' };
    if (gone.some(t => t.id === U.sel.tareas)) { U.sel.tareas = null; if (U.section === 'tareas') U.pane = 'list'; }
    msg = `Lista «${l.name}» borrada` + (gone.length ? ` con ${gone.length === 1 ? 'su tarea' : `sus ${gone.length} tareas`}.` : '.');
  }
  save(); refreshTree(); renderMain(); renderDetail();
  toast(msg, 'Deshacer', () => { S = JSON.parse(snap); Object.assign(U, JSON.parse(uSnap)); save(); refreshTree(); renderMain(); renderDetail(); }, 9000);
}
function moveItem(kind, id, dir) {
  const arr = arrOf(kind);
  const it = arr.find(x => x.id === id); if (!it) return;
  const sib = arr.filter(x => kind === 'notebook' ? (x.folder || null) === (it.folder || null) : kind === 'list' ? (x.g || null) === (it.g || null) : true);
  const o = sib[sib.indexOf(it) + dir]; if (!o || (kind === 'list' && o.id === 'in')) return;
  const a = arr.indexOf(it), b = arr.indexOf(o); arr[a] = o; arr[b] = it;
  save(); refreshTree();
}
function inlineAdd(kind, placeholder, btnLabel) {
  if (U.adding === 'notebook' && kind === 'notebook') {
    const sel = U.nbFolder != null ? U.nbFolder : ctxFolder();
    return `<div class="inline-add stack"><label class="lbl">Carpeta<select data-nbfolder aria-label="Carpeta del cuaderno">${folderOpts(sel)}</select></label><input data-inline="${kind}" placeholder="${placeholder}" aria-label="${placeholder}" autocomplete="off"></div>`;
  }
  if (U.adding === kind) return `<div class="inline-add"><input data-inline="${kind}" placeholder="${placeholder}" aria-label="${placeholder}" autocomplete="off"></div>`;
  return `<div class="inline-add"><button class="btn ghost small" data-act="add" data-v="${kind}">${ic('plus')}${btnLabel}</button></div>`;
}
function treeHTML() {
  if (U.section === 'tareas') {
    const sc = U.scope.tareas, cur = (k, id) => sc.k === k && (id == null || sc.id === id);
    const cnt = k => tasksFor({ k }).length;
    let h = '<h4>Vistas</h4>';
    h += srow('scope', { k: 'dia' }, 'Mi día', ic('sun'), cnt('dia'), cur('dia'));
    h += srow('scope', { k: 'prox' }, 'Próximo', ic('cal'), cnt('prox'), cur('prox'));
    h += srow('scope', { k: 'todas' }, 'Todas', ic('all'), cnt('todas'), cur('todas'));
    h += srow('scope', { k: 'hechas' }, 'Completadas', ic('check'), cnt('hechas'), cur('hechas'));
    h += `<h4>Listas<button class="orgtoggle" data-act="org">${U.org ? 'Listo' : 'Organizar'}</button></h4>`;
    const lic = l => l.id === 'in' ? ic('inbox') : `<span class="dot" style="background:${l.c}"></span>`;
    const loose = S.lists.filter(l => !l.g || !getLg(l.g));
    if (U.org) {
      const gSel = l => l.id === 'in' ? '' : `<select class="orgsel" data-lgmove="${l.id}" aria-label="Carpeta de ${esc(l.name)}">${lgroupOpts(l.g || '')}</select>`;
      const inbox = loose.filter(l => l.id === 'in'), rest = loose.filter(l => l.id !== 'in');
      inbox.forEach(l => { h += orgRow('list', l, lic(l), loose); });
      S.lgroups.forEach(g => {
        h += orgRow('lgroup', g, ic('folder'), S.lgroups);
        const ls = S.lists.filter(l => l.g === g.id);
        ls.forEach(l => { h += orgRow('list', l, lic(l), ls, 'nested', gSel(l)); });
      });
      if (rest.length && S.lgroups.length) h += '<h4>Sin carpeta</h4>';
      rest.forEach(l => { h += orgRow('list', l, lic(l), loose, '', gSel(l)); });
      h += inlineAdd('list', 'Nombre de la lista', 'Lista'); h += inlineAdd('lgroup', 'Nombre de la carpeta', 'Carpeta');
      return h;
    }
    const lrow = (l, extra) => srow('scope', { k: 'lista', id: l.id }, l.name, lic(l), tasksFor({ k: 'lista', id: l.id }).length, cur('lista', l.id), extra);
    loose.filter(l => l.id === 'in').forEach(l => { h += lrow(l); });
    S.lgroups.forEach(g => {
      const ls = S.lists.filter(l => l.g === g.id);
      h += srow('lgroup', { id: g.id }, g.name, ic('folder'), tasksFor({ k: 'grupo', id: g.id }).length, cur('grupo', g.id), 'grp' + (g.open ? ' open' : ''));
      if (g.open) ls.forEach(l => { h += lrow(l, 'nested'); });
    });
    loose.filter(l => l.id !== 'in').forEach(l => { h += lrow(l); });
    h += inlineAdd('list', 'Nombre de la lista', 'Lista'); h += inlineAdd('lgroup', 'Nombre de la carpeta', 'Carpeta');
    const labels = [...new Set(S.tasks.flatMap(t => t.labels))];
    if (labels.length) { h += '<h4>Etiquetas</h4>'; labels.forEach(l => { h += srow('scope', { k: 'label', id: l }, l, ic('tag'), tasksFor({ k: 'label', id: l }).length, cur('label', l)); }); }
    return h;
  }
  const sc = U.scope.notas, cur = (k, id) => sc.k === k && (id == null || sc.id === id);
  const nc = f => S.notes.filter(f).length;
  let h = '<h4>Notas</h4>';
  h += srow('scope', { k: 'all' }, 'Todas las notas', ic('note'), S.notes.length, cur('all'));
  h += `<h4>Carpetas y cuadernos<button class="orgtoggle" data-act="org">${U.org ? 'Listo' : 'Organizar'}</button></h4>`;
  if (U.org) {
    const nbSel = b => `<select class="orgsel" data-nbmove="${b.id}" aria-label="Carpeta de ${esc(b.name)}">${folderOpts(b.folder || '')}</select>`;
    S.folders.forEach(f => {
      h += orgRow('folder', f, ic('folder'), S.folders);
      const nbs = S.notebooks.filter(n => n.folder === f.id);
      nbs.forEach(b => { h += orgRow('notebook', b, ic('book'), nbs, 'nested', nbSel(b)); });
    });
    const loose = S.notebooks.filter(n => !n.folder);
    if (loose.length) h += '<h4>Sin carpeta</h4>';
    loose.forEach(b => { h += orgRow('notebook', b, ic('book'), loose, '', nbSel(b)); });
    h += inlineAdd('folder', 'Nombre de la carpeta', 'Carpeta');
    h += inlineAdd('notebook', 'Nombre del cuaderno', 'Cuaderno');
    return h;
  }
  S.folders.forEach(f => {
    const nbs = S.notebooks.filter(n => n.folder === f.id);
    h += srow('folder', { id: f.id }, f.name, ic('folder'), nc(n => nbs.some(b => b.id === n.nb)), cur('folder', f.id));
    if (f.open) nbs.forEach(b => { h += srow('scope', { k: 'nb', id: b.id }, b.name, ic('book'), nc(n => n.nb === b.id), cur('nb', b.id), 'nested'); });
  });
  S.notebooks.filter(n => !n.folder).forEach(b => { h += srow('scope', { k: 'nb', id: b.id }, b.name, ic('book'), nc(n => n.nb === b.id), cur('nb', b.id)); });
  h += inlineAdd('folder', 'Nombre de la carpeta', 'Carpeta');
  h += inlineAdd('notebook', 'Nombre del cuaderno', 'Cuaderno');
  const tags = [...new Set(S.notes.flatMap(n => n.tags))];
  if (tags.length) { h += '<h4>Etiquetas</h4>'; tags.forEach(g => { h += srow('scope', { k: 'tag', id: g }, g, ic('tag'), nc(n => n.tags.includes(g)), cur('tag', g)); }); }
  return h;
}
function renderRail() {
  $('#rail').innerHTML = `
    <div class="brand"><span class="mark"><svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#1d4ed8"/><circle cx="256" cy="256" r="158" fill="none" stroke="#fff" stroke-width="20"/><path d="M256 98v316M98 256h316" stroke="#fff" stroke-width="20"/><circle cx="340" cy="172" r="44" fill="#ff7a59"/></svg></span><b>cuadra</b></div>
    <div class="seg" role="group" aria-label="Sección">
      <button data-act="section" data-v="notas" aria-pressed="${U.section === 'notas'}">${ic('book')}Notas</button>
      <button data-act="section" data-v="tareas" aria-pressed="${U.section === 'tareas'}">${ic('check')}Tareas</button>
    </div>
    <nav class="tree" id="tree" aria-label="Vistas y listas">${treeHTML()}</nav>
    <div class="rail-foot"><button data-act="settings">${ic('sliders')}Ajustes</button></div>`;
  $('#tabbar').innerHTML = ['notas', 'tareas'].map(s => `<button data-act="section" data-v="${s}" aria-current="${U.section === s}">${ic(s === 'notas' ? 'book' : 'check')}${s === 'notas' ? 'Notas' : 'Tareas'}</button>`).join('');
  focusInline();
}
function focusInline() { const i = $('[data-inline]'); if (i) i.focus(); }

/* ---------- Vista: columna principal ---------- */
function renderMain() {
  const app = $('#app');
  app.dataset.section = U.section; app.dataset.method = S.settings.method; app.dataset.pane = U.pane;
  const sc = U.scope[U.section], title = scopeTitle(U.section, sc);
  const gear = `<button class="iconbtn only-m" data-act="settings" aria-label="Ajustes">${ic('sliders')}</button>`;
  if (U.section === 'tareas') {
    const showQuick = sc.k !== 'hechas';
    $('#main').innerHTML = `
      <div class="mhead">
        <button class="scopebtn" data-act="home" aria-label="Volver al menú">${ic('back')}<span>Menú</span></button>
        <div class="mtitle"><h1>${esc(title)}</h1><span class="sub" id="count"></span>${gear}</div>
        ${sc.k !== 'hechas' ? `<div class="seg mseg" role="group" aria-label="Método de organización">
          ${METHODS.map(([k, label, icon]) => `<button data-act="method" data-v="${k}" aria-pressed="${S.settings.method === k}" aria-label="${label}">${ic(icon)}<span class="lb">${label}</span></button>`).join('')}
        </div>` : ''}
      </div>
      ${showQuick ? `<div class="quick"><div class="quick-box">
          <input id="quick" type="text" autocomplete="off" value="${esc(U.quick)}" placeholder='Nueva tarea: "Entregar informe viernes 16h #Facultad p1"' aria-label="Nueva tarea">
          <button class="go" data-act="quickadd" aria-label="Agregar tarea">${ic('plus')}</button></div>
          <div class="chips" id="qchips"></div></div>` : ''}
      <div class="mbody" id="mbody"></div>`;
    updateChips();
  } else {
    $('#main').innerHTML = `
      <div class="mhead">
        <button class="scopebtn" data-act="home" aria-label="Volver al menú">${ic('back')}<span>Menú</span></button>
        <div class="mtitle"><h1>${esc(title)}</h1><span class="sub" id="count"></span><button class="btn small" data-act="newnote">${ic('plus')}Nota</button>${gear}</div>
        <label class="search">${ic('search')}<input id="nsearch" type="search" placeholder="Buscar en las notas" value="${esc(U.search)}" aria-label="Buscar en las notas"></label>
      </div>
      <div class="mbody" id="mbody"></div>`;
  }
  renderBody();
}
function metaHTML(t, compact) {
  const bits = [];
  if (t.due) {
    const n = diffDays(t.due), cls = n < 0 ? 'over' : n === 0 ? 'today' : '';
    bits.push(`<span class="m ${cls}">${ic('cal')}${fmtDate(t.due)}${t.time ? ' ' + t.time : ''}</span>`);
  }
  if (t.rep) bits.push(`<span class="m" title="${REP_LABEL[t.rep]}">${ic('repeat')}${compact ? '' : REP_LABEL[t.rep]}</span>`);
  if (!compact && U.scope.tareas.k !== 'lista') { const l = getList(t.list); if (l && l.id !== 'in') bits.push(`<span class="m">${esc(l.name)}</span>`); }
  if (!compact) t.labels.forEach(l => bits.push(`<span class="m">#${esc(l)}</span>`));
  if (t.subs.length) bits.push(`<span class="m">${ic('check')}${t.subs.filter(s => s.done).length}/${t.subs.length}</span>`);
  if (t.att.length) bits.push(`<span class="m">${ic('clip')}${t.att.length}</span>`);
  if (t.notes && !compact) bits.push(`<span class="m">${ic('note')}</span>`);
  if (t.q) bits.push(`<span class="m" title="Cuadrante fijado a mano">${ic('pin')}</span>`);
  return bits.length ? `<span class="tmeta">${bits.join('')}</span>` : '';
}
function taskRow(t) {
  return `<div class="trow ${U.sel.tareas === t.id ? 'sel' : ''} ${t.done ? 'done-row' : ''}" data-id="${t.id}">
    <button class="tick p${t.prio} ${t.done ? 'done' : ''}" data-act="toggle" data-id="${t.id}" aria-label="${t.done ? 'Marcar como pendiente' : 'Completar'}: ${esc(t.title)}">${ic('check')}</button>
    <button class="tmain" data-act="open" data-id="${t.id}"><span class="ttitle">${esc(t.title)}</span>${metaHTML(t, false)}
    ${t.done ? '' : `<span class="tmeta" style="margin-top:2px"><span class="m" title="${QN[quadOf(t)]}: ${QD[quadOf(t)]}"><span class="qd q${quadOf(t)}"></span>${QN[quadOf(t)]}</span></span>`}</button></div>`;
}
const METHODS = [['lista', 'Lista', 'list'], ['cuadrantes', 'Cuadrantes', 'grid'], ['tablero', 'Tablero', 'kanban'], ['calendario', 'Calendario', 'cal']];
const ST = { todo: 'Por hacer', doing: 'En curso', done: 'Hecho' };
const stOf = t => t.done ? 'done' : t.st === 'doing' ? 'doing' : 'todo';
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const dayLabel = k => { const d = new Date(k + 'T00:00:00'); return `${DIAS[(d.getDay() + 6) % 7]} ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()}`; };
function kanbanHTML(sc, tasks) {
  const by = { todo: [], doing: [], done: [] }; tasks.forEach(t => by[stOf(t)].push(t));
  const wk = Date.now() - 7 * 864e5;
  S.tasks.filter(t => t.done && (!t.doneAt || t.doneAt > wk) && (sc.k === 'lista' ? t.list === sc.id : sc.k === 'grupo' ? inGroup(t, sc.id) : sc.k === 'label' ? t.labels.includes(sc.id) : true))
    .sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 15).forEach(t => by.done.push(t));
  const col = k => `<section class="kcol" data-k="${k}" data-dk-target="st" data-dv="${k}" aria-label="${ST[k]}"><header><b>${ST[k]}</b><span>${by[k].length}</span></header>${by[k].map(qCard).join('') || '<div class="qempty">Arrastrá tareas acá</div>'}</section>`;
  return `<div class="kanban">${col('todo')}${col('doing')}${col('done')}</div>
    <p class="hint" style="padding:10px 4px">Arrastrá las tareas entre columnas, o cambiá el estado dentro de cada tarea. En «Hecho» se muestran las completadas en los últimos 7 días.</p>`;
}
const byTime = (a, b) => (a.time || '99:99').localeCompare(b.time || '99:99') || (a.prio - b.prio);
function calSwitch() {
  return `<div class="calseg" role="group" aria-label="Vista del calendario">${[['mes', 'Mes'], ['semana', 'Semana'], ['dia', 'Día']].map(([k, l]) => `<button data-act="calview" data-v="${k}" aria-pressed="${U.calView === k}">${l}</button>`).join('')}</div>`;
}
function calNavHTML(title, unit) {
  return `<div class="calnav"><button class="iconbtn" data-act="calnav" data-v="-1" aria-label="${unit} anterior">${ic('up')}</button><h2>${title}</h2><button class="iconbtn" data-act="calnav" data-v="1" aria-label="${unit} siguiente">${ic('chevron')}</button><button class="btn ghost small" data-act="caltoday">Hoy</button></div>`;
}
function calItem(t) {
  return `<button class="citem p${t.prio}" data-act="open" data-id="${t.id}"><span class="ct">${t.time || 'Todo el día'}</span><span class="cn">${esc(t.title)}</span></button>`;
}
function calWeekHTML(tasks) {
  const sel = parseISO(U.calSel), mon = addDays(sel, -((sel.getDay() + 6) % 7)), sun = addDays(mon, 6), td = iso(today());
  const by = {}; tasks.forEach(t => { if (t.due) (by[t.due] = by[t.due] || []).push(t); });
  const title = mon.getMonth() === sun.getMonth() ? `${mon.getDate()} – ${sun.getDate()} ${MESES[sun.getMonth()].slice(0, 3).toLowerCase()} ${sun.getFullYear()}` : `${mon.getDate()} ${MESES[mon.getMonth()].slice(0, 3).toLowerCase()} – ${sun.getDate()} ${MESES[sun.getMonth()].slice(0, 3).toLowerCase()} ${sun.getFullYear()}`;
  let h = '';
  for (let i = 0; i < 7; i++) {
    const d = addDays(mon, i), k = iso(d), ts = (by[k] || []).slice().sort(byTime);
    h += `<section class="wday ${ts.length ? '' : 'none'} ${k === td ? 'today' : ''} ${k === U.calSel ? 'sel' : ''}">
      <button class="whead" data-act="calopen" data-d="${k}" aria-label="Ver ${dayLabel(k)} en vista diaria"><b>${DIAS[i]}</b><span class="dn">${d.getDate()}</span><small>${ts.length ? ts.length + (ts.length === 1 ? ' tarea' : ' tareas') : ''}</small></button>
      <div class="wlist">${ts.map(calItem).join('') || '<span class="wnone">Sin tareas</span>'}</div></section>`;
  }
  return { title, html: `<div class="weekv">${h}</div>` };
}
function calDayHTML(tasks) {
  const k = U.calSel, ts = tasks.filter(t => t.due === k).sort(byTime), allday = ts.filter(t => !t.time), timed = ts.filter(t => t.time);
  const hours = timed.map(t => +t.time.slice(0, 2)), from = Math.min(7, ...hours), to = Math.max(21, ...hours);
  let rows = '';
  for (let hr = from; hr <= to; hr++) {
    const here = timed.filter(t => +t.time.slice(0, 2) === hr);
    rows += `<div class="hrow"><span class="hl">${pad(hr)}:00</span><div class="hc">${here.map(calItem).join('')}</div></div>`;
  }
  return { title: dayLabel(k), html: `<div class="dayv">
    ${allday.length ? `<div class="allday"><span class="hl">Sin hora</span><div class="hc">${allday.map(calItem).join('')}</div></div>` : ''}
    ${ts.length ? '' : '<p class="hint" style="padding:2px 4px 10px">Sin tareas este día. Lo que escribas arriba se agenda acá; agregale una hora (por ejemplo «16h») para ubicarla en el horario.</p>'}
    <div class="hours">${rows}</div></div>` };
}
function calHTML(tasks) {
  const undated = tasks.filter(t => !t.due);
  const tail = undated.length ? `<div class="group">Sin fecha · ${undated.length}</div>` + undated.map(taskRow).join('') : '';
  if (U.calView === 'semana' || U.calView === 'dia') {
    const v = U.calView === 'semana' ? calWeekHTML(tasks) : calDayHTML(tasks);
    return `<div class="cal">${calSwitch()}${calNavHTML(v.title, U.calView === 'semana' ? 'Semana' : 'Día')}${v.html}</div>${tail}`;
  }
  const { y, m } = U.cal, off = (new Date(y, m, 1).getDay() + 6) % 7, dim = new Date(y, m + 1, 0).getDate();
  const cells = Math.ceil((off + dim) / 7) * 7, by = {}, td = iso(today());
  tasks.forEach(t => { if (t.due) (by[t.due] = by[t.due] || []).push(t); });
  let g = '';
  for (let i = 0; i < cells; i++) {
    const d = new Date(y, m, 1 - off + i), k = iso(d), ts = by[k] || [];
    g += `<div class="cday ${d.getMonth() !== m ? 'out' : ''} ${k === td ? 'today' : ''} ${k === U.calSel ? 'sel' : ''}" data-act="calday" data-d="${k}" role="button" tabindex="0" aria-label="${dayLabel(k)}: ${ts.length} ${ts.length === 1 ? 'tarea' : 'tareas'}">
      <span class="dn">${d.getDate()}</span>
      <span class="cchips">${ts.slice(0, 3).map(t => `<button class="cchip p${t.prio}" data-act="open" data-id="${t.id}">${esc(t.title)}</button>`).join('')}${ts.length > 3 ? `<span class="cmore">+${ts.length - 3} más</span>` : ''}</span>
      ${ts.length ? `<span class="cdots">${ts.slice(0, 4).map(t => `<i class="p${t.prio}"></i>`).join('')}</span>` : ''}</div>`;
  }
  const day = (by[U.calSel] || []).slice().sort(byTime);
  return `<div class="cal">${calSwitch()}
    ${calNavHTML(MESES[m] + ' ' + y, 'Mes')}
    <div class="cgrid head">${DIAS.map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cgrid">${g}</div></div>
    <div class="group">${dayLabel(U.calSel)} · ${day.length}</div>
    ${day.length ? day.map(taskRow).join('') : '<p class="hint" style="padding:4px 4px 10px">Sin tareas este día. Lo que escribas arriba sin fecha se agenda en este día.</p>'}
    ${tail}`;
}
function setState(id, st) {
  const t = getTask(id); if (!t || stOf(t) === st) return;
  if (st === 'done') { t.st = null; if (t.rep) { toggleTask(id); return; } t.done = true; t.doneAt = Date.now(); doneFx(); }
  else { t.done = false; t.doneAt = null; t.st = st === 'doing' ? 'doing' : null; }
  save(); renderRail(); renderBody(); if (U.sel.tareas === id) renderDetail();
}
function qCard(t) {
  const kb = S.settings.method === 'tablero';
  return `<div class="qcard p${t.prio} ${t.done ? 'doneq' : ''}" data-id="${t.id}" data-dk="${kb ? 'st' : 'q'}">
    <span class="grip" data-grip="${t.id}" role="button" aria-label="Arrastrar para mover" title="Arrastrar para mover">${ic('grip')}</span>
    <button class="qmain" data-act="open" data-id="${t.id}"><span class="qt">${esc(t.title)}</span>${metaHTML(t, true)}</button></div>`;
}
function boardHTML(tasks) {
  const by = { 1: [], 2: [], 3: [], 4: [] }; tasks.forEach(t => by[quadOf(t)].push(t));
  const quad = q => `<section class="quad" data-q="${q}" data-dk-target="q" data-dv="${q}" aria-label="${QN[q]}: ${QD[q]}"><header><b>${QN[q]}</b><span>${by[q].length}</span></header>${by[q].map(qCard).join('') || '<div class="qempty">Arrastrá tareas acá</div>'}</section>`;
  return `<div class="board"><div></div><div class="axis">Urgente</div><div class="axis">No urgente</div>
    <div class="axis v">Importante</div>${quad(1)}${quad(2)}<div class="axis v">No importante</div>${quad(3)}${quad(4)}</div>
    <p class="hint" style="padding:10px 4px">Urgente: vence en 2 días o menos. Importante: prioridad P1 o P2. Al arrastrar una tarea queda fijada en ese cuadrante.</p>`;
}
function renderBody() {
  const body = $('#mbody'); if (!body) return;
  const y = body.scrollTop;
  if (U.section === 'tareas') {
    const sc = U.scope.tareas, tasks = tasksFor(sc);
    const c = $('#count'); if (c) c.textContent = `${tasks.length} ${tasks.length === 1 ? 'tarea' : 'tareas'}`;
    if (sc.k === 'hechas') body.innerHTML = tasks.length ? tasks.map(taskRow).join('') : '<div class="empty"><b>Nada completado todavía</b>Las tareas que completes aparecen acá.</div>';
    else if (S.settings.method === 'cuadrantes') body.innerHTML = boardHTML(tasks);
    else if (S.settings.method === 'tablero') body.innerHTML = kanbanHTML(sc, tasks);
    else if (S.settings.method === 'calendario') body.innerHTML = calHTML(tasks);
    else {
      let h = '';
      if (!tasks.length) h = '<div class="empty"><b>Todo al día</b>Escribí una tarea arriba para empezar.</div>';
      else if (sc.k === 'dia') {
        const late = tasks.filter(t => diffDays(t.due) < 0), now = tasks.filter(t => diffDays(t.due) === 0);
        const lateH = late.length ? `<div class="group red">Atrasadas · ${late.length}</div>` + late.map(taskRow).join('') : '';
        const nowH = now.length ? `<div class="group">Hoy · ${now.length}</div>` + now.slice().sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99')).map(taskRow).join('') : '';
        h += S.settings.lateFirst ? lateH + nowH : nowH + lateH;
      } else if (sc.k === 'prox') {
        let last = '';
        tasks.forEach(t => { if (t.due !== last) { last = t.due; h += `<div class="group">${fmtDate(t.due)}</div>`; } h += taskRow(t); });
      } else h = tasks.map(taskRow).join('');
      const done = S.tasks.filter(t => t.done && (sc.k === 'todas' || (sc.k === 'lista' && t.list === sc.id) || (sc.k === 'grupo' && inGroup(t, sc.id))));
      if (done.length && ['todas', 'lista', 'grupo'].includes(sc.k)) h += `<div class="collapse">Completadas · ${done.length}</div>` + done.slice(0, 5).map(taskRow).join('');
      body.innerHTML = h;
    }
  } else {
    const notes = notesFor();
    const c = $('#count'); if (c) c.textContent = `${notes.length} ${notes.length === 1 ? 'nota' : 'notas'}`;
    body.innerHTML = notes.length ? notes.map(noteItem).join('') : `<div class="empty"><b>${U.search ? 'Sin resultados' : 'Sin notas acá'}</b>${U.search ? 'Probá con otra palabra.' : 'Creá una con el botón Nota.'}</div>`;
  }
  body.scrollTop = y;
}

/* ---------- Notas ---------- */
const plain = html => (new DOMParser().parseFromString((html || '').replace(/<\/(p|div|li|h[1-6]|ul|ol)>|<br\s*\/?>/gi, ' $&'), 'text/html').body.textContent || '').replace(/\u200b/g, ' ').replace(/\s+/g, ' ').trim();
function notesFor() {
  const sc = U.scope.notas; let r = S.notes.slice();
  if (sc.k === 'nb') r = r.filter(n => n.nb === sc.id);
  else if (sc.k === 'folder') { const ids = S.notebooks.filter(b => b.folder === sc.id).map(b => b.id); r = r.filter(n => ids.includes(n.nb)); }
  else if (sc.k === 'tag') r = r.filter(n => n.tags.includes(sc.id));
  const q = norm(U.search.trim());
  if (q) r = r.filter(n => norm(n.title + ' ' + plain(n.html) + ' ' + n.tags.join(' ')).includes(q));
  const o = S.settings.noteSort || 'updated';
  return r.sort(o === 'title' ? (a, b) => (a.title || '').localeCompare(b.title || '', 'es') : o === 'created' ? (a, b) => (b.created || b.updated) - (a.created || a.updated) : (a, b) => b.updated - a.updated);
}
function noteItem(n) {
  const m = /<img[^>]+src="([^"]+)"/.exec(n.html || '');
  const nb = getNb(n.nb);
  return `<button class="nitem ${U.sel.notas === n.id ? 'sel' : ''}" data-act="opennote" data-id="${n.id}"><span class="nrow">
    <div><span class="nt">${esc(n.title || 'Sin título')}</span><span class="ns">${esc(plain(n.html)) || 'Nota vacía'}</span>
    <span class="nm"><span>${fmtStamp(n.updated)}</span>${U.scope.notas.k !== 'nb' && nb ? `<span>· ${esc(nb.name)}</span>` : ''}${n.tags.map(g => `<span class="chip">${esc(g)}</span>`).join('')}</span></div>
    ${m ? `<img src="${m[1]}" alt="">` : ''}</span></button>`;
}

/* ---------- Detalle ---------- */
function emptyDetail(msg, sub) {
  return `<div class="dtop"><button class="iconbtn back" data-act="back" aria-label="Volver">${ic('back')}</button></div>
  <div class="dempty"><div><div class="mark"><svg viewBox="0 0 512 512" aria-hidden="true"><rect width="512" height="512" rx="112" fill="#1d4ed8"/><circle cx="256" cy="256" r="158" fill="none" stroke="#fff" stroke-width="20"/><path d="M256 98v316M98 256h316" stroke="#fff" stroke-width="20"/><circle cx="340" cy="172" r="44" fill="#ff7a59"/></svg></div><b>${msg}</b>${sub}</div></div>`;
}
function listOpts(sel) {
  const o = l => `<option value="${l.id}" ${l.id === sel ? 'selected' : ''}>${esc(l.name)}</option>`;
  const loose = S.lists.filter(l => !l.g || !getLg(l.g));
  return loose.map(o).join('') + S.lgroups.map(g => { const ls = S.lists.filter(l => l.g === g.id); return ls.length ? `<optgroup label="${esc(g.name)}">${ls.map(o).join('')}</optgroup>` : ''; }).join('');
}
function renderDetail() {
  const el = $('#detail');
  $('#app').dataset.pane = U.pane;
  if (U.section === 'notas') {
    const n = getNote(U.sel.notas);
    if (!n) { el.innerHTML = emptyDetail('Elegí una nota', 'o creá una nueva con el botón Nota.'); return; }
    el.innerHTML = `
      <div class="dtop"><button class="iconbtn back" data-act="back" aria-label="Volver a la lista">${ic('back')}</button>
        <select id="n-nb" aria-label="Cuaderno">${S.notebooks.map(b => `<option value="${b.id}" ${b.id === n.nb ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
        <span class="sp"></span><button class="iconbtn" data-act="sharenote" aria-label="Compartir nota" title="Compartir">${ic('share')}</button><button class="iconbtn" data-act="delnote" aria-label="Eliminar nota">${ic('trash')}</button><button class="iconbtn closedt" data-act="closedetail" aria-label="Cerrar nota" title="Cerrar (Esc)">${ic('x')}</button></div>
      <div class="dwrap">
        <input class="dtitle" id="n-title" value="${esc(n.title)}" placeholder="Título de la nota" aria-label="Título">
        <div class="dmeta" id="n-meta">Editada ${fmtStamp(n.updated).toLowerCase()}</div>
        <div class="toolbar" role="toolbar" aria-label="Formato">
          <button data-fmt="bold" aria-label="Negrita"><b>B</b></button>
          <button data-fmt="italic" aria-label="Cursiva"><i>I</i></button>
          <button data-fmt="h" aria-label="Subtítulo">T</button>
          <button data-fmt="ul" aria-label="Lista con viñetas">${ic('list')}</button>
          <button data-fmt="check" aria-label="Lista de tareas">${ic('check')}</button>
          <button data-fmt="img" aria-label="Insertar imagen">${ic('image')}</button>
        </div>
        <div class="editor" id="n-body" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Contenido de la nota" data-ph="Escribí acá. Podés sumar listas, tildes e imágenes.">${n.html}</div>
        <div class="tagsrow" id="n-tags"></div>
      </div>`;
    renderNoteTags();
    $$('#n-body .cl').forEach(c => c.classList.toggle('on', !!c.querySelector('input:checked')));
    return;
  }
  const t = getTask(U.sel.tareas);
  if (!t) { el.innerHTML = emptyDetail('Elegí una tarea', 'Cada tarea guarda notas, subtareas, imágenes y videos.'); return; }
  const q = quadOf(t);
  el.innerHTML = `
    <div class="dtop"><button class="iconbtn back" data-act="back" aria-label="Volver a la lista">${ic('back')}</button>
      <button class="tick p${t.prio} ${t.done ? 'done' : ''}" style="margin:0" data-act="toggle" data-id="${t.id}" aria-label="${t.done ? 'Marcar como pendiente' : 'Completar tarea'}">${ic('check')}</button>
      <select id="t-list" aria-label="Lista">${listOpts(t.list)}</select>
      <span class="sp"></span><button class="iconbtn" data-act="deltask" aria-label="Eliminar tarea">${ic('trash')}</button><button class="iconbtn closedt" data-act="closedetail" aria-label="Cerrar tarea" title="Cerrar (Esc)">${ic('x')}</button></div>
    <div class="dwrap">
      <input class="dtitle" id="t-title" value="${esc(t.title)}" placeholder="Título de la tarea" aria-label="Título">
      <div class="dsec"><h3>Notas</h3><textarea class="tnotes" id="t-notes" placeholder="Anotá detalles, links o ideas de esta tarea" aria-label="Notas de la tarea">${esc(t.notes)}</textarea></div>
      <div class="dsec"><h3>Subtareas</h3>
        ${t.subs.map(s => `<div class="subrow ${s.done ? 'done' : ''}"><button class="tick p4 ${s.done ? 'done' : ''}" data-act="subtoggle" data-id="${s.id}" aria-label="Completar subtarea">${ic('check')}</button>
          <input type="text" data-sub="${s.id}" value="${esc(s.t)}" aria-label="Subtarea"><button class="iconbtn" data-act="subdel" data-id="${s.id}" aria-label="Quitar subtarea" style="width:30px;height:30px">${ic('x')}</button></div>`).join('')}
        <div class="subrow">${ic('plus')}<input type="text" id="sub-new" placeholder="Agregar subtarea" aria-label="Nueva subtarea"></div></div>
      <div class="dsec"><h3>Organización</h3><div class="fields">
        <div class="field"><label for="t-date">Fecha</label><input type="date" id="t-date" value="${t.due || ''}"></div>
        <div class="field"><label for="t-time">Hora</label><input type="time" id="t-time" value="${t.time || ''}"></div>
        <div class="field"><label for="t-rep">Repetir</label><select id="t-rep"><option value="">No se repite</option>${Object.entries(REP_LABEL).map(([k, v]) => `<option value="${k}" ${t.rep === k ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
        <div class="field"><label for="t-labels">Etiquetas (separadas por coma)</label><input type="text" id="t-labels" value="${esc(t.labels.join(', '))}"></div>
        <div class="field wide"><span class="lbl">Prioridad</span><div class="prio" role="group" aria-label="Prioridad">${[1, 2, 3, 4].map(p => `<button class="p${p}" data-act="prio" data-v="${p}" aria-pressed="${t.prio === p}">P${p}</button>`).join('')}</div></div>
        <div class="field wide"><span class="lbl">Estado</span><div class="qpick st3" role="group" aria-label="Estado">
          ${['todo', 'doing', 'done'].map(k => `<button data-act="stpick" data-v="${k}" aria-pressed="${stOf(t) === k}">${ST[k]}</button>`).join('')}</div></div>
        <div class="field wide"><span class="lbl">Cuadrante</span><div class="qpick" role="group" aria-label="Cuadrante">
          <button data-act="qpick" data-v="0" aria-pressed="${!t.q}">Auto</button>
          ${[1, 2, 3, 4].map(k => `<button data-act="qpick" data-v="${k}" aria-pressed="${t.q === k}"><span class="qd q${k}"></span>${k}</button>`).join('')}</div>
          <div class="qnote">${t.q ? `Fijado a mano en «${QN[t.q]}».` : `Automático: ${QN[q]} (${QD[q].toLowerCase()}).`}</div></div>
      </div></div>
      <div class="dsec"><h3>Imágenes y videos</h3><div class="atts">
        ${t.att.map(a => `<div class="att">${a.type === 'vid' ? `<video data-att="${a.id}" controls preload="metadata"></video><span class="tag">Video</span>` : `<img data-att="${a.id}" alt="${esc(a.name)}">`}
          <button class="rm" data-act="rmatt" data-id="${a.id}" aria-label="Quitar adjunto">${ic('x')}</button></div>`).join('')}
        <button class="addatt" data-act="addatt">${ic('image')}Agregar</button></div></div>
    </div>`;
  hydrateAtts();
}
function renderNoteTags() {
  const n = getNote(U.sel.notas), box = $('#n-tags'); if (!n || !box) return;
  box.innerHTML = n.tags.map(g => `<span class="chip">${ic('tag')}${esc(g)}<button data-act="tagrm" data-v="${esc(g)}" aria-label="Quitar etiqueta ${esc(g)}">${ic('x')}</button></span>`).join('') +
    `<input id="n-tagnew" placeholder="+ etiqueta" aria-label="Agregar etiqueta">`;
}

/* ---------- Render general ---------- */
function render() { renderRail(); renderMain(); renderDetail(); }

/* ---------- Aviso, hojas y ajustes ---------- */
function toast(msg, label, fn, ms, onExpire) {
  const r = $('#toast-root');
  if (toast.expire) { const x = toast.expire; toast.expire = null; x(); }
  r.innerHTML = `<div class="toast" role="status"><span>${esc(msg)}</span>${label ? `<button id="toast-act">${esc(label)}</button>` : ''}</div>`;
  if (label) $('#toast-act').onclick = () => { toast.expire = null; clearTimeout(toast.t); fn(); r.innerHTML = ''; };
  toast.expire = onExpire || null;
  clearTimeout(toast.t); toast.t = setTimeout(() => { r.innerHTML = ''; if (toast.expire) { const x = toast.expire; toast.expire = null; x(); } }, ms || 5500);
}
/* ---------- Sonido al completar ---------- */
let actx;
function doneFx() {
  if (S.settings.sound === false) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      if (navigator.audioSession) navigator.audioSession.type = 'ambient'; // iPhone: no corta la música y respeta el modo silencio
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.01;
      [[880, 0], [1318.5, 0.075]].forEach(([f, d]) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.16, t0 + d + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.34);
        o.connect(g); g.connect(actx.destination); o.start(t0 + d); o.stop(t0 + d + 0.36);
      });
    }
  } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
}

/* ---------- Compartir nota ---------- */
function htmlToText(html) {
  const root = document.createElement('div'); root.innerHTML = html || '';
  let out = '';
  const nl = () => { if (out && !out.endsWith('\n')) out += '\n'; };
  const walk = el => {
    for (const c of el.childNodes) {
      if (c.nodeType === 3) { out += c.textContent.replace(/\u200b/g, ''); continue; }
      if (c.nodeType !== 1) continue;
      const tag = c.tagName;
      if (tag === 'BR') { out += '\n'; continue; }
      if (tag === 'IMG' || tag === 'INPUT') continue;
      const block = /^(DIV|P|H\d|LI|UL|OL|BLOCKQUOTE)$/.test(tag);
      if (block) nl();
      if (tag === 'H3' && out) out += '\n';
      if (c.classList.contains('cl')) { const i = c.querySelector('input'); out += (c.classList.contains('on') || (i && i.hasAttribute('checked')) ? '☑ ' : '☐ '); }
      else if (tag === 'LI') out += '• ';
      walk(c);
      if (block) nl();
    }
  };
  walk(root);
  return out.split('\n').map(l => l.replace(/\s+$/, '')).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
function noteForShare() {
  const n = getNote(U.sel.notas); if (!n) return null;
  const ed = $('#n-body'), ti = $('#n-title');
  const html = ed ? ed.innerHTML : n.html, title = ((ti ? ti.value : n.title) || '').trim() || 'Nota sin título';
  const body = htmlToText(html);
  return { title, html, text: body ? title + '\n\n' + body : title, file: (title.replace(/[\\/:*?"<>|\n\r]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Nota') + '.txt' };
}
function canShareFiles() {
  try { return !!(navigator.canShare && navigator.canShare({ files: [new File(['x'], 'nota.txt', { type: 'text/plain' })] })); } catch (e) { return false; }
}
function shareSheet() {
  const d = noteForShare(); if (!d) return;
  const files = canShareFiles(), img = /<img/i.test(d.html);
  sheet('Compartir nota', `
    ${navigator.share ? `<button class="opt" data-act="share" data-v="text">${ic('share')}<span><b>Enviar</b><small>Abre el menú de tu dispositivo: WhatsApp, mail, Drive y más.</small></span></button>` : ''}
    <button class="opt" data-act="share" data-v="file">${ic('note')}<span><b>${files ? 'Enviar como archivo' : 'Descargar como archivo'}</b><small>${files ? 'Un archivo de texto (.txt) para guardar en Drive o mandar a quien quieras.' : 'Baja un archivo de texto (.txt) que podés subir a Drive o adjuntar en un mail.'}</small></span></button>
    <button class="opt" data-act="share" data-v="copy">${ic('copy')}<span><b>Copiar texto</b><small>Para pegarlo donde quieras.</small></span></button>
    ${img ? '<p class="hint" style="padding:2px 0 0">Se comparte el texto de la nota. Las imágenes no se incluyen.</p>' : ''}`);
}
async function shareNote(kind) {
  const d = noteForShare(); if (!d) return;
  try {
    if (kind === 'text') { await navigator.share({ title: d.title, text: d.text }); closeSheet(); return; }
    if (kind === 'file') {
      const f = new File([d.text], d.file, { type: 'text/plain' });
      if (canShareFiles()) { await navigator.share({ files: [f], title: d.title }); closeSheet(); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = d.file.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); // sin tildes: algunos navegadores ignoran nombres con acentos
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      closeSheet(); toast('Nota descargada.'); return;
    }
    if (kind === 'copy') {
      if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(d.text);
      else { const ta = document.createElement('textarea'); ta.value = d.text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); }
      closeSheet(); toast('Texto copiado.');
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return;
    toast(kind === 'copy' ? 'No se pudo copiar el texto.' : 'No se pudo compartir. Probá con «Copiar texto».');
  }
}

function sheet(title, inner) {
  $('#overlay').innerHTML = `<div class="scrim" data-act="closesheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <h2>${esc(title)}<button class="iconbtn" data-act="closesheet" aria-label="Cerrar">${ic('x')}</button></h2>${inner}</div></div>`;
}
function closeSheet() { $('#overlay').innerHTML = ''; }
function settingsSheet() {
  const th = S.settings.theme || 'auto';
  const theme = `
    <h3 style="font-size:14px;margin:4px 0 8px">Apariencia</h3>
    <div class="themes">
      <button class="opt" data-act="theme" data-v="light" aria-pressed="${th === 'light'}">${ic('sun')}<b>Claro</b></button>
      <button class="opt" data-act="theme" data-v="dark" aria-pressed="${th === 'dark'}">${ic('moon')}<b>Oscuro</b></button>
      <button class="opt" data-act="theme" data-v="auto" aria-pressed="${th === 'auto'}">${ic('sliders')}<b>Automático</b></button>
    </div>
    <p class="hint" style="padding:0 0 4px">Automático sigue el modo de tu dispositivo.</p>`;
  const data = `
    <h3 style="font-size:14px;margin:18px 0 6px">Datos</h3>
    <p class="hint" style="padding:0 0 10px">Este prototipo guarda todo solo en este navegador: si borrás los datos del sitio, se pierde. Descargá una copia de vez en cuando.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn ghost" data-act="export">Descargar copia (.json)</button>
      <button class="btn ghost" data-act="import">Restaurar copia</button>
      <button class="btn ghost" data-act="resetdemo">Restablecer datos de ejemplo</button>
    </div>
    <div class="wipe">${U.wipeAsk ? `
      <p><b>¿Borrar todo y empezar de cero?</b> Se borran todas tus notas, tareas, carpetas, cuadernos y listas de este dispositivo. Si querés guardarlas, descargá antes una copia.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn danger-fill" data-act="wipe">Sí, borrar todo</button><button class="btn ghost" data-act="wipecancel">Cancelar</button></div>` : `
      <button class="btn ghost danger" data-act="wipeask">${ic('trash')}Empezar de cero</button>
      <p class="hint" style="padding:6px 0 0">Borra todo lo de este dispositivo y deja la app vacía.</p>`}
    </div>`;
  if (U.section === 'notas') {
    const o = S.settings.noteSort || 'updated';
    sheet('Ajustes de notas', theme + `
      <h3 style="font-size:14px;margin:18px 0 8px">Ordenar notas por</h3>
      <button class="opt" data-act="notesort" data-v="updated" aria-pressed="${o === 'updated'}">${ic('cal')}<span><b>Última modificación</b><small>Las notas que tocaste hace poco arriba.</small></span></button>
      <button class="opt" data-act="notesort" data-v="created" aria-pressed="${o === 'created'}">${ic('cal')}<span><b>Fecha de creación</b><small>Las más nuevas primero.</small></span></button>
      <button class="opt" data-act="notesort" data-v="title" aria-pressed="${o === 'title'}">${ic('list')}<span><b>Título (A–Z)</b><small>Orden alfabético.</small></span></button>` + data);
    return;
  }
  const m = S.settings.method;
  sheet('Ajustes de tareas', theme + `
    <h3 style="font-size:14px;margin:18px 0 8px">Método para organizar tareas</h3>
    <button class="opt" data-act="method" data-v="lista" aria-pressed="${m === 'lista'}">${ic('list')}<span><b>Lista</b><small>Tareas ordenadas por fecha y prioridad, como en una lista de pendientes.</small></span></button>
    <button class="opt" data-act="method" data-v="cuadrantes" aria-pressed="${m === 'cuadrantes'}">${ic('grid')}<span><b>Cuadrantes</b><small>Matriz de Eisenhower: urgente e importante, con arrastre entre cuadrantes.</small></span></button>
    <button class="opt" data-act="method" data-v="tablero" aria-pressed="${m === 'tablero'}">${ic('kanban')}<span><b>Tablero</b><small>Columnas por estado: Por hacer, En curso y Hecho, con arrastre.</small></span></button>
    <button class="opt" data-act="method" data-v="calendario" aria-pressed="${m === 'calendario'}">${ic('cal')}<span><b>Calendario</b><small>Vista de mes, semana o día: tocá un día para ver y agendar sus tareas por hora.</small></span></button>
    <h3 style="font-size:14px;margin:18px 0 8px">En «Mi día», las atrasadas van</h3>
    <div class="themes" style="grid-template-columns:repeat(2,1fr)">
      <button class="opt" data-act="latepos" data-v="" aria-pressed="${!S.settings.lateFirst}"><b>Abajo</b></button>
      <button class="opt" data-act="latepos" data-v="1" aria-pressed="${!!S.settings.lateFirst}"><b>Arriba</b></button>
    </div>
    <p class="hint" style="padding:0 0 4px">Las de hoy primero y las atrasadas después, o al revés.</p>
    <h3 style="font-size:14px;margin:18px 0 8px">Sonido al completar una tarea</h3>
    <div class="themes" style="grid-template-columns:repeat(2,1fr)">
      <button class="opt" data-act="sound" data-v="1" aria-pressed="${S.settings.sound !== false}"><b>Con sonido</b></button>
      <button class="opt" data-act="sound" data-v="" aria-pressed="${S.settings.sound === false}"><b>Sin sonido</b></button>
    </div>
    <p class="hint" style="padding:0 0 4px">Un «plin» corto al tildar una tarea o subtarea. En el celu también vibra.</p>` + data);
}

/* ---------- Edición de notas ---------- */
let noteT;
function saveNote() {
  clearTimeout(noteT);
  noteT = setTimeout(() => {
    const n = getNote(U.sel.notas), ed = $('#n-body'); if (!n || !ed) return;
    n.html = ed.innerHTML; n.title = ($('#n-title') || {}).value || ''; n.updated = Date.now();
    save(); renderBody(); renderRail();
    const mt = $('#n-meta'); if (mt) mt.textContent = 'Editada ' + fmtStamp(n.updated).toLowerCase();
  }, 250);
}
function makeCl(text) {
  const d = document.createElement('div'); d.className = 'cl';
  d.innerHTML = '<input type="checkbox" contenteditable="false"><span></span>';
  d.lastChild.textContent = text || '\u200b'; return d;
}
function setCaret(node, off) {
  const r = document.createRange(); r.setStart(node, off); r.collapse(true);
  const s = getSelection(); s.removeAllRanges(); s.addRange(r);
}
function restoreRange() {
  const ed = $('#n-body'); if (!ed) return null;
  ed.focus(); const s = getSelection();
  if (U.range && ed.contains(U.range.commonAncestorContainer)) { s.removeAllRanges(); s.addRange(U.range); }
  else { const r = document.createRange(); r.selectNodeContents(ed); r.collapse(false); s.removeAllRanges(); s.addRange(r); }
  return s;
}
function topBlock(node, ed) { let b = node; while (b && b.parentNode !== ed) b = b.parentNode; return b; }
function insertChecklist() {
  const ed = $('#n-body'), s = restoreRange(); if (!s) return;
  const blk = topBlock(s.anchorNode, ed), cl = makeCl();
  if (blk && blk.nodeType === 1 && !blk.textContent.replace(/\u200b/g, '').trim() && !blk.querySelector('img')) blk.replaceWith(cl);
  else if (blk) blk.after(cl); else ed.appendChild(cl);
  setCaret(cl.lastChild.firstChild, 1); saveNote();
}
function fmt(kind) {
  const ed = $('#n-body'); if (!ed) return;
  if (kind === 'img') { restoreRange(); $('#file-img').value = ''; $('#file-img').click(); return; }
  if (kind === 'check') { insertChecklist(); return; }
  restoreRange();
  if (kind === 'bold') document.execCommand('bold');
  else if (kind === 'italic') document.execCommand('italic');
  else if (kind === 'ul') document.execCommand('insertUnorderedList');
  else if (kind === 'h') { const s = getSelection(), b = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode); document.execCommand('formatBlock', false, b && b.closest && b.closest('h3') ? 'div' : 'h3'); }
  saveNote();
}

/* ---------- Arrastre entre cuadrantes ---------- */
function startDrag(e, id) {
  e.preventDefault();
  const card = e.target.closest('.qcard'); if (!card) return;
  const dk = card.dataset.dk || 'q', sel = `[data-dk-target="${dk}"]`;
  const rect = card.getBoundingClientRect(), ghost = card.cloneNode(true);
  ghost.classList.add('ghost'); ghost.style.width = rect.width + 'px'; document.body.appendChild(ghost);
  card.classList.add('dragging');
  const ox = e.clientX - rect.left, oy = e.clientY - rect.top;
  const place = ev => {
    ghost.style.transform = `translate(${ev.clientX - ox}px,${ev.clientY - oy}px)`;
    const el = document.elementFromPoint(ev.clientX, ev.clientY), qd = el && el.closest(sel);
    $$(sel).forEach(x => x.classList.toggle('over', x === qd));
    return qd;
  };
  place(e);
  const move = ev => place(ev);
  const end = ev => {
    window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', cancel);
    const qd = ev.type === 'pointerup' ? place(ev) : null;
    ghost.remove(); card.classList.remove('dragging'); $$(sel).forEach(x => x.classList.remove('over'));
    if (qd) { if (dk === 'st') setState(id, qd.dataset.dv); else setQuadrant(id, +qd.dataset.dv); }
  };
  const cancel = ev => end(ev);
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', end); window.addEventListener('pointercancel', cancel);
}

/* ---------- Eventos ---------- */
function updateChips() {
  const box = $('#qchips'), inp = $('#quick'); if (!box || !inp) return;
  U.quick = inp.value;
  if (!inp.value.trim()) { box.innerHTML = '<span class="hint">Probá: «Llamar al contador mañana a las 10h #Trabajo p2» o «Regar plantas todos los lunes».</span>'; return; }
  const p = parseQuick(inp.value), c = [];
  if (p.due) { const n = diffDays(p.due); c.push(`<span class="chip ${n < 0 ? 'over' : 'date'}">${ic('cal')}${fmtDate(p.due)}${p.time ? ' ' + p.time : ''}</span>`); }
  else if (p.time) c.push(`<span class="chip date">${p.time}</span>`);
  if (p.rep) c.push(`<span class="chip">${ic('repeat')}${REP_LABEL[p.rep]}</span>`);
  if (p.prio) c.push(`<span class="chip pr${p.prio}">P${p.prio}</span>`);
  if (p.listName) c.push(`<span class="chip">${esc(p.listName)}</span>`);
  p.labels.forEach(l => c.push(`<span class="chip">#${esc(l)}</span>`));
  box.innerHTML = c.join('') || '<span class="hint">Se agrega como tarea sin fecha.</span>';
}
function commitInline(kind, value) {
  const name = value.trim(); U.adding = null; const chosen = U.nbFolder; U.nbFolder = null;
  if (name) {
    if (kind === 'folder') S.folders.push({ id: uid(), name, open: true });
    else if (kind === 'notebook') {
      const folder = (chosen != null ? chosen : ctxFolder()) || null;
      S.notebooks.push({ id: uid(), folder, name });
    } else if (kind === 'list') {
      const sc = U.scope.tareas, g = sc.k === 'grupo' ? sc.id : sc.k === 'lista' ? ((getList(sc.id) || {}).g || null) : null;
      S.lists.push({ id: uid(), name, g, c: ['var(--q1)', 'var(--q2)', 'var(--q3)', 'var(--cobalt)'][S.lists.length % 4] });
    } else if (kind === 'lgroup') S.lgroups.push({ id: uid(), name, open: true });
    save();
  }
  renderRail();
}
function emptyData() {
  return { v: 1, settings: S.settings, folders: [], notebooks: [{ id: uid(), folder: null, name: 'Mis notas' }], notes: [], lists: [{ id: 'in', name: 'Entrada', c: 'var(--ink3)' }], lgroups: [], tasks: [] };
}
function wipeAll() {
  const snap = JSON.stringify(S), atts = S.tasks.flatMap(t => (t.att || []).map(a => a.id));
  S = emptyData(); U.wipeAsk = false; U.org = false; U.renaming = null;
  U.sel = { tareas: null, notas: null }; U.scope = { tareas: { k: 'todas' }, notas: { k: 'all' } }; U.pane = isMobile() ? 'home' : 'list';
  save(); closeSheet(); render();
  toast('Listo: la app quedó vacía.', 'Deshacer', () => { S = JSON.parse(snap); save(); render(); }, 10000, () => { atts.forEach(id => DB.del(id)); });
}
function go(section, scope) {
  if (section) U.section = section;
  if (scope) U.scope[U.section] = scope;
  U.pane = (section && !scope && isMobile()) ? 'home' : 'list'; U.search = ''; closeSheet(); render();
}

document.addEventListener('mousedown', e => { if (e.target.closest('.toolbar button')) e.preventDefault(); });
document.addEventListener('selectionchange', () => {
  const s = getSelection(), ed = $('#n-body');
  if (ed && s.rangeCount && ed.contains(s.anchorNode)) U.range = s.getRangeAt(0).cloneRange();
});
document.addEventListener('pointerdown', e => { const g = e.target.closest('[data-grip]'); if (g) startDrag(e, g.dataset.grip); });

document.addEventListener('click', e => {
  const fb = e.target.closest('[data-fmt]'); if (fb) { fmt(fb.dataset.fmt); return; }
  if (e.target.classList.contains('scrim')) { closeSheet(); return; }
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act, v = a.dataset.v, id = a.dataset.id;
  switch (act) {
    case 'section': go(v); break;
    case 'scope': go(null, a.dataset.k === 'all' || ['dia', 'prox', 'todas', 'hechas'].includes(a.dataset.k) ? { k: a.dataset.k } : { k: a.dataset.k, id: a.dataset.id }); break;
    case 'lgroup': { const g = getLg(id); if (g) { g.open = !g.open || U.scope.tareas.id !== id; save(); } go(null, { k: 'grupo', id }); break; }
    case 'folder': { const f = S.folders.find(x => x.id === id); if (f) { f.open = !f.open || U.scope.notas.id !== id; save(); } go(null, { k: 'folder', id }); break; }
    case 'scopesheet': sheet(U.section === 'tareas' ? 'Listas y vistas' : 'Cuadernos y carpetas', `<nav class="tree" style="padding:0">${treeHTML()}</nav>`); focusInline(); break;
    case 'settings': U.wipeAsk = false; settingsSheet(); break;
    case 'closesheet': closeSheet(); break;
    case 'sound': S.settings.sound = !!v; save(); settingsSheet(); doneFx(); break;
    case 'sharenote': saveNote(); shareSheet(); break;
    case 'share': shareNote(v); break;
    case 'latepos': S.settings.lateFirst = !!v; save(); settingsSheet(); renderBody(); break;
    case 'notesort': S.settings.noteSort = v; save(); closeSheet(); render(); break;
    case 'method': S.settings.method = v; save(); closeSheet(); renderMain(); break;
    case 'home': U.pane = 'home'; $('#app').dataset.pane = 'home'; window.scrollTo(0, 0); break;
    case 'closedetail': U.sel[U.section] = null; U.pane = 'list'; renderBody(); renderDetail(); break;
    case 'back': U.pane = 'list'; $('#app').dataset.pane = 'list'; break;
    case 'theme': S.settings.theme = v; save(); applyTheme(); settingsSheet(); break;
    case 'stpick': setState(U.sel.tareas, v); break;
    case 'calnav': {
      if (U.calView === 'mes') { const d = new Date(U.cal.y, U.cal.m + (+v), 1); U.cal = { y: d.getFullYear(), m: d.getMonth() }; }
      else { const d = addDays(parseISO(U.calSel), (+v) * (U.calView === 'semana' ? 7 : 1)); U.calSel = iso(d); U.cal = { y: d.getFullYear(), m: d.getMonth() }; }
      renderBody(); break; }
    case 'calview': U.calView = v; renderBody(); break;
    case 'calopen': { U.calSel = a.dataset.d; U.calView = 'dia'; const d = parseISO(U.calSel); U.cal = { y: d.getFullYear(), m: d.getMonth() }; renderBody(); break; }
    case 'caltoday': { const d = today(); U.cal = { y: d.getFullYear(), m: d.getMonth() }; U.calSel = iso(d); renderBody(); break; }
    case 'calday': { U.calSel = a.dataset.d; const d = new Date(U.calSel + 'T00:00:00'); U.cal = { y: d.getFullYear(), m: d.getMonth() }; renderBody(); break; }
    case 'org': U.org = !U.org; U.renaming = null; refreshTree(); break;
    case 'rename': U.renaming = { k: a.dataset.k, id }; refreshTree(); focusRename(); break;
    case 'delgroup': deleteGroup(a.dataset.k, id); break;
    case 'wipeask': U.wipeAsk = true; settingsSheet(); break;
    case 'wipecancel': U.wipeAsk = false; settingsSheet(); break;
    case 'wipe': wipeAll(); break;
    case 'mv': moveItem(a.dataset.k, id, +v); break;
    case 'add': U.nbFolder = null; U.adding = v; if ($('#overlay .sheet')) { $('#overlay .tree').innerHTML = treeHTML(); focusInline(); } else renderRail(); break;
    case 'newnote': {
      const sc = U.scope.notas; let nb = sc.k === 'nb' ? sc.id : (S.notebooks[0] || {}).id;
      if (!nb) { toast('Creá primero un cuaderno.'); break; }
      const n = { id: uid(), nb, title: '', html: '', tags: [], updated: Date.now(), created: Date.now() };
      S.notes.push(n); U.sel.notas = n.id; U.pane = 'detail'; save(); render();
      setTimeout(() => { const t = $('#n-title'); if (t) t.focus(); }, 30); break;
    }
    case 'opennote': U.sel.notas = id; U.pane = 'detail'; renderBody(); renderDetail(); break;
    case 'delnote': removeNote(U.sel.notas); break;
    case 'open': U.sel.tareas = id; U.pane = 'detail'; renderBody(); renderDetail(); break;
    case 'toggle': toggleTask(id); break;
    case 'deltask': removeTask(U.sel.tareas); break;
    case 'quickadd': { const i = $('#quick'); if (i && addTask(i.value)) { i.value = ''; U.quick = ''; updateChips(); i.focus(); } break; }
    case 'prio': { const t = getTask(U.sel.tareas); t.prio = +v; save(); renderBody(); renderDetail(); break; }
    case 'qpick': { const t = getTask(U.sel.tareas); const q = +v; t.q = q === 0 ? null : (q === autoQ(t) ? null : q); if (q !== 0 && q === autoQ(t)) t.q = null; save(); renderBody(); renderDetail(); break; }
    case 'subtoggle': { const t = getTask(U.sel.tareas), s = t.subs.find(x => x.id === id); s.done = !s.done; if (s.done) doneFx(); save(); renderBody(); renderDetail(); break; }
    case 'subdel': { const t = getTask(U.sel.tareas); t.subs = t.subs.filter(x => x.id !== id); save(); renderBody(); renderDetail(); break; }
    case 'addatt': $('#file-att').value = ''; $('#file-att').click(); break;
    case 'rmatt': { const t = getTask(U.sel.tareas); t.att = t.att.filter(x => x.id !== id); DB.del(id); save(); renderBody(); renderDetail(); break; }
    case 'tagrm': { const n = getNote(U.sel.notas); n.tags = n.tags.filter(x => x !== v); save(); renderNoteTags(); renderRail(); renderBody(); break; }
    case 'export': exportData(); break;
    case 'import': $('#file-import').value = ''; $('#file-import').click(); break;
    case 'resetdemo': const th0 = S.settings.theme; S = seed(); S.settings.theme = th0; save(); U.sel = { tareas: null, notas: null }; U.scope = { tareas: { k: 'todas' }, notas: { k: 'all' } }; U.pane = isMobile() ? 'home' : 'list'; closeSheet(); render(); toast('Datos de ejemplo restablecidos.'); break;
  }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'quick') { updateChips(); return; }
  if (t.id === 'nsearch') { U.search = t.value; renderBody(); return; }
  if (t.id === 'n-title') { saveNote(); return; }
  if (t.id === 'n-body') { saveNote(); return; }
  const task = getTask(U.sel.tareas);
  if (!task) return;
  if (t.id === 't-title') { task.title = t.value; save(); renderBody(); }
  else if (t.id === 't-notes') { task.notes = t.value; save(); }
  else if (t.dataset && t.dataset.sub) { const s = task.subs.find(x => x.id === t.dataset.sub); if (s) { s.t = t.value; save(); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.matches && t.matches('#n-body input[type=checkbox]')) { t.toggleAttribute('checked', t.checked); t.parentElement.classList.toggle('on', t.checked); saveNote(); return; }
  if (t.id === 'n-nb') { const n = getNote(U.sel.notas); n.nb = t.value; n.updated = Date.now(); save(); renderBody(); renderRail(); return; }
  if (t.dataset && t.dataset.nbfolder !== undefined) { U.nbFolder = t.value; const i = t.closest('.inline-add').querySelector('input'); if (i) i.focus(); return; }
  if (t.dataset && t.dataset.lgmove) { const l = getList(t.dataset.lgmove); if (l) { l.g = t.value || null; save(); refreshTree(); renderMain(); toast('Lista movida.'); } return; }
  if (t.dataset && t.dataset.nbmove) { const b = S.notebooks.find(x => x.id === t.dataset.nbmove); if (b) { b.folder = t.value || null; save(); refreshTree(); renderBody(); toast('Cuaderno movido.'); } return; }
  if (t.id === 'file-import') { const f = t.files[0]; if (f) importData(f); return; }
  if (t.id === 'file-img') { const f = t.files[0]; if (f) addNoteImage(f); return; }
  if (t.id === 'file-att') { addAttachments([...t.files]); return; }
  const task = getTask(U.sel.tareas); if (!task) return;
  if (t.id === 't-date') { task.due = t.value || null; }
  else if (t.id === 't-time') { task.time = t.value || null; }
  else if (t.id === 't-rep') { task.rep = t.value || null; if (task.rep && !task.due) task.due = iso(today()); }
  else if (t.id === 't-list') { task.list = t.value; }
  else if (t.id === 't-labels') { task.labels = t.value.split(',').map(x => x.trim().replace(/^#/, '').toLowerCase()).filter(Boolean); }
  else return;
  save(); renderRail(); renderBody(); renderDetail();
});
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.dataset && t.dataset.rename) { if (e.key === 'Enter') { e.preventDefault(); commitRename(t, true); } else if (e.key === 'Escape') { e.preventDefault(); commitRename(t, false); } return; }
  if (e.key === 'Escape') { if (!$('#overlay .sheet') && !U.adding && U.sel[U.section] && !isMobile()) { U.sel[U.section] = null; U.pane = 'list'; renderBody(); renderDetail(); return; } closeSheet(); if (U.adding) { U.adding = null; renderRail(); } return; }
  if (t.dataset && t.dataset.act === 'calday' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.click(); return; }
  if (t.id === 'quick' && e.key === 'Enter') { e.preventDefault(); if (addTask(t.value)) { t.value = ''; U.quick = ''; updateChips(); } return; }
  if (t.dataset && t.dataset.inline) { if (e.key === 'Enter') { e.preventDefault(); commitInline(t.dataset.inline, t.value); if ($('#overlay .sheet')) { $('#overlay .tree').innerHTML = treeHTML(); } } return; }
  if (t.id === 'sub-new' && e.key === 'Enter') { e.preventDefault(); const task = getTask(U.sel.tareas); if (t.value.trim()) { task.subs.push({ id: uid(), t: t.value.trim(), done: false }); save(); renderBody(); renderDetail(); const n = $('#sub-new'); if (n) n.focus(); } return; }
  if (t.id === 'n-tagnew' && (e.key === 'Enter' || e.key === ',')) { e.preventDefault(); const n = getNote(U.sel.notas), g = t.value.trim().replace(/^#/, '').toLowerCase(); if (g && !n.tags.includes(g)) { n.tags.push(g); save(); renderRail(); renderBody(); } renderNoteTags(); const i = $('#n-tagnew'); if (i) i.focus(); return; }
  if (t.id === 'n-body') {
    const s = getSelection(), cl = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).closest('.cl');
    if (cl && (e.key === 'Enter' || e.key === 'Backspace')) {
      const txt = cl.querySelector('span').textContent.replace(/\u200b/g, '').trim();
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!txt) { const p = document.createElement('div'); p.innerHTML = '<br>'; cl.replaceWith(p); setCaret(p, 0); }
        else { const nx = makeCl(); cl.after(nx); setCaret(nx.lastChild.firstChild, 1); }
        saveNote();
      } else if (e.key === 'Backspace' && !txt) {
        e.preventDefault(); const p = document.createElement('div'); p.innerHTML = '<br>'; cl.replaceWith(p); setCaret(p, 0); saveNote();
      }
    }
  }
});
document.addEventListener('focusout', e => {
  const t = e.target;
  if (t.dataset && t.dataset.rename) { setTimeout(() => { if (U.renaming && U.renaming.id === t.dataset.id && document.activeElement !== t) commitRename(t, true); }, 120); return; }
  if (t.dataset && t.dataset.inline && U.adding) { setTimeout(() => { if (U.adding && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('.inline-add'))) { commitInline(t.dataset.inline, t.value); if ($('#overlay .sheet')) $('#overlay .tree').innerHTML = treeHTML(); } }, 120); }
});

const blobToURL = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(b); });
async function exportData() {
  try {
    const atts = {};
    for (const t of S.tasks) for (const a of t.att || []) { const b = await DB.get(a.id); if (b) atts[a.id] = await blobToURL(b); }
    const blob = new Blob([JSON.stringify({ app: 'cuadra', data: S, atts })], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'cuadra-copia-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    toast('Copia descargada.');
  } catch (e) { toast('No se pudo crear la copia.'); }
}
async function importData(file) {
  try {
    const j = JSON.parse(await file.text());
    if (j.app !== 'cuadra' || !j.data || j.data.v !== 1 || !Array.isArray(j.data.tasks) || !Array.isArray(j.data.notes)) throw new Error('formato');
    for (const [id, url] of Object.entries(j.atts || {})) { await DB.put(id, await (await fetch(url)).blob()); }
    S = j.data; S.settings = S.settings || { method: 'cuadrantes' }; if (!S.lgroups) S.lgroups = []; save(); applyTheme(); U.sel = { tareas: null, notas: null }; U.pane = isMobile() ? 'home' : 'list'; closeSheet(); render();
    toast('Copia restaurada.');
  } catch (e) { toast('Ese archivo no es una copia de Cuadra.'); }
}
async function addNoteImage(file) {
  try {
    const b = await resizeToBlob(file, 900, 0.72), url = await blobToDataURL(b);
    restoreRange(); document.execCommand('insertHTML', false, `<img src="${url}" alt="">`);
    $$('#n-body .cl img').forEach(im => { const row = im.closest('.cl'); row.after(im); });
    saveNote();
  } catch (e) { toast('No se pudo insertar la imagen.'); }
}
async function addAttachments(files) {
  const t = getTask(U.sel.tareas); if (!t) return;
  for (const f of files) {
    try {
      if (f.size > 60 * 1024 * 1024) { toast(`«${f.name}» pesa más de 60 MB.`); continue; }
      const isVid = f.type.startsWith('video/'); const id = uid();
      const blob = isVid ? f : await resizeToBlob(f, 1600, 0.82);
      await DB.put(id, blob); t.att.push({ id, type: isVid ? 'vid' : 'img', name: f.name });
    } catch (e) { toast(`No se pudo agregar «${f.name}».`); }
  }
  save(); renderBody(); renderDetail();
}

/* ---------- Inicio ---------- */
render();
})();
