// Converts a serialized DOM tree into a Figma build spec with inferred auto layout.
const fs = require('fs');
const EPS = 0.8;
const col = s => { if (!s) return null; const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[,\/ ]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
const splitTop = s => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
const gradient = bi => { const m = /^linear-gradient\((.*)\)$/s.exec(bi.trim()); if (!m) return null; const parts = splitTop(m[1]); let ang = 180; if (/deg$/.test(parts[0])) ang = parseFloat(parts.shift()); else if (/^to /.test(parts[0])) { const d = parts.shift(); ang = { 'to right': 90, 'to left': 270, 'to bottom': 180, 'to top': 0, 'to bottom right': 135, 'to top right': 45, 'to bottom left': 225, 'to top left': 315 }[d] ?? 180; } const stops = parts.map(p => { const c = col(p); const pm = /\)\s*([\d.]+)%/.exec(p); return { c, p: pm ? parseFloat(pm[1]) / 100 : null }; }).filter(s => s.c); if (stops.length < 2) return null; stops.forEach((s, i) => { if (s.p == null) s.p = i / (stops.length - 1); }); return { ang, stops }; };
const shadows = sh => splitTop(sh).map(s => { const inset = /inset/.test(s); const c = col(s); const nums = s.replace(/rgba?\([^)]+\)/, '').replace('inset', '').trim().split(/\s+/).map(parseFloat); return { inset, c, x: nums[0] || 0, y: nums[1] || 0, b: nums[2] || 0, sp: nums[3] || 0 }; }).filter(s => s.c && s.c[3] > 0);
// glyphs
let GLY = null; const glyphs = () => { if (GLY) return GLY; const P = process.env.FONTE_ICONES_SVG; if (!P || !fs.existsSync(P)) { GLY = { g: {}, upm: 1024, asc: 960, adv: 1024 }; return GLY; } const s = fs.readFileSync(P, 'utf8'); GLY = { g: {}, upm: +(/units-per-em="(\d+)"/.exec(s) || [0, 1024])[1], asc: +(/ascent="(-?\d+)"/.exec(s) || [0, 960])[1], adv: +(/horiz-adv-x="(\d+)"/.exec(s) || [0, 1024])[1] }; const re = /<glyph\s+([^>]*)\/>/g; let m; while ((m = re.exec(s))) { const a = m[1]; const u = /unicode="([^"]*)"/.exec(a), d = /\sd="([^"]*)"/.exec(a), n = /glyph-name="([^"]*)"/.exec(a), hx = /horiz-adv-x="(\d+)"/.exec(a); if (!u || !d) continue; let cp; const um = /&#x([0-9a-fA-F]+);/.exec(u[1]); cp = um ? parseInt(um[1], 16) : u[1].codePointAt(0); GLY.g[cp] = { d: d[1], n: n ? n[1] : '', adv: hx ? +hx[1] : GLY.adv }; } return GLY; };
const WEIGHT = fw => fw >= 850 ? 'Black' : fw >= 750 ? 'ExtraBold' : fw >= 650 ? 'Bold' : fw >= 550 ? 'SemiBold' : fw >= 450 ? 'Medium' : fw >= 350 ? 'Regular' : fw >= 250 ? 'Light' : fw >= 150 ? 'ExtraLight' : 'Thin';
const GENERIC = /^(system-ui|-apple-system|BlinkMacSystemFont|sans-serif|serif|monospace|ui-sans-serif|ui-serif|ui-monospace|inherit|initial)$/i;
const FAM = ff => (ff && !GENERIC.test(ff)) ? ff : (process.env.FONTE_RESERVA || 'Roboto');
const tsty = s => ({ fam: FAM(s.ff), sty: WEIGHT(s.fw) + (s.it ? ' Italic' : ''), fs: s.fs, lh: Math.round((s.lh || s.fs * 1.362) * 100) / 100, ls: s.ls || 0, c: col(s.c), td: /underline/.test(s.td || '') ? 'U' : /line-through/.test(s.td || '') ? 'S' : '' });
const styKey = s => (s.sty === 'Regular Italic' ? 'Italic' : s.sty);
const hasVisual = n => { const s = n.s || {}; return !!(s.bg || s.bi || s.bw || s.sh || (s.op != null && s.op < 1) || s.ov || n.pz); };
const same = (a, b) => Math.abs(a[0] - b[0]) < 0.6 && Math.abs(a[1] - b[1]) < 0.6 && Math.abs(a[2] - b[2]) < 0.6 && Math.abs(a[3] - b[3]) < 0.6;
const zeroPad = n => !n.s || !n.s.pad || n.s.pad.every(v => v === 0);
function nameOf(n) { const nm = n.nm || {}; const t = n.tag; const txt = firstText(n); const short = s => s.length > 40 ? s.slice(0, 38) + '…' : s; if (t === 'nav') return 'Barra lateral'; if (t === 'main') return 'Conteúdo'; if (t === 'header') return 'Cabeçalho'; if (t === 'footer') return 'Rodapé'; if (t === 'button') return 'Botão' + (txt ? ' - ' + short(txt) : nm.a ? ' - ' + short(nm.a) : ''); if (t === 'a') return 'Link' + (txt ? ' - ' + short(txt) : ''); if (t === 'table') return 'Tabela'; if (t === 'thead') return 'Cabeçalho da tabela'; if (t === 'tbody') return 'Corpo da tabela'; if (t === 'tr') return 'Linha'; if (t === 'th') return 'Coluna' + (txt ? ' - ' + short(txt) : ''); if (t === 'td') return 'Célula'; if (t === 'ul' || t === 'ol') return nm.a ? short(nm.a) : 'Lista'; if (t === 'li') return 'Item'; if (t === 'section' || t === 'article' || t === 'aside') { const h = headText(n); return h ? short(h) : nm.a ? short(nm.a) : 'Seção'; } if (t === 'input' || t === 'select' || t === 'textarea') return 'Campo' + (nm.a ? ' - ' + short(nm.a) : ''); if (t === 'label') return 'Rótulo'; if (t === 'form') return 'Formulário'; if (nm.role === 'dialog' || nm.role === 'alertdialog') return 'Diálogo' + (headText(n) ? ' - ' + short(headText(n)) : ''); if (nm.role === 'tablist') return 'Abas'; if (nm.role === 'tab') return 'Aba' + (txt ? ' - ' + short(txt) : ''); if (nm.role === 'tooltip') return 'Tooltip'; if (nm.role === 'status' || nm.role === 'alert') return 'Aviso'; if (nm.role === 'menu' || nm.role === 'listbox') return 'Menu'; if (nm.a) return short(nm.a); if (/^h[1-6]$/.test(t)) return 'Título'; return null; }
function firstText(n) { if (n.k === 'T') return n.sg.map(s => s.t).join('').trim(); for (const c of n.kids || []) { const t = firstText(c); if (t) return t; } return ''; }
function headText(n, d = 0) { if (d > 4) return ''; for (const c of n.kids || []) { if (c.k === 'F' && /^h[1-6]$/.test(c.tag)) return firstText(c); if (c._h) return firstText(c); const t = c.k === 'F' ? headText(c, d + 1) : ''; if (t) return t; } return ''; }

