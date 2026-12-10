// Uso: node empacotar.js   Empacota builder + specs em lotes PNG (o use_figma não recebe dados grandes).
// Gera lotes/secoes.png (só o plano) e lotes/lote-N.png + lote-N.args.json.
const fs = require('fs'), cp = require('child_process');
const { glyphs } = require('./conv.js');
const cfg = JSON.parse(fs.readFileSync('telas.json', 'utf8'));
if (cfg.fonteIconesSvg) process.env.FONTE_ICONES_SVG = require('path').resolve(cfg.fonteIconesSvg);
const P = JSON.parse(fs.readFileSync('plano.json', 'utf8'));
const code = fs.readFileSync(__dirname + '/builder.js', 'utf8');
const LIM = cfg.limiteLote || 700000;
fs.mkdirSync('lotes', { recursive: true });
const png = (nome, obj) => { const j = 'lotes/' + nome + '.json'; fs.writeFileSync(j, JSON.stringify(obj).replace(/[\u007f-￿]/g, c => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0'))); cp.execSync('python3 "' + __dirname + '/pngpack.py" ' + j + ' lotes/' + nome + '.png'); fs.unlinkSync(j); return fs.statSync('lotes/' + nome + '.png').size; };
png('secoes', { code, gly: { g: {} }, screens: {}, plan: P.plan });
const G = glyphs();
let lote = [], tam = 0, n = 0;
const fecha = () => {
  if (!lote.length) return;
  const screens = {}, used = new Set();
  for (const it of lote) { const o = JSON.parse(fs.readFileSync('spec/' + it.name + '.json', 'utf8')); const w = x => { if (x.t === 'I') used.add(x.gl); (x.kids || []).forEach(w); }; w(o); screens[it.name] = o; }
  const gly = { upm: G.upm, asc: G.asc, g: {} }; for (const c of used) if (G.g[c]) gly.g[c] = { d: G.g[c].d, adv: G.g[c].adv };
  const bytes = png('lote-' + n, { code, gly, screens });
  fs.writeFileSync('lotes/lote-' + n + '.args.json', JSON.stringify({ items: lote, fonteReserva: cfg.fonteReserva || 'Roboto' }));
  console.log('lote-' + n, lote.map(x => x.name).join(', '), '(' + Math.round(bytes / 1024) + ' KB)');
  n++; lote = []; tam = 0;
};
for (const it of P.items) { const s = fs.statSync('spec/' + it.name + '.json').size; if (lote.length && (tam + s > LIM || lote.length >= 8)) fecha(); lote.push(it); tam += s; }
fecha();
