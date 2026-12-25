#!/bin/sh
# Monta o programa no Linux/Mac com o Mono (mcs). Sai em windows/saida/.
set -e
cd "$(dirname "$0")"
mkdir -p saida
# quadros 3D: demora uns 10 minutos na primeira vez; apague saida/quadros para gerar de novo
quadros=${QUADROS:-saida/quadros}
[ -f "$quadros/lista.txt" ] || ../arte3d/gerar.sh "$quadros" 6
[ saida/desenhos.bin -nt "$quadros/lista.txt" ] || python3 dados.py "$quadros"
[ -f saida/gatos.ico ] || python3 icone.py "$quadros"
mcs -nologo -optimize+ -target:winexe -platform:anycpu -out:"saida/Cookie e Millie.exe" -win32icon:saida/gatos.ico \
  -resource:saida/desenhos.bin,desenhos.bin -r:System.Windows.Forms.dll -r:System.Drawing.dll *.cs
(cd saida && rm -f Cookie-e-Millie.zip && zip -q Cookie-e-Millie.zip "Cookie e Millie.exe")
ls -l saida
