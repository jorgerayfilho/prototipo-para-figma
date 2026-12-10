// Uso: node converter.js [id ...]   captura/<id>.json -> spec/<id>.json (auto layout) e confere as medidas.
const fs = require('fs');
const { conv, resolve, sim } = require('./conv.js');
const cfg = JSON.parse(fs.readFileSync('telas.json', 'utf8'));
if (cfg.fonteReserva) process.env.FONTE_RESERVA = cfg.fonteReserva;
if (cfg.fonteIconesSvg) process.env.FONTE_ICONES_SVG = require('path').resolve(cfg.fonteIconesSvg);
const so = process.argv.slice(2);
fs.mkdirSync('spec', { recursive: true });
for (const tela of cfg.telas) {
  if (so.length && !so.includes(tela.id)) continue;
  const raw = JSON.parse(fs.readFileSync('captura/' + tela.id + '.json', 'utf8'));
  conv.warn = {};
  const alt = tela.altura || cfg.altura || 1024;
  const o = conv(raw, { name: tela.id, clipH: tela.modal ? alt : 0 });
  resolve(o, { h: 'FIXED', v: tela.modal ? 'FIXED' : 'AUTO' });
  const d = sim(o);
  fs.writeFileSync('spec/' + tela.id + '.json', JSON.stringify(o));
  const maior = d.length ? Math.max(...d.map(x => x.d)) : 0;
  console.log(tela.id.padEnd(28), 'diferenças:', d.length, d.length ? '(maior ' + Math.round(maior) + ' px)' : '', Object.keys(conv.warn).length ? 'avisos: ' + Object.keys(conv.warn).join(', ') : '');
}
