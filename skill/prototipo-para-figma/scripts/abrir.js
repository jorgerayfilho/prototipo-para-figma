// Abre uma tela do protótipo no Chromium (Playwright) e devolve { b, p }.
const { chromium } = require('playwright');
const path = require('path');
exports.abrir = async (cfg, tela) => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: tela.largura || cfg.largura || 1440, height: tela.altura || cfg.altura || 1024 } });
  const p = await ctx.newPage();
  // "substituir": { "trecho-da-url": "arquivo/local.js" } troca arquivos externos por cópias locais (útil sem internet).
  if (cfg.substituir) await p.route('**/*', r => {
    const u = r.request().url();
    for (const [trecho, arq] of Object.entries(cfg.substituir)) if (u.includes(trecho)) return r.fulfill({ path: path.resolve(arq) });
    return r.continue();
  });
  p.on('console', m => { if (m.type() === 'error') console.log('  erro na página:', m.text().slice(0, 200)); });
  await p.goto(tela.url || cfg.url, { waitUntil: 'networkidle', timeout: 60000 }).catch(e => console.log('  aviso ao carregar:', e.message.slice(0, 120)));
  await p.waitForTimeout(cfg.espera || 1500);
  return { b, p };
};
