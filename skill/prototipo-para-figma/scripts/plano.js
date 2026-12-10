// Uso: node plano.js   Monta seções (secao > subsecao) e a posição de cada tela -> plano.json
const fs = require('fs');
const cfg = JSON.parse(fs.readFileSync('telas.json', 'utf8'));
const F = cfg.figma || {};
const X0 = F.x || 0; let Y = F.y || 0;
const plan = { refSec: F.refSecao || null, refSub: F.refSubsecao || null, refLabel: F.refRotulo || null, sections: [] };
const items = [];
const secoes = [...new Set(cfg.telas.map(t => t.secao || 'Telas'))];
secoes.forEach((sn, i) => {
  const telas = cfg.telas.filter(t => (t.secao || 'Telas') === sn);
  const subs = [...new Set(telas.map(t => t.subsecao || 'Fluxo'))];
  const sec = { key: 'S' + i, name: sn, x: X0, y: Y, subs: [] }; let sx = 200, maxH = 0;
  subs.forEach((un, j) => {
    const sub = { key: 'S' + i + '_' + j, name: un, x: sx, y: 200, labels: [] }; let y = 200, maxW = 0;
    telas.filter(t => (t.subsecao || 'Fluxo') === un).forEach((t, k) => {
      const raw = JSON.parse(fs.readFileSync('captura/' + t.id + '.json', 'utf8'));
      const h = t.modal ? (t.altura || cfg.altura || 1024) : raw.sh; maxW = Math.max(maxW, raw.sw);
      if (k > 0) { y += 120; if (t.estado) { sub.labels.push({ text: t.estado, x: 200, y }); y += 48; } }
      items.push({ name: t.id, label: t.nome || t.id, parentKey: sub.key, x: 200, y }); y += h;
    });
    sub.w = maxW + 400; sub.h = y + 200; sx += sub.w + 200; maxH = Math.max(maxH, sub.h); sec.subs.push(sub);
  });
  sec.w = sx; sec.h = maxH + 400; Y += sec.h + 800; plan.sections.push(sec);
});
fs.writeFileSync('plano.json', JSON.stringify({ plan, items }, null, 1));
console.log(plan.sections.map(s => s.name + ': ' + s.subs.length + ' subseções').join('\n'), '\ntelas:', items.length);
