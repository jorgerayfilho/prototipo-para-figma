# Protótipo para Figma

**Do protótipo feito com IA para frames editáveis no Figma, com auto layout, sem redesenhar nada.**

Uma skill para o Claude que pega as telas de um protótipo que roda no navegador (um artefato do Claude, um link do Lovable, do v0 ou do ChatGPT, um projeto local, o código do Figma Make) e reconstrói cada uma no Figma como frames editáveis, com auto layout, textos reais e ícones em vetor.

---

## Comece aqui: passo a passo bem simples

Pense assim: o Claude é um ajudante que sabe copiar desenhos. A skill é o caderno de instruções que ensina ele a copiar o seu protótipo para dentro do Figma.

1. **Pegue o caderno.** Baixe o arquivo `prototipo-para-figma.skill` na página de [Releases](../../releases) (ou o ZIP do repositório).
2. **Entregue o caderno ao Claude.** No Claude (app ou site), vá em **Configurações › Capacidades › Skills** e envie o arquivo.
3. **Deixe o Claude entrar no Figma.** Em **Configurações › Conectores**, ligue o **Figma** e entre com a sua conta.
4. **Separe dois links.** O link do protótipo (o que abre no navegador) e o link do arquivo do Figma onde as telas vão ficar.
5. **Cole o pedido abaixo** numa conversa nova, troque o que está entre `< >` e aperte Enter.
6. **Responda quando ele perguntar.** Ele mostra a lista de telas que achou; você confirma ou corrige.
7. **Abra o Figma.** As telas aparecem na página que você escolheu, organizadas em seções.

### Pedido pronto para copiar

```text
Use a skill prototipo-para-figma.

Protótipo: <link do protótipo, ou "o artefato desta conversa">
Arquivo do Figma: <link do arquivo do Figma>
Página de destino: <nome da página, ex.: "Telas do protótipo">
Largura das telas: 1440

Telas que quero (se eu não listar, descubra e me mostre antes de capturar):
- <nome da tela 1>
- <nome da tela 2, com o que precisa clicar para chegar nela>

Antes de montar no Figma, me mostre a lista de telas e estados para eu confirmar.
No fim, me diga quantas telas criou, onde estão, quais fontes trocou e o que decidiu sozinho.
```

> A skill não roda sozinha: ela só ensina o Claude. Quem dá a partida é esse pedido.

### Repositório ou arquivo `.skill`?

São a mesma coisa em dois formatos:

- **O repositório** (esta página) é a fonte: README, exemplo, licença e a pasta `skill/prototipo-para-figma`. É ele que vai para o GitHub.
- **O arquivo `.skill`** é só a pasta `skill/prototipo-para-figma` compactada, pronta para enviar ao Claude. Publique-o como anexo de uma *Release* para quem não quer mexer em pastas.

## Por que isso existe

Hoje dá para prototipar muito rápido com IA. O problema vem depois: o time de design trabalha e documenta no Figma, e o protótipo está em código. Recriar cada tela à mão leva dias, e plugins que "importam" um site costumam entregar camadas soltas, sem auto layout, difíceis de editar.

Num projeto real, eu precisava levar 47 telas de um protótipo em código para o arquivo do Figma do time, para a designer seguir com o refino e ligar aos componentes. Em vez de redesenhar, montei com o Claude um método que mede a tela no navegador e reconstrói a mesma estrutura no Figma. As 47 telas ficaram com diferença de até 2 px na maioria, e editáveis de verdade.

Esta skill é esse método, generalizado para qualquer protótipo.

## O que você recebe

- Frames com **auto layout** inferido do CSS (direção, espaçamento, padding, alinhamento, preencher ou abraçar o conteúdo).
- **Texto real**, com fonte, peso, tamanho, altura de linha e cor.
- **Ícones e ilustrações em vetor** (SVG), bordas, raios, sombras e degradês.
- **Formulários desenhados de forma nativa**: campos, checkbox, radio, select.
- **Seções organizadas** no Figma por fluxo e por estado, com o nome de cada tela.
- Uma **conferência automática**: o Claude compara cada elemento com o navegador e diz o que ficou fora do lugar.

O que ela não faz: ligar as telas aos componentes do seu design system. Esse é o passo seguinte, feito por quem cuida do design system.

## Como funciona

```
Protótipo no navegador ──► 1. Captura ──► 2. Conversão ──► 3. Montagem no Figma
 (artefato, link,           mede cada       infere o          cria frames, textos e
  código local)             elemento        auto layout e     vetores pelo conector
                                            confere           oficial e confere de novo
```

