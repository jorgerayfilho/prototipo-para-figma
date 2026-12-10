# Limitações conhecidas e o que fazer

| O quê | O que acontece | O que fazer |
|---|---|---|
| Peso de fonte que o Figma não tem (ex.: Medium) | Cai para o peso mais próximo e aparece em `fontes` no resultado | Instalar a fonte completa no Figma, ou aceitar e avisar a pessoa |
| Fonte de ícone (PrimeIcons, Font Awesome, Bootstrap Icons) | Só vira vetor se você indicar o arquivo SVG da fonte em `fonteIconesSvg` no `telas.json`; sem isso, o ícone vira um espaço vazio do tamanho certo | Apontar o `.svg` da fonte de ícones. Ícones em SVG (Lucide, Heroicons, Phosphor) funcionam direto |
| Material Symbols e outras fontes de ícone por ligadura | Não são lidas | Trocar por SVG no protótipo, ou desenhar os ícones depois no Figma |
| Linhas com vários itens que crescem juntos | Ficam com largura fixa, para manter a medida exata | Ajustar para "Fill" no Figma se precisar de responsividade |
| Menus, popovers e tooltips abertos | Só aparecem se a tela for capturada com eles abertos | Criar um estado com `passos` que abrem o menu |
| Animações e hover | Não existem em frame estático | Capturar o estado que interessa como tela separada |
| Degradê radial, filtros, `backdrop-filter` | Viram cor sólida ou somem | Refazer no Figma se forem importantes |
| Imagens | Retângulo cinza se não forem enviadas | Enviar junto com o lote (passo 5 do SKILL.md) |
| Componentes | Nada fica ligado ao design system do arquivo | Passo posterior, feito por quem cuida do design system |
| Páginas muito longas | Pequeno acúmulo de diferença (alguns px) no fim, por alturas de linha fracionadas | Normalmente aceitável |
| Telas mais curtas que a janela | O frame fica com a altura do conteúdo, não da janela (ex.: 511 em vez de 900) | Ajustar a altura do frame no Figma, ou dar `min-height: 100vh` ao corpo da página |