function prep(n, W, H) { // prune + flatten
  if (n.k !== 'F') return n;
  let kids = [];
  for (const c of n.kids || []) { const r = c.r; if (r[0] + r[2] < -50 || r[1] + r[3] < -50 || r[0] > W + 50 || r[1] > H + 50) continue; const p = prep(c, W, H); if (!p) continue; if (p.contents) kids.push(...p.kids); else kids.push(p); }
  // drop empty invisible boxes
  kids = kids.filter(c => !(c.k === 'F' && !c.kids.length && !hasVisual(c) && !c.inp && (c.r[2] < 0.5 || c.r[3] < 0.5 || isAbs(c))) && !(c.k === 'F' && (c.r[2] < 0.5 || c.r[3] < 0.5) && !c.kids.length && !(c.s.bw && (c.r[2] > 0.5 || c.r[3] > 0.5))));
  kids.forEach(c => { if (c.k === 'F' && !c.kids.length && !hasVisual(c) && !c.inp) c.spacer = 1; });
  n.kids = kids;
  n.name = n.spacer ? 'Espaço' : nameOf(n);
  if (/^h[1-6]$/.test(n.tag)) n._h = 1;
  // collapse wrapper with a single text child
  const ellOnly = kids.length === 1 && kids[0].k === 'T' && (kids[0].st.to || kids[0].st.ell) && n.s && n.s.ov && !(n.s.bg || n.s.bi || n.s.bw || n.s.sh || n.pz);
  if (kids.length === 1 && kids[0].k === 'T' && (!hasVisual(n) || ellOnly) && zeroPad(n) && !n.inp && !['button', 'a', 'td', 'th', 'li'].includes(n.tag)) { const t = kids[0]; t.box = n.r; t._h = n._h; if (t.st.lh && Math.abs(n.r[3] - t.n * t.st.lh) < 1.6 && n.s.d !== 'inline') t.r = [t.r[0], n.r[1], t.r[2], n.r[3]]; t.ta = n.s && n.s.d !== 'inline' ? t.st.ta : null; t.fg = n.s.fg; t.as = n.s.as; t.pos = n.s.pos; t.blk = /block|list-item|flex|grid/.test(n.s.d) && !/inline/.test(n.s.d) ? 1 : 0; return t; }
  // collapse wrapper with single same-rect frame child
  if (kids.length === 1 && kids[0].k === 'F' && !hasVisual(n) && zeroPad(n) && same(n.r, kids[0].r) && !n.inp && n.s.pos !== 'absolute' && n.s.pos !== 'fixed' && kids[0].s.pos !== 'absolute' && kids[0].s.pos !== 'fixed') { const c = kids[0]; if (!c.name && n.name) c.name = n.name; c.s.fg = Math.max(c.s.fg || 0, n.s.fg || 0); return c; }
  return n;
}
const isAbs = c => { if (c._abs) return true; const p = c.k === 'T' ? c.pos : c.s && c.s.pos; return p === 'absolute' || p === 'fixed'; };
const rr = n => (n.k === 'T' && n.box && n.n > 1) ? [n.box[0], n.r[1], n.box[2], n.r[3]] : n.r;
const round = v => Math.round(v * 100) / 100;

