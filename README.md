<img src="assets/banner.png" alt="Protótipo para Figma: leva as telas de um protótipo feito com IA para o Figma, em frames editáveis com auto layout" width="100%">

Esta skill pega as telas de um protótipo que roda no navegador (um artefato do Claude, um link do Lovable, do v0 ou do ChatGPT, um projeto local, o código do Figma Make) e reconstrói cada uma no Figma em frames editáveis, com auto layout, os mesmos textos do protótipo e ícones em vetor.

Ela foi testada no Claude (Cowork e Claude Code) e segue o formato aberto de skills, então também roda em outras ferramentas de IA que leem skills e executam código no seu computador, como Codex, Gemini CLI e Cursor.

## Como usar

1. Baixe o arquivo `prototipo-para-figma.zip` na página de [Releases](../../releases/latest). Ele tem só a pasta da skill, que é o que a IA precisa.
2. Instale a skill na sua ferramenta de IA (veja [Como instalar](#como-instalar)). Se preferir, mande o link deste repositório para a IA e peça para ela instalar a skill.
3. Conecte o Figma à sua ferramenta pelo servidor MCP oficial do Figma, com a sua conta e permissão de edição no arquivo de destino.
4. Separe o link do protótipo e o link do arquivo do Figma onde as telas vão ficar.
5. Numa conversa nova, cole o pedido abaixo trocando o que está entre `< >`.
6. A IA mostra a lista de telas e estados que encontrou. Confirme ou corrija antes de ela seguir.
7. Abra o Figma. As telas aparecem na página que você escolheu, organizadas em seções por fluxo.

<img src="assets/pedido.png" alt="Pedido pronto para copiar" width="100%">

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

A skill só entra em ação quando você manda esse pedido.

## Por que isso existe

Prototipar com IA ficou muito mais rápido, mas uma parte do processo não acompanhou: levar o protótipo para um programa de design como o Figma. As ferramentas de IA ainda não exportam o que geram como arquivo editável, e os plugins que importam um site costumam entregar camadas soltas, sem auto layout e difíceis de editar.

Isso aparece em vários momentos do trabalho. No handoff e na documentação, o Figma do time fica atrás do protótipo. Quando a IA não acerta uma tela por falta de contexto, muitas vezes é mais rápido ajustar direto no Figma do que tentar mais um prompt. E na ideação dá para partir de uma tela que a IA já fez e esboçar em cima dela.

Num projeto real, eu precisava levar 47 telas de um protótipo em código para o arquivo do Figma do time, para a designer seguir com o refino e ligar aos componentes. Em vez de redesenhar, montei um método que mede cada tela no navegador e reconstrói a mesma estrutura no Figma. Esta skill é esse método, adaptado para qualquer protótipo.

## O que você recebe

- Frames com auto layout tirado do CSS: direção, espaçamento, padding, alinhamento e se o elemento preenche ou abraça o conteúdo.
- Os mesmos textos do protótipo, com fonte, peso, tamanho, altura de linha e cor.
- Ícones e ilustrações em vetor (SVG), com bordas, raios, sombras e degradês.
- Campos, checkbox, radio e select desenhados como elementos do Figma.
- Seções no Figma separadas por fluxo e por estado, com o nome de cada tela.
- Uma conferência no fim: a IA compara cada elemento com o navegador e diz o que ficou fora do lugar.

Ligar as telas aos componentes do seu design system fica de fora. Esse passo vem depois, com quem cuida do design system.

## Como funciona

<img src="assets/como-funciona.png" alt="Como funciona: 1. captura no navegador, 2. conversão em auto layout, 3. montagem no Figma" width="100%">

1. **Captura.** A IA abre o protótipo num Chromium, chega em cada estado (clicando, preenchendo campos, abrindo modais) e mede todos os elementos visíveis.
2. **Conversão.** As medidas viram uma especificação com auto layout. Antes de ir ao Figma, um simulador confere se o auto layout reproduz as posições do navegador.
3. **Montagem.** A especificação vai ao Figma em lotes e um script monta os frames pelo servidor MCP oficial do Figma. No fim, ele mede tudo de novo e informa as diferenças.

## Cenários

| De onde vem o protótipo | Como a skill chega nele |
|---|---|
| Artefato do Claude | É o caminho mais direto. A IA salva o artefato numa pasta e abre num servidor local. |
| Link publicado (Lovable, v0, Bolt, ChatGPT, Vercel, Netlify) | Usa o link direto, desde que ele abra sem login. Se pedir login, baixe o código e siga como código local. |
| Código local (React, Vue, HTML) | Roda o projeto (`npm run dev`) ou serve a pasta do build, que carrega mais rápido. |
| Figma Make | Exporte o código do Make e siga como código local. |

Mais detalhes em [`cenarios.md`](skill/prototipo-para-figma/referencias/cenarios.md).

## O que você vai precisar

- Uma ferramenta de IA que leia skills e rode código no seu computador: Claude Code, Cowork, Codex, Gemini CLI ou Cursor.
- O servidor MCP oficial do Figma conectado a essa ferramenta, com permissão de edição no arquivo de destino.
- Node 18 ou mais novo, Python 3 e Playwright com Chromium. Se faltar algum, a IA instala.

## Como instalar

O jeito mais rápido é usar o instalador [`skills`](https://github.com/vercel-labs/skills), que serve para várias ferramentas. No terminal:

```bash
npx skills add jorgerayfilho/prototipo-para-figma
```

Ele pergunta em qual ferramenta instalar. Para escolher direto e deixar a skill disponível em todos os projetos (`-g`):

| Ferramenta | Comando | Onde a skill fica |
|---|---|---|
| Claude Code | `npx skills add jorgerayfilho/prototipo-para-figma -a claude-code -g` | `~/.claude/skills/` |
| Codex (OpenAI) | `npx skills add jorgerayfilho/prototipo-para-figma -a codex -g` | `~/.agents/skills/` |
| Gemini CLI | `npx skills add jorgerayfilho/prototipo-para-figma -a gemini-cli -g` | `~/.gemini/skills/` |
| Cursor | `npx skills add jorgerayfilho/prototipo-para-figma -a cursor -g` | `~/.cursor/skills/` |

**Claude no app ou no site (inclui o Cowork):** baixe o `prototipo-para-figma.zip` na página de [Releases](../../releases/latest) e envie em **Configurações › Capacidades › Skills**.

**ChatGPT:** use pelo Codex, que é a ferramenta da OpenAI que roda skills e código no seu computador.

Na primeira vez, a skill precisa das dependências dos scripts. A IA costuma instalar sozinha, mas, se quiser fazer na mão, rode na pasta `scripts` da skill:

```bash
npm install && npx playwright install chromium
```

## Primeiro teste

A pasta [`exemplo`](exemplo) tem uma página simples, com uma lista de pedidos e um modal, para você testar sem um projeto de verdade. Sirva a pasta com `python3 -m http.server 8765` e peça para a IA levar as telas de `http://localhost:8765/index.html` para o seu arquivo do Figma.

## Limitações

- Peso de fonte que o Figma não tem (Medium, por exemplo) cai para o peso mais próximo, e a IA avisa quais fontes trocou.
- Fontes de ícone como PrimeIcons, Font Awesome e Bootstrap Icons só viram vetor se você indicar o arquivo SVG da fonte. Ícones em SVG, como Lucide, Heroicons e Phosphor, funcionam direto.
- Material Symbols e outras fontes de ícone por ligadura não são lidas. Troque por SVG no protótipo ou desenhe os ícones depois no Figma.
- Imagens chegam como retângulo cinza, a não ser que sejam enviadas junto com o lote.
- Menus, popovers e tooltips só aparecem se a tela for capturada com eles abertos, e hover e animações não existem num frame estático.
- Degradê radial, filtros e `backdrop-filter` viram cor sólida ou somem.
- Páginas muito longas podem acumular alguns pixels de diferença no fim.
- Nada fica ligado aos componentes do design system.

A lista completa, com o que fazer em cada caso, está em [`limitacoes.md`](skill/prototipo-para-figma/referencias/limitacoes.md).

## Estrutura

```
prototipo-para-figma/
├── README.md
├── LICENSE
├── assets/                      imagens deste README
├── exemplo/                     página de exemplo e telas.json
└── skill/prototipo-para-figma/
    ├── SKILL.md                 o passo a passo que a IA segue
    ├── referencias/
    │   ├── cenarios.md          como servir cada tipo de protótipo
    │   ├── limitacoes.md        o que não sai perfeito e o que fazer
    │   └── telas-modelo.json    modelo do inventário de telas
    └── scripts/
        ├── capturar.js          abre o protótipo e mede cada tela
        ├── ser.js               serializador que roda dentro da página
        ├── converter.js         gera a especificação com auto layout
        ├── conv.js              cálculo do auto layout e simulador
        ├── plano.js             seções e posições no Figma
        ├── empacotar.js         empacota os lotes em PNG
        ├── pngpack.py           grava os dados dentro de um PNG
        ├── loader.js            lê o PNG dentro do Figma
        ├── builder.js           monta os frames no Figma e confere
        └── figma-montar.js      modelo da chamada ao use_figma
```

## Próximas versões

- Ligar as telas aos componentes de um design system, como Material Design 3, PrimeNG ou o do seu time.
- Telas de celular no mesmo fluxo.
- Envio automático das imagens do protótipo.

## Contribua

Se algum protótipo não sair bem, abra uma issue com o link ou o código dele e um print do resultado no Figma.

## Licença

MIT. Feito por Jorge R. Filho, Product Designer.
