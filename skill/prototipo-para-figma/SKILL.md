---
name: prototipo-para-figma
description: Leva as telas de um protótipo que abre no navegador (artefato do Claude, link do Lovable, v0, Bolt ou ChatGPT, código local, Figma Make) para o Figma como frames editáveis com auto layout, fiéis ao protótipo. Use quando pedirem para passar, exportar ou reconstruir telas de um protótipo no Figma.
---

# Protótipo para Figma

Reconstrói no Figma, como frames editáveis com auto layout, as telas de um protótipo que roda no navegador. O método mede cada elemento renderizado (posição, tamanho, cor, fonte, borda, ícone, SVG), infere o auto layout a partir do CSS e monta tudo pelo conector oficial do Figma, conferindo as medidas no fim.

Não depende de design system. Ligar as telas aos componentes do arquivo é um passo separado, feito depois por quem cuida do design system.

## Antes de começar

Confira, e pare para pedir o que faltar:

1. **Ambiente que roda código** (Claude Code, Cowork ou outro com shell), com Node 18+, Python 3 e Playwright com Chromium (`npm install` em `scripts/` e `npx playwright install chromium`, se ainda não houver).
2. **Conector do Figma** ligado, com as ferramentas `use_figma` e `upload_assets`. Siga as instruções do próprio conector (por exemplo, `create_session` antes das outras chamadas e a skill `figma-use` antes do `use_figma`).
3. **Link do arquivo do Figma** e a página de destino, com permissão de edição.
4. **O protótipo** e o cenário (veja `referencias/cenarios.md`).

## Passo a passo

### 1. Servir o protótipo
Siga o cenário em `referencias/cenarios.md`. O objetivo é ter uma URL que o Chromium abra sem login: um servidor local (`python3 -m http.server 8765` na pasta do protótipo) ou um link publicado.

### 2. Montar o inventário de telas (`telas.json`)
Na pasta de trabalho, crie `telas.json` (modelo em `referencias/telas-modelo.json`). Para cada tela: `id`, `nome` (nome do frame no Figma), `secao` e `subsecao` (seções do Figma), `estado` (rótulo opcional acima da tela), `modal` (true quando a tela é um diálogo por cima da página: captura só a altura da janela) e `passos` para chegar ao estado:

- `{"clicar": "Texto do botão"}` ou `{"clicar": "#seletor"}`
- `{"preencher": ["#campo", "valor"]}`
- `{"tecla": "Escape"}`, `{"passarMouse": "#seletor"}`, `{"ir": "url"}`
- `{"js": "código que muda o estado da página"}` (útil em protótipo com botão de cenário)
- `{"esperar": 500}`

Antes de capturar, navegue pelo protótipo e liste todos os estados que valem uma tela: vazio, preenchido, erro, sucesso, menus abertos, modais. Mostre a lista à pessoa e confirme antes de seguir.

Elementos que não devem ir para o Figma (botão de cenário, barra de debug) entram em `ignorar` como seletor CSS, ou recebem o atributo `data-figma-ignore`.

### 3. Capturar, converter e conferir
Na pasta de trabalho:

```
node <skill>/scripts/capturar.js     # captura/<id>.json e .png
node <skill>/scripts/converter.js    # spec/<id>.json e a conferência das medidas
```

O `converter.js` simula o auto layout e compara com o navegador. "diferenças: 0" é o esperado. Se aparecerem diferenças grandes, abra o PNG da captura, entenda o caso e ajuste antes de ir ao Figma.

### 4. Planejar e empacotar
```
node <skill>/scripts/plano.js       # plano.json: seções, subseções e posições
node <skill>/scripts/empacotar.js   # lotes/secoes.png e lotes/lote-N.png + lote-N.args.json
```
Os dados vão em PNG porque o `use_figma` não recebe textos grandes: o PNG sobe pelo `upload_assets` e o código no Figma lê os bytes.

### 5. Montar no Figma
Para cada PNG, na ordem (primeiro `secoes.png`, depois os lotes):

1. Com `use_figma`, crie um retângulo temporário de 10 × 10 na página de destino e guarde o id.
2. Chame `upload_assets` com `count: 1` e `nodeIds: [id do retângulo]`, e faça o POST do PNG na URL devolvida (`curl -X POST -H "Content-Type: image/png" --data-binary @lotes/lote-N.png <url>`).
3. Rode `use_figma` com o conteúdo de `scripts/loader.js` seguido do trecho de `scripts/figma-montar.js`, trocando `ID_DA_PAGINA` (a página de destino; o código troca para ela a cada chamada, porque o `use_figma` sempre começa na primeira página), `ID_DO_RETANGULO` e `ARGS`:
   - seções: `{ "usePlan": true, "items": [] }`. Guarde o `made` devolvido (ids das seções).
   - lotes: o conteúdo de `lote-N.args.json` com `"made": <ids das seções>`.
4. Leia o resultado: `res` traz, por tela, quantos nós ficaram fora do lugar (`bad`) e as maiores diferenças; `fontes` lista as fontes trocadas por falta no Figma; `errs`, os erros.

Se uma chamada falhar, o Figma desfaz tudo daquela chamada. Corrija e rode de novo só aquele lote.

### 6. Conferir e entregar
- Tire um print de algumas telas com `node.screenshot()` dentro do `use_figma` (ou a ferramenta de screenshot do conector) e compare com `captura/<id>.png`.
- Apague retângulos temporários que tenham sobrado.
- Diga à pessoa, com clareza: quantas telas foram criadas e onde; fontes que foram trocadas; ícones que não foram desenhados; e o que você decidiu sozinho (nomes de seções, estados escolhidos).

## O que dá para esperar

- Texto real e editável, auto layout com espaçamentos e alinhamentos do CSS, bordas, raios, sombras, degradês lineares, SVG como vetor, tabelas, campos de formulário, checkbox, radio e select desenhados de forma nativa.
- Na maioria das telas, diferença de até 2 px contra o navegador.
- Limitações e soluções em `referencias/limitacoes.md`.

## Regras

- Nunca invente telas ou estados que o protótipo não tem.
- Não ligue componentes nem troque estilos por variáveis do arquivo sem a pessoa pedir; isso é outro passo.
- Não mexa no que já existe na página do Figma: crie as seções em área livre (`figma.x` e `figma.y` no `telas.json`).