1. **Captura.** O Claude abre o protótipo num Chromium, chega em cada estado (clicando, preenchendo, abrindo modais) e mede todos os elementos visíveis.
2. **Conversão.** Os dados viram uma especificação com auto layout. Antes de ir ao Figma, um simulador confere se o auto layout reproduz as posições do navegador.
3. **Montagem.** A especificação vai ao Figma em lotes e um script monta os frames pelo conector oficial do Figma. No fim, ele mede de novo e informa as diferenças.

## Cenários

| De onde vem o protótipo | Funciona? |
|---|---|
| Artefato do Claude | Sim, é o caminho mais direto |
| Link publicado (Lovable, v0, Bolt, ChatGPT, Vercel, Netlify) | Sim, se abrir sem login |
| Código local (React, Vue, HTML) | Sim |
| Figma Make | Sim, exportando o código |

Detalhes de cada um em [`skill/prototipo-para-figma/referencias/cenarios.md`](skill/prototipo-para-figma/referencias/cenarios.md).

## O que você vai precisar

- **Claude com ambiente que roda código**: Claude Code ou Cowork.
- **Conector do Figma** ligado ao Claude, com permissão de edição no arquivo de destino.
- **Node 18+, Python 3 e Playwright com Chromium** no ambiente (o Claude instala se faltar).

## Como instalar

**Claude Code**
```bash
git clone https://github.com/<seu-usuario>/prototipo-para-figma.git
cp -r prototipo-para-figma/skill/prototipo-para-figma ~/.claude/skills/
cd ~/.claude/skills/prototipo-para-figma/scripts && npm install && npx playwright install chromium
```

**Claude.ai ou Cowork**
1. Baixe o repositório como ZIP (botão **Code › Download ZIP**).
2. Compacte só a pasta `skill/prototipo-para-figma` num ZIP.
3. Em **Configurações › Capacidades › Skills**, envie esse ZIP.

## Primeiro uso

Com a skill instalada e o conector do Figma ligado, peça ao Claude:

> Leva as telas deste protótipo para o Figma: `<link do protótipo>`.
> Arquivo de destino: `<link do Figma>`, página "Telas do protótipo".

O Claude vai:
1. abrir o protótipo e listar as telas e os estados que encontrou, para você confirmar;
2. capturar e converter, mostrando a conferência de cada tela;
3. montar tudo no Figma, em seções por fluxo;
4. devolver um resumo com o que foi criado e o que precisa de atenção.

Para testar sem um projeto real, use a pasta [`exemplo/`](exemplo): uma página simples com lista de pedidos e um modal.

## Estrutura

```
prototipo-para-figma/
├── README.md
├── LICENSE
├── exemplo/                     página de exemplo e telas.json
└── skill/prototipo-para-figma/
    ├── SKILL.md                 o passo a passo que o Claude segue
    ├── referencias/
    │   ├── cenarios.md          como servir cada tipo de protótipo
    │   ├── limitacoes.md        o que não sai perfeito e o que fazer
    │   └── telas-modelo.json    modelo do inventário de telas
    └── scripts/
        ├── capturar.js          abre o protótipo e mede cada tela
        ├── ser.js               serializador que roda dentro da página
        ├── converter.js         gera a especificação com auto layout
        ├── conv.js              inferência de auto layout e simulador
        ├── plano.js             seções e posições no Figma
        ├── empacotar.js         empacota os lotes em PNG
        ├── pngpack.py           grava os dados dentro de um PNG
        ├── loader.js            lê o PNG dentro do Figma
        ├── builder.js           monta os frames no Figma e confere
        └── figma-montar.js      modelo da chamada ao use_figma
```

## Limitações

As principais: peso de fonte que o Figma não tem cai para o mais próximo; fontes de ícone precisam do arquivo SVG da fonte; imagens chegam como espaço reservado se não forem enviadas; nada fica ligado a componentes. Lista completa em [`limitacoes.md`](skill/prototipo-para-figma/referencias/limitacoes.md).

## Próximos passos

- Ligar automaticamente as telas aos componentes de um design system (Material Design 3, PrimeNG ou o do seu time).
- Versão mobile no mesmo fluxo.
- Envio automático das imagens do protótipo.

## Contribua

Achou um caso que não sai bem? Abra uma issue com o link (ou o código) do protótipo e um print do resultado no Figma.

## Licença

MIT. Feito por Jorge R. Filho, Product Designer.
