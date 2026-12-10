// MODELO do código para o use_figma. O Claude monta a chamada assim:
//   1. Cola o conteúdo inteiro de loader.js no começo do código.
//   2. Cola este trecho logo depois, trocando ID_DA_PAGINA, ID_DO_RETANGULO e ARGS.
// ID_DO_RETANGULO: o retângulo temporário que recebeu o PNG do lote pelo upload_assets.
// ARGS: o conteúdo de lotes/lote-N.args.json, com "made" (ids das seções devolvidos pela chamada das seções).
//   Para criar as seções: use o PNG lotes/secoes.png e ARGS = { "usePlan": true, "items": [] }.
const pagina = await figma.getNodeByIdAsync('ID_DA_PAGINA');
if (!pagina || pagina.type !== 'PAGE') throw new Error('página não encontrada');
await figma.setCurrentPageAsync(pagina);
const no = await figma.getNodeByIdAsync('ID_DO_RETANGULO');
const D = await __load(no.fills[0].imageHash);
const A = ARGS;
const montar = new Function('figma', 'D', 'A', D.code + '\nreturn __main(figma, D, A);');
const r = await montar(figma, D, A);
no.remove();
return r;
