# vs-code-mascotes

Cookie e Millie: dois gatinhos em pixel art que passeiam, brincam e dormem na tela.

- **Cookie** é brincalhão: corre, pula, caça o cursor e a bolinha.
- **Millie** é dorminhoca: vive cochilando na almofada ou dentro da caixa.

| Pasta | O que é |
| --- | --- |
| `arte/` | Os desenhos. `node arte/gerar.js` grava `arte/sprites.js`. `poses.js` tem as poses e `props.js` os objetos. |
| `vscode/` | A extensão do VS Code (painel de baixo). Ainda usa os desenhos antigos. |
| `widget-iphone/` | O widget da tela inicial do iPhone. `widget.js` é a versão no ar; `modelo.js` + `montar.js` são a versão nova, em andamento. |
| `pagina/` | Modelo da página de download da extensão. |
| `antigos/` | Primeiras versões, guardadas de lembrança. |

Para empacotar a extensão: `cd vscode && npx @vscode/vsce package --allow-missing-repository -o ../1.vsix`
