// Uso: node capturar.js [id ...]   (lê telas.json da pasta atual; grava captura/<id>.json e .png)
const fs = require('fs');
const { abrir } = require('./abrir.js');
const cfg = JSON.parse(fs.readFileSync('telas.json', 'utf8'));
const so = process.argv.slice(2);
const SER = fs.readFileSync(__dirname + '/ser.js', 'utf8');

const passo = async (p, s) => {
  const t = 600;
  if (s.clicar) {
    if (/^[.#\[]|^[a-z]+\[/.test(s.clicar)) { await p.click(s.clicar).catch(() => console.log('  não achei', s.clicar)); }
    else {
      const ok = await p.evaluate(txt => {
        const els = [...document.querySelectorAll('button,a,[role=button],[role=tab],[role=menuitem],[role=option],[role=radio],[role=checkbox],label,summary,li,tr')]
          .filter(e => e.offsetParent !== null && (((e.innerText || '').trim().replace(/\s+/g, ' ').startsWith(txt)) || (e.getAttribute('aria-label') || '').startsWith(txt)));
        els.sort((a, b) => (a.innerText || '').length - (b.innerText || '').length);
        if (els[0]) { els[0].click(); return true; } return false;
      }, s.clicar);
      if (!ok) console.log('  não achei o texto', s.clicar);
    }
    await p.waitForTimeout(t);
  }
  if (s.preencher) { await p.fill(s.preencher[0], s.preencher[1]).catch(() => console.log('  não preenchi', s.preencher[0])); await p.waitForTimeout(200); }
  if (s.tecla) { await p.keyboard.press(s.tecla); await p.waitForTimeout(t); }
  if (s.passarMouse) { await p.hover(s.passarMouse).catch(() => {}); await p.waitForTimeout(t); }
  if (s.ir) { await p.goto(s.ir, { waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(t); }
  if (s.js) { await p.evaluate(s.js); await p.waitForTimeout(t); }
  if (s.esperar) await p.waitForTimeout(s.esperar);
};

(async () => {
  fs.mkdirSync('captura', { recursive: true });
  for (const tela of cfg.telas) {
    if (so.length && !so.includes(tela.id)) continue;
    const { b, p } = await abrir(cfg, tela);
    try { for (const s of tela.passos || []) await passo(p, s); } catch (e) { console.log('  erro nos passos', tela.id, e.message); }
    await p.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); });
    await p.mouse.move(2, 2);
    await p.addStyleTag({ content: '*{scrollbar-width:none} ::-webkit-scrollbar{display:none}' + (cfg.ignorar ? cfg.ignorar + '{display:none!important}' : '') }).catch(() => {});
    await p.evaluate(() => window.scrollTo(0, 0));
    // Página inteira: aumenta a altura da janela até caber tudo. Modal: mantém a altura da janela.
    if (!tela.modal) {
      let h = await p.evaluate(() => document.documentElement.scrollHeight);
      h = Math.max(tela.altura || cfg.altura || 900, h);
      await p.setViewportSize({ width: tela.largura || cfg.largura || 1440, height: h }); await p.waitForTimeout(300);
      const h2 = await p.evaluate(() => document.documentElement.scrollHeight);
      if (h2 !== h) { await p.setViewportSize({ width: tela.largura || cfg.largura || 1440, height: h2 }); await p.waitForTimeout(300); }
    }
    await p.evaluate(sel => { window.__SER_IGNORE = sel; }, cfg.ignorar || '[data-figma-ignore]');
    await p.evaluate(SER);
    const d = await p.evaluate(() => window.__ser());
    fs.writeFileSync('captura/' + tela.id + '.json', JSON.stringify(d));
    await p.screenshot({ path: 'captura/' + tela.id + '.png' });
    console.log('capturada', tela.id.padEnd(28), d.sw + 'x' + d.sh);
    await b.close();
  }
})();