function bgSvgs(n) { const s = n.s || {}; if (!s.bi || !/url\(/.test(s.bi)) return []; const out = []; const parts = splitTop(s.bi), pos = splitTop(s.bp || '0% 0%'), szs = splitTop(s.bsz || 'auto'); parts.forEach((p, i) => { const m = /url\("data:image\/svg\+xml[;,](.*)"\)$/s.exec(p); if (!m) { if (/url/.test(p)) conv.warn['bgurl:' + p.slice(0, 50)] = 1; return; } let svg = m[1]; if (/^(charset=[^,]*,)/.test(svg)) svg = svg.replace(/^charset=[^,]*,/, ''); if (/^base64,/.test(svg)) svg = Buffer.from(svg.slice(7), 'base64').toString('utf8'); else { try { svg = decodeURIComponent(svg); } catch (e) {} } svg = svg.replace(/\\"/g, '"'); const pct = /<svg[^>]*\swidth=['"]100%/.test(svg); let w = +(/width=['"]([\d.]+)/.exec(svg) || [0, 16])[1], h = +(/height=['"]([\d.]+)/.exec(svg) || [0, 16])[1]; if (pct) { w = n.r[2]; h = n.r[3]; svg = svg.replace(/width=(['"])100%\1/g, 'width="' + w + '"').replace(/height=(['"])100%\1/g, 'height="' + h + '"'); } const sz = (szs[i] || szs[0] || 'auto').split(' '); if (pct) {} else if (/px$/.test(sz[0])) { const nw = parseFloat(sz[0]); h = /px$/.test(sz[1] || '') ? parseFloat(sz[1]) : h * nw / w; w = nw; } const pp = (pos[i] || pos[0] || '0% 0%'); const ax = v => { v = v.trim(); let pc = 0, px2 = 0; const cm = /calc\((.*)\)/.exec(v); const t = cm ? cm[1] : v; const pm = /(-?[\d.]+)%/.exec(t); if (pm) pc = parseFloat(pm[1]) / 100; const xm = /([+-]?\s*[\d.]+)px/.exec(t); if (xm) px2 = parseFloat(xm[1].replace(/\s+/g, '')); return [pc, px2]; }; const two = []; { let d = 0, cur = ''; for (const ch of pp) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ' ' && d === 0) { if (cur) two.push(cur); cur = ''; } else cur += ch; } if (cur) two.push(cur); } const [xc, xp] = ax(two[0] || '0%'), [yc, yp] = ax(two[1] || '50%'); const x = (n.r[2] - w) * xc + xp, y = (n.r[3] - h) * yc + yp; if (!/svg/.test(svg)) return; if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"'); svg = svg.replace(/<svg([^>]*)>/, (a0, at) => '<svg' + at.replace(/\swidth=['"][^'"]*['"]/, '').replace(/\sheight=['"][^'"]*['"]/, '') + ' width="' + w + '" height="' + h + '">'); out.push({ t: 'S', svg, x: round(x), y: round(y), w, h, ex: [round(n.r[0] + x), round(n.r[1] + y), w, h], abs: 1, name: 'Ícone', pl: {}, sh: 'FIXED', sv: 'FIXED' }); }); return out; }
function fillsOf(n) { const s = n.s || {}; const f = []; if (s.bg) { const c = col(s.bg); if (c && c[3] > 0) f.push({ t: 'S', c }); } if (s.bi) { for (const part of splitTop(s.bi).reverse()) { const g = gradient(part); if (g) f.push({ t: 'G', ang: g.ang, stops: g.stops }); else if (!/^url/.test(part)) (conv.warn['bg:' + part.slice(0, 40)] = (conv.warn['bg:' + part.slice(0, 40)] || 0) + 1); } } return f; }
function strokeOf(n) { const s = n.s || {}; if (!s.bw) return null; const i = s.bw.findIndex(v => v > 0); const c = col(s.bc[i]); if (!c || c[3] === 0) return null; return { c, w: s.bw, dash: s.bs === 'dashed' ? 1 : s.bs === 'dotted' ? 2 : 0 }; }

function conv(raw, opts = {}) {
  conv.warn = conv.warn || {};
  const W = raw.sw, H = opts.clipH || raw.sh;
  // hoist position:fixed overlays to the root
  const fixed = []; const hoist = n => { if (!n.kids) return; n.kids = n.kids.filter(k => { if (k.k === 'F' && k.s && (k.s.pos === 'fixed' || (k.s.pos === 'absolute' && (k.s.z || 0) >= 10)) && n !== raw.root) { fixed.push(k); return false; } return true; }); n.kids.forEach(hoist); }; hoist(raw.root); fixed.sort((a, b) => ((a.s.z || 0) - (b.s.z || 0))); raw.root.kids.push(...fixed);
  if (opts.clipH) { raw.root.r = [0, 0, W, H]; raw.root.s.ov = 1; }
  let root = prep(raw.root, W, H);
  const out = build(root, null);
  out.w = W; out.name = opts.name || 'Tela'; if (opts.clipH) { out.h = H; out.ex[3] = H; out.clip = 1; out.fixedH = 1; }
  return out;
}
function leaf(n, px, py) {
  const [x, y, w, h] = n.r; const o = { x: round(x - px), y: round(y - py), w: round(w), h: round(h), ex: [round(x), round(y), round(w), round(h)] };
  if (n.k === 'T') { const st = tsty(n.st); const chars = n.sg.map(s => s.t).join(''); const runs = []; let p = 0; for (const s of n.sg) { const ss = tsty(s.s); runs.push({ s: p, e: p + s.t.length, st: ss }); p += s.t.length; } const multi = n.n > 1; const r = rr(n); Object.assign(o, { t: 'T', chars, st, runs: runs.length > 1 ? runs : null, n: n.n, al: n.st.ta === 'center' ? 'C' : (n.st.ta === 'right' || n.st.ta === 'end') ? 'R' : 'L', x: round(r[0] - px), w: round(r[2]), ex: [round(r[0]), round(y), round(r[2]), round(h)], rs: multi ? 'H' : n.st.to ? 'T' : 'WH', name: null }); if (n.inp) { o.rs = 'T'; } if (n.st.to && n.box) { o.w = round(n.box[2]); o.x = round(n.box[0] - px); o.ex[0] = round(n.box[0]); o.ex[2] = round(n.box[2]); } return o; }
  if (n.k === 'I') { const G = glyphs(); const g = G.g[n.ch]; const fsz = n.fs; if (!g) { conv.warn['glyph:' + n.ch + ':' + n.cls] = 1; } Object.assign(o, { t: 'I', gl: n.ch, c: col(n.c), fs: fsz, name: 'Ícone · ' + (n.cls || '').replace(/\b(pi|fa|fas|far|bi|ti|mdi)\b/g, '').trim().replace(/^(pi|fa|bi|ti|mdi)-/, '').split(' ')[0] || 'icone' }); return o; }
  if (n.k === 'S') { Object.assign(o, { t: 'S', svg: n.svg, name: (n.nm && n.nm.a) || 'Gráfico' }); return o; }
  if (n.k === 'G') { Object.assign(o, { t: 'G', src: n.src, name: 'Imagem' }); return o; }
}
function rowsOf(K) { // cluster into visual rows (DOM order contiguous)
  const rows = []; let cur = [K[0]], top = K[0].r[1], bot = K[0].r[1] + K[0].r[3];
  for (let i = 1; i < K.length; i++) { const r = K[i].r; if (r[1] < bot - EPS && r[1] + r[3] > top + EPS && r[0] >= cur[cur.length - 1].r[0] + cur[cur.length - 1].r[2] - EPS) { cur.push(K[i]); top = Math.min(top, r[1]); bot = Math.max(bot, r[1] + r[3]); } else { rows.push(cur); cur = [K[i]]; top = r[1]; bot = r[1] + r[3]; } }
  rows.push(cur); return rows;
}
const seqH = K => K.every((k, i) => i === 0 || rr(k)[0] >= rr(K[i - 1])[0] + rr(K[i - 1])[2] - EPS);
const seqV = K => K.every((k, i) => i === 0 || k.r[1] >= K[i - 1].r[1] + K[i - 1].r[3] - EPS);

function build(n, par) {
  const px = par ? par.r[0] : 0, py = par ? par.r[1] : 0;
  if (n.k !== 'F') return leaf(n, px, py);
  const [x, y, w, h] = n.r; const s = n.s || {};
  const o = { t: 'F', name: n.name || null, x: round(x - px), y: round(y - py), w: round(w), h: round(h), ex: [round(x), round(y), round(w), round(h)], tag: n.tag };
  const f = fillsOf(n); if (f.length) o.fills = f; const st = strokeOf(n); if (st) o.stroke = st; if (s.rad) o.rad = s.rad.map(v => round(Math.min(v, Math.min(w, h) / 2))); if (s.sh) { const fx = shadows(s.sh); if (fx.length) o.fx = fx; } if (s.op != null) o.op = s.op; if (s.ov) o.clip = 1;
  if (n.inp === 'checkbox' || n.inp === 'radio') { o.chk = { type: n.inp, on: n.chk, acc: col(n.acc) }; }
  if (n.inp) o.fixed = 1;
  if (n.tag === 'td' || n.tag === 'th') o.fixedW = 1;
  const bw = s.bw || [0, 0, 0, 0], pad = s.pad || [0, 0, 0, 0];
  const P = { t: pad[0] + bw[0], r: pad[1] + bw[1], b: pad[2] + bw[2], l: pad[3] + bw[3] };
  { const fl = n.kids.filter(c => !isAbs(c)); fl.forEach(c => { if (c.k === 'F' && c.s && c.s.pos === 'sticky') { const r = c.r; if (fl.some(o2 => o2 !== c && Math.min(r[0] + r[2], o2.r[0] + o2.r[2]) - Math.max(r[0], o2.r[0]) > 2 && Math.min(r[1] + r[3], o2.r[1] + o2.r[3]) - Math.max(r[1], o2.r[1]) > 2)) { c._abs = 1; c.s.z = c.s.z || 1; } } }); }
  let K = n.kids.filter(c => !isAbs(c)), A = n.kids.filter(isAbs);
  // children visual order for flex reverse
  if (s.fd === 'row-reverse' || s.fd === 'column-reverse') K = K.slice().reverse();
  o.lay = { m: 'N' }; o.fit = { h: false, v: false };
  let kidsSpec = [];
  const inner = { l: x + P.l, t: y + P.t, r: x + w - P.r, b: y + h - P.b };
  const plan = K.length ? inferAxis(n, K) : null;
  if (plan && plan.axis) {
    let groups = K;
    if (plan.rows) { // synthetic rows
      groups = plan.rows.map(row => { if (row.length === 1) return row[0]; const l = Math.min(...row.map(k => rr(k)[0])), t = Math.min(...row.map(k => k.r[1])), r2 = Math.max(...row.map(k => rr(k)[0] + rr(k)[2])), b = Math.max(...row.map(k => k.r[1] + k.r[3])); return { k: 'F', tag: 'row', r: [inner.l, t, inner.r - inner.l, b - t], s: { d: 'flex', fd: 'row', pad: [0, 0, 0, 0], pos: 'static', fg: 0, jc: 'normal', ai: s.ai || 'normal', gap: s.gap }, kids: row, name: 'Linha', nm: {}, synth: 1 }; });
    }
    let force = null;
    if (!plan.rows && groups.length >= 2 && /flex/.test(s.d)) { const Hx = plan.axis === 'H'; const Rg = groups.map(k => rr(k)); const st = r => Hx ? r[0] : r[1], en = r => Hx ? r[0] + r[2] : r[1] + r[3]; const gp = []; for (let i = 1; i < groups.length; i++) gp.push(st(Rg[i]) - en(Rg[i - 1])); const mx = Math.max(...gp), mi = gp.indexOf(mx); const rest = gp.filter((g, i) => i !== mi); const second = rest.length ? Math.max(...rest) : 0; const trail = (Hx ? inner.r : inner.b) - en(Rg[Rg.length - 1]); const lead = st(Rg[0]) - (Hx ? inner.l : inner.t); const anyG = groups.some(k => ((k.k === 'T' ? k.fg : k.s && k.s.fg) || 0) > 0);
      if (groups.length > 2 && mx >= 24 && mx > second * 3 + 8 && Math.abs(trail) < EPS && lead < EPS && !anyG) { const mk = arr => { if (arr.length === 1) return arr[0]; const l = Math.min(...arr.map(k => rr(k)[0])), t = Math.min(...arr.map(k => k.r[1])), r2 = Math.max(...arr.map(k => rr(k)[0] + rr(k)[2])), b = Math.max(...arr.map(k => k.r[1] + k.r[3])); return { k: 'F', tag: 'grp', r: Hx ? [l, inner.t, r2 - l, inner.b - inner.t] : [inner.l, t, inner.r - inner.l, b - t], s: { d: 'flex', fd: Hx ? 'row' : 'column', pad: [0, 0, 0, 0], pos: 'static', fg: 0, jc: 'normal', ai: s.ai || 'normal', gap: s.gap }, kids: arr, name: 'Grupo', nm: {}, synth: 1 }; }; groups = [mk(groups.slice(0, mi + 1)), mk(groups.slice(mi + 1))]; force = 'SB'; } }
    const L = layoutAxis(n, groups, plan.axis, P, inner, s, o, force);
    if (L) { o.lay = L.lay; o.fit = L.fit; kidsSpec = L.kids; }
  }
  if (o.lay.m === 'N') { kidsSpec = K.map(c => { const k = build(c, n); k.pl = { sh: k.t === 'T' && k.rs === 'WH' ? 'HUG' : 'FIXED', sv: k.t === 'T' ? 'HUG' : 'FIXED' }; return k; }); if (K.length) conv.warn['N-layout:' + (n.tag) + ':' + (s.d)] = (conv.warn['N-layout:' + (n.tag) + ':' + (s.d)] || 0) + 1; }
  { const src = ((plan && plan.rows && o.lay.m !== 'N') || kidsSpec.length !== K.length) ? null : K; const absK = A.map(a => { const k = build(a, n); k.abs = 1; k.pl = {}; k._z = (a.s && a.s.z) || 0; k._dom = n.kids.indexOf(a); return k; });
    let bgs = bgSvgs(n);
    bgs = bgs.filter(g => { const m = /^<svg[^>]*><rect[^>]*stroke-dasharray=['"]([\d. ]+)['"][^>]*\/><\/svg>$/.exec(g.svg); if (!m || Math.abs(g.w - w) > 1) return true; const sc = /stroke=['"](#[0-9a-fA-F]{6})['"]/.exec(g.svg), sw = /stroke-width=['"]([\d.]+)['"]/.exec(g.svg), rx = /rx=['"]([\d.]+)['"]/.exec(g.svg); if (!sc) return true; const hx = sc[1]; const half = (sw ? +sw[1] : 2) / 2; o.stroke = { c: [parseInt(hx.slice(1, 3), 16), parseInt(hx.slice(3, 5), 16), parseInt(hx.slice(5, 7), 16), 1], w: [half, half, half, half], dash: m[1].trim().split(/\s+/).map(Number) }; if (rx && !o.rad) o.rad = [+rx[1], +rx[1], +rx[1], +rx[1]]; return false; });
    if (src) { const flow = src.map((c2, i) => ({ k: kidsSpec[i], dom: n.kids.indexOf(c2), stat: !(c2.s && c2.s.pos && c2.s.pos !== 'static') })); const res = flow.map(f2 => ({ k: f2.k, dom: f2.dom, stat: f2.stat })); const lastStat = () => { let li = -1; res.forEach((r, i) => { if (r.stat && !r.abs) li = i; }); return li; };
      absK.slice().sort((a, b) => a._z - b._z || a._dom - b._dom).forEach(a => { if (a._z < 0) { res.unshift({ k: a, abs: 1, dom: -1 }); return; } let idx = lastStat() + 1; for (let i = 0; i < res.length; i++) { if (res[i].dom < a._dom && i + 1 > idx) idx = i + 1; } res.splice(idx, 0, { k: a, abs: 1, dom: a._dom }); });
      kidsSpec = res.map(r => r.k); }
    else kidsSpec.push(...absK.sort((a, b) => a._z - b._z || a._dom - b._dom));
    kidsSpec = bgs.concat(kidsSpec);
    const deco = [];
    if (n.inp === 'checkbox' || n.inp === 'radio') { if (n.app !== 'none') { const acc = col(n.acc) || [44, 133, 66, 1]; const rad = n.inp === 'radio' ? w / 2 : 2.5; o.rad = [rad, rad, rad, rad]; if (n.chk) { if (n.inp === 'checkbox') { o.fills = [{ t: 'S', c: acc }]; deco.push({ t: 'S', svg: '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 18 18"><path d="M4.5 9.5l3 3 6-7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>', x: 0, y: 0, w, h, ex: [x, y, w, h], abs: 1, name: 'Marcado', sh: 'FIXED', sv: 'FIXED' }); } else { o.fills = [{ t: 'S', c: [255, 255, 255, 1] }]; o.stroke = { c: acc, w: [1.5, 1.5, 1.5, 1.5], dash: 0 }; const dd = round(w * 0.5); deco.push({ t: 'F', name: 'Selecionado', x: round((w - dd) / 2), y: round((h - dd) / 2), w: dd, h: dd, ex: [round(x + (w - dd) / 2), round(y + (h - dd) / 2), dd, dd], abs: 1, fills: [{ t: 'S', c: acc }], rad: [dd / 2, dd / 2, dd / 2, dd / 2], lay: { m: 'N' }, kids: [], sh: 'FIXED', sv: 'FIXED', fit: {} }); } } else { o.fills = [{ t: 'S', c: [255, 255, 255, 1] }]; o.stroke = { c: [118, 118, 118, 1], w: [1, 1, 1, 1], dash: 0 }; } } }
    if (n.tag === 'select' && n.app && n.app !== 'none') { deco.push({ t: 'S', svg: '<svg xmlns="http://www.w3.org/2000/svg" width="12" height="8" viewBox="0 0 12 8"><path d="M1.5 1.5l4.5 4.5 4.5-4.5" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>', x: round(w - 22), y: round(h / 2 - 4), w: 12, h: 8, ex: [round(x + w - 22), round(y + h / 2 - 4), 12, 8], abs: 1, name: 'Seta', sh: 'FIXED', sv: 'FIXED' }); }
    if (s.lst) { const fsz = s.lfs || 14, lh = s.llh || fsz * 1.5; const cc = col(s.lc) || [51, 65, 85, 1]; if (/disc|circle|square/.test(s.lst)) { const dd = round(fsz * 0.36); const bx = round(-fsz * 0.62 - dd), by = round(P.t + lh / 2 - dd / 2); deco.push({ t: 'F', name: 'Marcador', x: bx, y: by, w: dd, h: dd, ex: [round(x + bx), round(y + by), dd, dd], abs: 1, fills: [{ t: 'S', c: cc }], rad: s.lst === 'square' ? [0, 0, 0, 0] : [dd / 2, dd / 2, dd / 2, dd / 2], lay: { m: 'N' }, kids: [], sh: 'FIXED', sv: 'FIXED', fit: {} }); } else if (/decimal|alpha|roman/.test(s.lst)) { const txt = (s.lix || 1) + '.'; const tw = round((String(s.lix || 1).length * 0.572 + 0.266) * fsz); const bx = round(-fsz * 0.36 - tw); deco.push({ t: 'T', chars: txt, st: { fam: 'Open Sans', sty: 'Regular', fs: fsz, lh: round(lh), ls: 0, c: cc, td: '' }, runs: null, n: 1, al: 'L', x: bx, y: round(P.t), w: tw, h: round(lh), ex: [round(x + bx), round(y + P.t), tw, round(lh)], rs: 'WH', abs: 1, name: null, sh: 'HUG', sv: 'HUG', deco: 1 }); } }
    kidsSpec = kidsSpec.concat(deco); }
  o.kids = kidsSpec;
  return o;
}
function inferAxis(n, K) {
  const s = n.s || {};
  if (K.length === 1) { const flexRow = /flex/.test(s.d) && !/column/.test(s.fd || 'row'); return { axis: flexRow || /grid/.test(s.d) || n.tag === 'td' || n.tag === 'th' ? 'H' : 'V' }; }
  const h = seqH(K), v = seqV(K);
  if (h && !v) return { axis: 'H' }; if (v && !h) return { axis: 'V' };
  if (h && v) return { axis: /flex/.test(s.d) && !/column/.test(s.fd || 'row') ? 'H' : 'V' };
  const rows = rowsOf(K); if (rows.length > 1 && rows.length < K.length && rows.every(seqH)) { const rs = rows.map(r => ({ r: [0, Math.min(...r.map(k => k.r[1])), 0, 0] })); rs.forEach((q, i) => q.r[3] = Math.max(...rows[i].map(k => k.r[1] + k.r[3])) - q.r[1]); if (seqV(rs)) return { axis: 'V', rows }; }
  return null;
}
function layoutAxis(n, K, axis, P, inner, s, o, force) {
  const H = axis === 'H';
  const R = K.map(k => rr(k));
  const ms = r => H ? r[0] : r[1], me = r => H ? r[0] + r[2] : r[1] + r[3], cs = r => H ? r[1] : r[0], ce = r => H ? r[1] + r[3] : r[0] + r[2];
  const iMs = H ? inner.l : inner.t, iMe = H ? inner.r : inner.b, iCs = H ? inner.t : inner.l, iCe = H ? inner.b : inner.r;
  const gaps = []; for (let i = 1; i < K.length; i++) gaps.push(ms(R[i]) - me(R[i - 1]));
  let lead = ms(R[0]) - iMs, trail = iMe - me(R[R.length - 1]);
  if (gaps.some(g => g < -EPS)) return null;
  if (lead < -EPS) return null;
  if (trail < -EPS && !s.ov) { if (trail < -2) return null; trail = 0; }
  const minG = gaps.length ? Math.max(0, Math.min(...gaps)) : 0;
  const uniform = gaps.every(g => Math.abs(g - minG) < EPS);
  const jc = s.jc || '', ai = s.ai || '';
  const lay = { m: axis, gap: round(minG), pa: 'MIN', ca: 'MIN', pad: [P.t, P.r, P.b, P.l].map(round) };
  let extras = K.map(() => 0);
  const centerish = Math.abs(lead - trail) < 1.6 && lead > EPS;
  const isFlexMain = /flex/.test(s.d) && ((H && !/column/.test(s.fd || 'row')) || (!H && /column/.test(s.fd || '')));
  const grows = K.map(k => isFlexMain && ((k.k === 'T' ? k.fg : k.s && k.s.fg) || 0) > 0);
  { const ws = R.map(r => H ? r[2] : r[3]); const eq = ws.every(v => Math.abs(v - ws[0]) < 1); if (H && /grid/.test(s.d) && K.length >= 2 && eq && lead < EPS && trail < EPS && uniform) grows.fill(true); if (K.length === 1 && lead < EPS && trail < EPS && H && K[0].k === 'F' && !/inline/.test(K[0].s.d || '') && (iMe - iMs) > 200) grows[0] = true; }
  let fixedMain = false; if (grows.filter(Boolean).length >= 2) { grows.fill(false); fixedMain = true; }
  const anyGrow = grows.some(Boolean);
  if (force === 'SB' || (K.length >= 2 && /space-between/.test(jc) && lead < EPS && trail < EPS && (K.length === 2 || uniform) && isFlexMain && !anyGrow && gaps[0] > EPS)) { lay.pa = 'SB'; lay.gap = 0; }
  else { gaps.forEach((g, i) => { if (g - minG > EPS) extras[i + 1] = round(g - minG); });
    if (centerish && (/center/.test(jc) || (!H && false) || trail > EPS)) lay.pa = 'CENTER';
    else if (trail < EPS && lead > EPS && !anyGrow) lay.pa = 'MAX';
    else { lay.pa = 'MIN'; if (lead > EPS) { if (H) lay.pad[3] = round(P.l + lead); else lay.pad[0] = round(P.t + lead); } }
    if (anyGrow) { lay.pa = 'MIN'; if (H) { lay.pad[3] = round(P.l + lead); lay.pad[1] = round(P.r + Math.max(0, trail)); } else { lay.pad[0] = round(P.t + lead); lay.pad[2] = round(P.b + Math.max(0, trail)); } trail = 0; }
    else if (lay.pa === 'MIN' && trail > EPS && !H && (!/flex|grid/.test(s.d) || trail <= 48) && !s.ov) { lay.pad[2] = round(P.b + trail); trail = 0; }
  }
  const fitMain = (lay.pa === 'MIN' && trail < EPS) || (lead < EPS && trail < EPS && lay.pa !== 'SB');
  // cross axis
  let offs = R.map(r => [cs(r) - iCs, iCe - ce(r)]);
  if (offs.some(o2 => o2[0] < -3) && !s.ov) return null;
  { const mS = Math.min(...offs.map(o2 => o2[0])), mE = Math.min(...offs.map(o2 => o2[1])); const cen0 = offs.every(o2 => Math.abs(o2[0] - o2[1]) < 1.6); if ((mS > EPS || mE > EPS) && mS > -EPS && mE > -EPS && !(cen0 && mS > EPS) && !/center|end/.test(ai) && offs.some(o2 => o2[0] - mS < EPS && o2[1] - mE < EPS)) { if (H) { lay.pad[0] = round(lay.pad[0] + mS); lay.pad[2] = round(lay.pad[2] + mE); } else { lay.pad[3] = round(lay.pad[3] + mS); lay.pad[1] = round(lay.pad[1] + mE); } offs = offs.map(o2 => [o2[0] - mS, o2[1] - mE]); } }
  const allMin = offs.every(o2 => Math.abs(o2[0]) < EPS), allMax = offs.every(o2 => Math.abs(o2[1]) < EPS), allCen = offs.every(o2 => Math.abs(o2[0] - o2[1]) < 1.6);
  const stretch = offs.map(o2 => Math.abs(o2[0]) < EPS && Math.abs(o2[1]) < EPS);
  let cross = K.map(() => 0);
  if (allMin && !(allCen && /center/.test(ai))) lay.ca = 'MIN'; else if (allCen) lay.ca = 'CENTER'; else if (allMax) lay.ca = 'MAX';
  else { // mixed: choose by majority, offset wrappers for MIN
    const nc = offs.filter(o2 => Math.abs(o2[0] - o2[1]) < 1.6).length;
    if (H && /baseline/.test(ai) && false) lay.ca = 'BASELINE';
    else { lay.ca = 'MIN'; const minOff = Math.max(0, Math.min(...offs.map(o2 => o2[0]))); if (minOff > EPS) { if (H) lay.pad[0] = round(lay.pad[0] + minOff); else lay.pad[3] = round(lay.pad[3] + minOff); } offs.forEach((o2, i) => { if (o2[0] - minOff > EPS) cross[i] = round(o2[0] - minOff); }); }
  }
  const mnS = Math.min(...offs.map(o2 => o2[0])), mnE = Math.min(...offs.map(o2 => o2[1]));
  const fitCross = lay.ca === 'MIN' ? mnE < EPS : lay.ca === 'MAX' ? mnS < EPS : (mnS < EPS && mnE < EPS);
  const kids = K.map((k, i) => {
    let c = build(k, n);
    const blockStretch = !H && (!/flex|grid/.test(s.d) || /stretch|normal/.test(ai || 'normal')) || H && /flex|grid/.test(s.d) && /stretch|normal/.test(ai || 'normal');
    const as = k.k === 'T' ? k.as : k.s && k.s.as;
    c.pl = { fx: fixedMain ? 1 : 0, g: grows[i] ? 1 : 0, st: stretch[i] && (blockStretch || as === 'stretch') && !(as && as !== 'stretch') ? 1 : 0 };
    if (extras[i] || cross[i]) c.wrap = { m: extras[i], c: cross[i] };
    return c;
  });
  return { lay, fit: H ? { h: fitMain, v: fitCross } : { h: fitCross, v: fitMain }, kids };
}
// ---------- sizing resolution (top-down) ----------
function resolve(o, req) { // req: {h:'FILL'|'AUTO'|'FIXED', v:...}
  if (o.t !== 'F') { if (o.t === 'T') { if (o.rs === 'WH') { o.sh = 'HUG'; o.sv = 'HUG'; } else { o.sh = req.h === 'FILL' ? 'FILL' : 'FIXED'; o.sv = o.rs === 'T' ? 'FIXED' : 'HUG'; } } else { o.sh = 'FIXED'; o.sv = 'FIXED'; } return; }
  const m = o.lay.m;
  if (m === 'N') { o.sh = req.h === 'FILL' ? 'FILL' : 'FIXED'; o.sv = req.v === 'FILL' ? 'FILL' : 'FIXED'; for (const k of o.kids) resolve(k, { h: 'FIXED', v: 'FIXED' }); return; }
  const H = m === 'H'; const flow = o.kids.filter(k => !k.abs);
  const mainAx = H ? 'h' : 'v', crossAx = H ? 'v' : 'h';
  let mainSz = req[mainAx] === 'FILL' ? 'FILL' : req[mainAx] === 'FIXED' ? 'FIXED' : (o.fit[mainAx] && !o.fixed ? 'HUG' : 'FIXED');
  let crossSz = req[crossAx] === 'FILL' ? 'FILL' : req[crossAx] === 'FIXED' ? 'FIXED' : (o.fit[crossAx] && !o.fixed ? 'HUG' : 'FIXED');
  const anyGrow = flow.some(k => k.pl && k.pl.g);
  if (anyGrow && mainSz === 'HUG') mainSz = 'FIXED';
  // cross stretch: need a pin when HUG
  let pin = -1; if (crossSz === 'HUG') { const innerC = (H ? o.h : o.w) - (H ? o.lay.pad[0] + o.lay.pad[2] : o.lay.pad[3] + o.lay.pad[1]); const isSt = k => (k.pl && k.pl.st) || (k.t === 'T' && k.rs !== 'WH' && !H && Math.abs(k.w - innerC) < 1.5); const non = flow.some(k => !isSt(k) && Math.abs((H ? k.h : k.w) + (k.wrap ? k.wrap.c : 0) - innerC) < EPS); if (!non && flow.some(isSt)) crossSz = 'FIXED'; }
  for (let i = 0; i < flow.length; i++) { const k = flow[i]; const pl = k.pl || {}; const r = {}; r[mainAx] = pl.g ? 'FILL' : pl.fx && k.t === 'F' ? 'FIXED' : 'AUTO'; r[crossAx] = pl.st && i !== pin ? 'FILL' : 'AUTO';
    if (k.t === 'T' && k.rs !== 'WH' && r.h !== 'FILL') { /* multi-line text: fill if spans inner width */ const innerW = H ? null : o.w - o.lay.pad[3] - o.lay.pad[1]; if (!H && Math.abs(k.w - innerW) < 1.5 && !(k.wrap)) r.h = 'FILL'; }
    if (k.wrap) { // wrapper frame
      k.wr = { sh: r.h === 'FILL' ? 'FILL' : 'HUG', sv: r.v === 'FILL' ? 'FILL' : 'HUG' }; }
    resolve(k, r); }
  o.kids.filter(k => k.abs).forEach(k => resolve(k, { h: 'AUTO', v: 'AUTO' }));
  if (H) { o.sh = mainSz; o.sv = crossSz; } else { o.sv = mainSz; o.sh = crossSz; }
  if (o.fixedW && o.sh === 'HUG') o.sh = 'FIXED';
}
// ---------- simulator ----------
function sim(o) { const diffs = [];
  const size = (n, ax) => { // intrinsic size along ax ('h'|'v') when not FILL
    const mode = ax === 'h' ? n.sh : n.sv; const dim = ax === 'h' ? n.w : n.h;
    if (n.t !== 'F' || mode === 'FIXED' || n.lay.m === 'N') return dim; if (mode === 'FILL') return null;
    const H = n.lay.m === 'H'; const flow = n.kids.filter(k => !k.abs); const pd = ax === 'h' ? n.lay.pad[3] + n.lay.pad[1] : n.lay.pad[0] + n.lay.pad[2];
    const main = (H && ax === 'h') || (!H && ax === 'v');
    const ks = flow.map(k => outer(k, ax)); if (main) return pd + ks.reduce((a, b) => a + (b || 0), 0) + n.lay.gap * Math.max(0, flow.length - 1); return pd + Math.max(0, ...ks.map(v => v || 0)); };
  const outer = (k, ax) => { const v = size(k, ax); if (v == null) return null; if (!k.wrap) return v; const H = k._pm === 'H'; const extra = ((ax === 'h') === H) ? k.wrap.m : k.wrap.c; return v + extra; };
  const tag = (n, m) => { if (n.t === 'F') n.kids.forEach(k => { k._pm = n.lay.m; tag(k); }); }; tag(o);
  const place = (n, ax, ay, w, h, path, pbad) => { const e = n.ex; const d = Math.max(Math.abs(ax - e[0]), Math.abs(ay - e[1]), Math.abs(w - e[2]), Math.abs(h - e[3])); const bad = d > 1.2; if (bad && !pbad) diffs.push({ d: round(d), path: path + '/' + (n.name || n.t), got: [ax, ay, w, h].map(round), ex: e, lay: n.lay, sz: [n.sh, n.sv] }); if (bad) { ax = e[0]; ay = e[1]; w = e[2]; h = e[3]; }
    if (n.t !== 'F') return; const L = n.lay; const flow = n.kids.filter(k => !k.abs);
    n.kids.filter(k => k.abs).forEach(k => place(k, ax + k.x, ay + k.y, k.w, k.h, path + '/' + (n.name || 'F')));
    if (L.m === 'N') { flow.forEach(k => place(k, ax + k.x, ay + k.y, k.w, k.h, path + '/' + (n.name || 'F'))); return; }
    const H = L.m === 'H'; const iw = w - L.pad[3] - L.pad[1], ih = h - L.pad[0] - L.pad[2]; const mainLen = H ? iw : ih, crossLen = H ? ih : iw; const A = H ? 'h' : 'v', C = H ? 'v' : 'h';
    const ms = flow.map(k => outer(k, A)); const fills = ms.filter(v => v == null).length; const used = ms.reduce((a, b) => a + (b || 0), 0) + L.gap * Math.max(0, flow.length - 1); const each = fills ? Math.max(0, (mainLen - used) / fills) : 0;
    let pos = 0, gap = L.gap; if (fills) {} else if (L.pa === 'CENTER') pos = (mainLen - used) / 2; else if (L.pa === 'MAX') pos = mainLen - used; else if (L.pa === 'SB') { gap = flow.length > 1 ? (mainLen - used) / (flow.length - 1) : 0; if (flow.length === 1) pos = 0; }
    flow.forEach((k, i) => { const mo = ms[i] == null ? each : ms[i]; let co = outer(k, C); const cf = co == null; if (cf) co = crossLen; let cpos = 0; if (!cf) { if (L.ca === 'CENTER') cpos = (crossLen - co) / 2; else if (L.ca === 'MAX') cpos = crossLen - co; }
      const wm = k.wrap ? k.wrap.m : 0, wc = k.wrap ? k.wrap.c : 0; const km = mo - wm, kc = co - wc; const mx = (H ? ax + L.pad[3] : ay + L.pad[0]) + pos + wm, cx = (H ? ay + L.pad[0] : ax + L.pad[3]) + cpos + wc;
      if (H) place(k, mx, cx, km, kc, path + '/' + (n.name || 'F')); else place(k, cx, mx, kc, km, path + '/' + (n.name || 'F')); pos += mo + gap; }); };
  place(o, o.ex[0], o.ex[1], o.w, o.sv === 'HUG' ? size(o, 'v') : o.h, ''); return diffs; }
module.exports = { conv, resolve, sim, glyphs };
if (require.main === module) { const name = process.argv[2]; const raw = JSON.parse(fs.readFileSync(process.cwd() + '/captura/' + name + '.json', 'utf8')); conv.warn = {}; const INVm = (fs.existsSync(process.cwd() + '/telas.json') ? JSON.parse(fs.readFileSync(process.cwd() + '/telas.json', 'utf8')).telas : []).find(s => s.id === name) || {}; const o = conv(raw, { name, clipH: INVm.modal ? 1024 : 0 }); resolve(o, { h: 'FIXED', v: INVm.modal ? 'FIXED' : 'AUTO' }); const d = sim(o); let cnt = { F: 0, T: 0, I: 0, S: 0, G: 0, N: 0, wrap: 0 }; const w = n => { cnt[n.t]++; if (n.t === 'F' && n.lay.m === 'N' && n.kids.length) cnt.N++; if (n.wrap) cnt.wrap++; (n.kids || []).forEach(w); }; w(o); console.log(cnt, 'diffs', d.length); if (process.argv[4] === 'y') d.sort((a, b) => a.ex[1] - b.ex[1]); else d.sort((a, b) => b.d - a.d); d.slice(0, +process.argv[3] || 25).forEach(x => console.log(x.d, x.path.slice(-90), JSON.stringify(x.got), JSON.stringify(x.ex), x.sz, JSON.stringify(x.lay||''))); console.log(conv.warn); fs.mkdirSync(process.cwd() + '/spec', { recursive: true }); fs.writeFileSync(process.cwd() + '/spec/' + name + '.json', JSON.stringify(o)); }
