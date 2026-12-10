# Cenários: de onde vem o protótipo

O método precisa de uma coisa só: uma URL que o Chromium abra sem login e que mostre a tela como a pessoa vê. Cada cenário abaixo chega nisso por um caminho.

| Cenário | Como servir | Observações |
|---|---|---|
| Artefato do Claude | Ler o artefato (ferramenta de artefatos, ação `read`, ou baixar os arquivos publicados) e salvar numa pasta; servir com `python3 -m http.server 8765` | Se a página carrega bibliotecas de CDN e o ambiente não tem internet, use `substituir` no `telas.json` para trocar a URL do CDN por uma cópia local. Protótipos com botão de cenário: chegue nos estados com `passos` do tipo `js` ou `clicar`. |
| Link publicado (Lovable, v0, Bolt, ChatGPT, Netlify, Vercel) | Usar o link direto em `url` | Precisa abrir sem login. Se pedir login, baixe o código (GitHub ou export) e use o cenário "código local". No ChatGPT, o canvas compartilhado roda dentro da interface do ChatGPT: copie o código para uma pasta e sirva localmente. |
| Código local (React, Vue, HTML) | Rodar o projeto (`npm run dev`) e usar a URL local, ou gerar o build (`npm run build`) e servir a pasta de saída | Prefira o build, que carrega mais rápido e sem avisos de desenvolvimento. |
| Figma Make | Exportar o código do Make, rodar localmente e seguir o cenário "código local" | Útil para transformar o resultado do Make em frames editáveis com auto layout. |

## Dicas gerais

- Use a mesma largura em que o protótipo foi pensado (`largura` no `telas.json`; 1440 é o padrão de desktop). Para celular, crie outro `telas.json` com 390 ou 375.
- Fontes: o Figma precisa ter a fonte usada no protótipo. Se não tiver, o script troca pela `fonteReserva` e avisa.
- Imagens (`<img>`) viram retângulos cinza por padrão. Para levar a imagem, suba cada arquivo com `upload_assets` e passe em `ARGS.img` o mapa `{ "src da imagem": "imageHash" }`.
