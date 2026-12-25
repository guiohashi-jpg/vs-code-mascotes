# vs-code-mascotes

Cookie e Millie: dois gatinhos em 3D, com pelo fio a fio, que passeiam, brincam e dormem na tela.

- **Cookie** é brincalhão: corre, pula, caça o cursor e a bolinha.
- **Millie** é dorminhoca: vive cochilando na almofada ou dentro da caixa.

| Pasta | O que é |
| --- | --- |
| `arte3d/` | Os gatos em 3D. `gato.h` tem o corpo e as poses, `cabeca.h` o rosto, `render.cpp` a luz e o pelo, `objetos.cpp` a almofada, a caixa, a bolinha etc. `./gerar.sh <pasta>` faz todos os quadros. |
| `windows/` | O programa do Windows: os gatos soltos na área de trabalho. `./montar.sh` gera `saida/Cookie e Millie.exe` (precisa de g++, python3 com Pillow e numpy, e mono-mcs). |
| `vscode/` | A extensão do VS Code (painel de baixo). Os desenhos vêm de `arte3d/folhas.py`. |
| `arte/` | Os gatos em pixel art, usados no widget. `node arte/gerar.js` grava `arte/sprites.js`. |
| `widget-iphone/` | O widget da tela inicial do iPhone. `widget.js` é a versão no ar (pixel art); `widget3d.js` é a versão com os gatos 3D, ainda não publicada, que usa as imagens de `gatos/` (feitas por `arte3d/widget.py`). `node ver.js saida.png widget3d.js` mostra as cenas. |
| `pagina/` | Modelo da página de download da extensão. |
| `antigos/` | Primeiras versões, guardadas de lembrança. |

Para empacotar a extensão: `cd vscode && npx @vscode/vsce package --allow-missing-repository -o ../1.vsix`
