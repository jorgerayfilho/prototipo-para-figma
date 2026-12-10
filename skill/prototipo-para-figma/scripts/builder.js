// Figma-side builder. Entry: __main(figma, D, A). D = {gly, screens:{name:spec}}, A = {parentId, items:[{name, x, y, label}], img:{src:hash}}
async function __main(figma, D, A) {
  const t0 = Date.now();
  const rgb = c => ({ r: c[0] / 255, g: c[1] / 255, b: c[2] / 255 });
  const solid = c => ({ type: 'SOLID', color: rgb(c), opacity: c[3] == null ? 1 : c[3] });
  const grad = (f, w, h) => { const a = f.ang * Math.PI / 180, dx = Math.sin(a), dy = -Math.cos(a), L = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)); const sx = (w / 2 - dx * L / 2) / w, sy = (h / 2 - dy * L / 2) / h, vx = dx * L / w, vy = dy * L / h, px = -dy * L / w, py = dx * L / h; const m = [[vx, px, sx - 0.5 * px], [vy, py, sy - 0.5 * py]]; const det = m[0][0] * m[1][1] - m[0][1] * m[1][0]; const i00 = m[1][1] / det, i01 = -m[0][1] / det, i10 = -m[1][0] / det, i11 = m[0][0] / det; const tr = [[i00, i01, -(i00 * m[0][2] + i01 * m[1][2])], [i10, i11, -(i10 * m[0][2] + i11 * m[1][2])]]; return { type: 'GRADIENT_LINEAR', gradientTransform: tr, gradientStops: f.stops.map(s => ({ position: s.p, color: { r: s.c[0] / 255, g: s.c[1] / 255, b: s.c[2] / 255, a: s.c[3] == null ? 1 : s.c[3] } })) }; };
  const fonts = new Set(); const collect = o => { if (o.t === 'T') { fonts.add(o.st.fam + '|' + o.st.sty); (o.runs || []).forEach(r => fonts.add(r.st.fam + '|' + r.st.sty)); } (o.kids || []).forEach(collect); };
  if (!A.items) A.items = D.items; if (A.usePlan) A.plan = D.plan;
  const items = A.items; items.forEach(it => collect(D.screens[it.name]));
  const FMAP = {}; const RES = A.fonteReserva || 'Roboto'; const tryF = async f => { try { await figma.loadFontAsync(f); return true; } catch (e) { return false; } };
  const ALT = { Thin: ['Thin', 'ExtraLight', 'Extra Light', 'Light', 'Regular'], ExtraLight: ['ExtraLight', 'Extra Light', 'Light', 'Regular'], Light: ['Light', 'Regular'], Regular: ['Regular'], Medium: ['Medium', 'Regular'], SemiBold: ['SemiBold', 'Semi Bold', 'Bold'], Bold: ['Bold'], ExtraBold: ['ExtraBold', 'Extra Bold', 'Bold'], Black: ['Black', 'Heavy', 'ExtraBold', 'Extra Bold', 'Bold'] };
  const fontWarn = [];
  for (const f of fonts) { const [family, style] = f.split('|'); const it = / Italic$/.test(style); const base = style.replace(/ Italic$/, ''); const sts = (ALT[base] || [base, 'Regular']).map(x => it ? (x === 'Regular' ? 'Italic' : x + ' Italic') : x); let ok = null;
    for (const fam of [family, RES]) { for (const st of sts) { if (await tryF({ family: fam, style: st })) { ok = { family: fam, style: st }; break; } } if (ok) break; }
    if (!ok) { ok = { family: RES, style: 'Regular' }; await tryF(ok); } if (ok.family !== family || ok.style !== style) fontWarn.push(f + ' -> ' + ok.family + ' ' + ok.style); FMAP[f] = ok; }
  const FM = (fam, sty) => FMAP[fam + '|' + sty] || { family: fam, style: sty };
  const multi = []; let tracked = 0;
  const iconCache = {}; const errs = []; let count = 0; const idOf = new Map();
  const mkIcon = o => { const key = o.gl + '|' + o.c.join(',') + '|' + o.w + '|' + o.h; let n; if (iconCache[key]) n = iconCache[key].clone(); else { const g = D.gly.g[o.gl]; if (!g) { n = figma.createFrame(); n.resize(Math.max(o.w, 1), Math.max(o.h, 1)); n.fills = []; } else { const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + o.w + '" height="' + o.h + '" viewBox="0 0 ' + g.adv + ' ' + D.gly.upm + '"><path transform="translate(0,' + D.gly.asc + ') scale(1,-1)" d="' + g.d + '" fill="rgb(' + o.c[0] + ',' + o.c[1] + ',' + o.c[2] + ')"' + (o.c[3] < 1 ? ' fill-opacity="' + o.c[3] + '"' : '') + '/></svg>'; n = figma.createNodeFromSvg(svg); } iconCache[key] = n; } n.name = o.name || 'Ícone'; return n; };
  const place = (node, o, parent, sh, sv) => { parent.appendChild(node); const pal = parent.type !== 'SECTION' && parent.type !== 'PAGE' && parent.layoutMode && parent.layoutMode !== 'NONE'; if (o.abs && pal) node.layoutPositioning = 'ABSOLUTE'; if (o.abs || !pal) { node.x = o.x; node.y = o.y; } if (pal && !o.abs) { if (sh === 'FILL') node.layoutSizingHorizontal = 'FILL'; if (sv === 'FILL') node.layoutSizingVertical = 'FILL'; } };
  const build = (o, parent, pm) => {
    count++;
    if (o.wrap) { const W = figma.createFrame(); W.name = 'Espaçamento'; W.fills = []; W.clipsContent = false; W.layoutMode = pm === 'H' ? 'HORIZONTAL' : 'VERTICAL'; W.strokesIncludedInLayout = false; if (pm === 'H') { W.paddingLeft = o.wrap.m; W.paddingTop = o.wrap.c; } else { W.paddingTop = o.wrap.m; W.paddingLeft = o.wrap.c; } parent.appendChild(W); const wr = o.wr || { sh: 'HUG', sv: 'HUG' }; const o2 = Object.assign({}, o, { wrap: null }); build(o2, W, pm === 'H' ? 'H' : 'V'); idOf.set(o, idOf.get(o2)); W.layoutSizingHorizontal = wr.sh; W.layoutSizingVertical = wr.sv; return W; }
    let n;
    if (o.t === 'T') { const st = o.st; n = figma.createText(); n.fontName = FM(st.fam, st.sty); n.characters = o.chars; n.fontSize = st.fs; n.lineHeight = { unit: 'PIXELS', value: Math.round(st.lh) }; if (st.ls) n.letterSpacing = { unit: 'PIXELS', value: st.ls }; n.fills = [solid(st.c)]; if (st.td === 'U') n.textDecoration = 'UNDERLINE'; if (st.td === 'S') n.textDecoration = 'STRIKETHROUGH'; n.textAlignHorizontal = o.al === 'C' ? 'CENTER' : o.al === 'R' ? 'RIGHT' : 'LEFT';
      if (o.runs) for (const r of o.runs) { if (r.e <= r.s) continue; const s2 = r.st; if (s2.fam !== st.fam || s2.sty !== st.sty) n.setRangeFontName(r.s, r.e, FM(s2.fam, s2.sty)); if (s2.fs !== st.fs) n.setRangeFontSize(r.s, r.e, s2.fs); if (s2.c.join() !== st.c.join()) n.setRangeFills(r.s, r.e, [solid(s2.c)]); if (s2.td !== st.td) n.setRangeTextDecoration(r.s, r.e, s2.td === 'U' ? 'UNDERLINE' : s2.td === 'S' ? 'STRIKETHROUGH' : 'NONE'); }
      if (o.rs === 'WH') { n.textAutoResize = 'WIDTH_AND_HEIGHT'; place(n, o, parent, 'HUG', 'HUG'); }
      else if (o.rs === 'T') { n.textAutoResize = 'NONE'; n.resize(Math.max(1, o.w), Math.max(1, o.h)); n.textTruncation = 'ENDING'; place(n, o, parent, o.sh, 'FIXED'); }
      else { n.resize(Math.max(1, Math.ceil(o.w + 0.4)), Math.max(1, o.h)); n.textAutoResize = 'HEIGHT'; place(n, o, parent, o.sh, 'HUG'); }
      if (o.rs === 'H') multi.push([n, o]);
      idOf.set(o, n); return n; }
    if (o.t === 'I') { n = mkIcon(o); place(n, o, parent, 'FIXED', 'FIXED'); idOf.set(o, n); return n; }
    if (o.t === 'S') { try { n = figma.createNodeFromSvg(o.svg); } catch (e) { errs.push('svg:' + e.message); n = figma.createFrame(); n.resize(Math.max(1, o.w), Math.max(1, o.h)); } n.name = o.name || 'Vetor'; place(n, o, parent, 'FIXED', 'FIXED'); idOf.set(o, n); return n; }
    if (o.t === 'G') { n = figma.createRectangle(); n.resize(Math.max(1, o.w), Math.max(1, o.h)); const h = A.img && A.img[o.src]; n.fills = h ? [{ type: 'IMAGE', imageHash: h, scaleMode: 'FIT' }] : [solid([203, 213, 225, 1])]; n.name = o.name || 'Imagem'; place(n, o, parent, 'FIXED', 'FIXED'); idOf.set(o, n); return n; }
    n = figma.createFrame(); n.name = o.name || (o.tag === 'row' ? 'Linha' : 'Frame'); n.clipsContent = !!o.clip;
    n.fills = (o.fills || []).map(f => f.t === 'S' ? solid(f.c) : grad(f, o.w, o.h));
    if (o.stroke) { n.strokes = [solid(o.stroke.c)]; n.strokeAlign = 'INSIDE'; const w = o.stroke.w; if (w[0] === w[1] && w[1] === w[2] && w[2] === w[3]) n.strokeWeight = w[0]; else { n.strokeTopWeight = w[0]; n.strokeRightWeight = w[1]; n.strokeBottomWeight = w[2]; n.strokeLeftWeight = w[3]; } if (o.stroke.dash) n.dashPattern = Array.isArray(o.stroke.dash) ? o.stroke.dash : o.stroke.dash === 1 ? [4, 4] : [1, 3]; }
    if (o.rad) { const r = o.rad; if (r[0] === r[1] && r[1] === r[2] && r[2] === r[3]) n.cornerRadius = r[0]; else { n.topLeftRadius = r[0]; n.topRightRadius = r[1]; n.bottomRightRadius = r[2]; n.bottomLeftRadius = r[3]; } }
    if (o.fx) n.effects = o.fx.map(e => ({ type: e.inset ? 'INNER_SHADOW' : 'DROP_SHADOW', color: { r: e.c[0] / 255, g: e.c[1] / 255, b: e.c[2] / 255, a: e.c[3] }, offset: { x: e.x, y: e.y }, radius: e.b, spread: e.sp, visible: true, blendMode: 'NORMAL' }));
    if (o.op != null) n.opacity = o.op;
    const L = o.lay;
    if (L.m !== 'N') { n.layoutMode = L.m === 'H' ? 'HORIZONTAL' : 'VERTICAL'; n.strokesIncludedInLayout = false; n.paddingTop = L.pad[0]; n.paddingRight = L.pad[1]; n.paddingBottom = L.pad[2]; n.paddingLeft = L.pad[3]; n.itemSpacing = L.gap || 0; n.primaryAxisAlignItems = L.pa === 'SB' ? 'SPACE_BETWEEN' : L.pa === 'CENTER' ? 'CENTER' : L.pa === 'MAX' ? 'MAX' : 'MIN'; n.counterAxisAlignItems = L.ca === 'CENTER' ? 'CENTER' : L.ca === 'MAX' ? 'MAX' : L.ca === 'BASELINE' ? 'BASELINE' : 'MIN'; }
    n.resize(Math.max(0.01, o.w), Math.max(0.01, o.h));
    place(n, o, parent, o.sh, o.sv);
    for (const k of o.kids || []) { try { build(k, n, L.m); } catch (e) { errs.push((k.name || k.t) + ':' + e.message); } }
    if (L.m !== 'N') { if (o.sh === 'HUG') n.layoutSizingHorizontal = 'HUG'; if (o.sv === 'HUG') n.layoutSizingVertical = 'HUG'; }
    idOf.set(o, n); return n;
  };
  // optional: create sections/labels from a plan
  const made = Object.assign({}, A.made || {});
  if (A.plan) { const P = A.plan; const pg = figma.currentPage; let subFill = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.5 }], secFill = [{ type: 'SOLID', color: rgb([203, 213, 225]) }]; let lab = null;
    try { const s0 = await figma.getNodeByIdAsync(P.refSub); if (s0 && s0.type === 'SECTION') subFill = JSON.parse(JSON.stringify(s0.fills)); const s1 = await figma.getNodeByIdAsync(P.refSec); if (s1 && s1.type === 'SECTION') secFill = JSON.parse(JSON.stringify(s1.fills)); lab = await figma.getNodeByIdAsync(P.refLabel); } catch (e) { errs.push('ref:' + e.message); }
    let lf = { family: RES, style: 'Bold' }, lsz = 24, lfill = [solid([51, 65, 85, 1])]; if (lab && lab.type === 'TEXT' && lab.fontName !== figma.mixed) { lf = lab.fontName; lsz = lab.fontSize; lfill = JSON.parse(JSON.stringify(lab.fills)); } await figma.loadFontAsync(lf);
    for (const sec of P.sections) { const S = figma.createSection(); S.name = sec.name; pg.appendChild(S); S.x = sec.x; S.y = sec.y; S.resizeWithoutConstraints(sec.w, sec.h); S.fills = secFill; made[sec.key] = S.id;
      for (const sub of sec.subs) { const U = figma.createSection(); U.name = sub.name; S.appendChild(U); U.x = sub.x; U.y = sub.y; U.resizeWithoutConstraints(sub.w, sub.h); U.fills = subFill; made[sub.key] = U.id;
        for (const l of sub.labels) { const t = figma.createText(); t.fontName = lf; t.fontSize = lsz; t.characters = l.text; t.fills = lfill; U.appendChild(t); t.x = l.x; t.y = l.y; } } }
    if (!A.items || !A.items.length) return { made, errs }; }
  const parent = A.parentId ? await figma.getNodeByIdAsync(A.parentId) : null;
  for (const id of A.remove || []) { const x = await figma.getNodeByIdAsync(id); if (x && !x.removed) x.remove(); }
  const res = []; const strays = []; const before = new Set(figma.currentPage.children.map(c => c.id));
  for (const it of items) { const spec = D.screens[it.name]; const o = Object.assign({}, spec, { x: it.x, y: it.y, abs: 0 }); let root; try { const par = it.parentId ? await figma.getNodeByIdAsync(it.parentId) : it.parentKey && made[it.parentKey] ? await figma.getNodeByIdAsync(made[it.parentKey]) : parent; if (!par) throw new Error('parent not found ' + it.name); root = build(o, par, 'N'); } catch (e) { const pg = figma.currentPage; for (const c of pg.children.slice()) { if (!before.has(c.id)) c.remove(); } throw e; } root.name = it.label || it.name; root.x = it.x; root.y = it.y; for (const c of figma.currentPage.children.slice()) { if (!before.has(c.id) && c.id !== root.id) { strays.push(c.name); c.remove(); } } before.add(root.id);
    // multi-line texts that wrapped into more lines than in the browser: tighten tracking slightly until they match
    for (const [tn, to] of multi) { if (tn.removed) continue; const lhp = Math.round(to.st.lh); if (tn.height > to.n * lhp + 2) { for (const ls of [-0.1, -0.2, -0.35, -0.5]) { tn.letterSpacing = { unit: 'PIXELS', value: (to.st.ls || 0) + ls }; if (tn.height <= to.n * lhp + 2) break; } tracked++; } } multi.length = 0;
    // verify (relative position + size; leaf-most causes) and text width stats
    const diffs = []; let total = 0; const tw = {};
    const box = n => n.absoluteBoundingBox;
    const chk = (s, ps, path) => { const n = idOf.get(s); total++; if (!n || n.removed) return false; const b = box(n); if (!b) return false; const pn = ps ? idOf.get(ps) : null; const pb = pn ? box(pn) : null; const rel = pb ? [b.x - pb.x, b.y - pb.y] : [0, 0]; const erel = ps ? [s.ex[0] - ps.ex[0], s.ex[1] - ps.ex[1]] : [0, 0]; const dp = Math.max(Math.abs(rel[0] - erel[0]), Math.abs(rel[1] - erel[1])); const ds = Math.max(Math.abs(b.width - s.ex[2]), Math.abs(b.height - s.ex[3]));
      if (s.t === 'T') { const k = s.st.sty + ' ' + s.st.fs; const q = tw[k] || (tw[k] = [0, 0, 0]); q[0]++; q[1] += b.width - s.ex[2]; q[2] = Math.max(q[2], Math.abs(b.width - s.ex[2])); }
      let kidBad = false; (s.kids || []).forEach(k => { if (chk(k, s, path + '/' + (s.name || s.t))) kidBad = true; });
      const tol = A.tol || 1.5; const trunc = s.t === 'T' && s.rs === 'T' && b.width <= s.ex[2] + 1 && Math.abs(b.height - s.ex[3]) < tol; const bad = !trunc && (dp > tol || ds > tol); if (bad && !(kidBad && dp <= tol)) diffs.push([Math.round(Math.max(dp, ds) * 10) / 10, (path + '/' + (s.name || (s.t === 'T' ? s.chars.slice(0, 24) : s.t))).slice(-80), [rel[0], rel[1], b.width, b.height].map(v => Math.round(v * 10) / 10).join(','), [erel[0], erel[1], s.ex[2], s.ex[3]].map(v => Math.round(v * 10) / 10).join(','), s.t + ':' + (s.sh || '') + '/' + (s.sv || '') + (s.t === 'T' ? ':' + s.rs + ':' + s.st.sty : s.t === 'F' ? ':' + s.lay.m + s.lay.pa + s.lay.ca : '')]); return bad; };
    chk(o, null, ''); diffs.sort((a, b) => b[0] - a[0]); for (const k in tw) { tw[k][1] = Math.round(tw[k][1] / tw[k][0] * 100) / 100; tw[k][2] = Math.round(tw[k][2] * 10) / 10; }
    res.push({ name: it.name, id: root.id, w: root.width, h: root.height, exH: spec.h, total, bad: diffs.length, tw, diffs: diffs.slice(0, A.maxDiffs || 30) }); }
  return { ms: Date.now() - t0, made, count, tracked, errs: errs.slice(0, 20), strays, fontes: fontWarn, res };
}
