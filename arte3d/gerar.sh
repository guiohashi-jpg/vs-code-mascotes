#!/bin/bash
# Gera todos os quadros dos gatos e objetos em 3D na pasta indicada. uso: ./gerar.sh <pasta> [escala em px por célula]
set -e
aqui=$(cd "$(dirname "$0")" && pwd); saida=$1; px=${2:-6}; mkdir -p "$saida"
g++ -O3 -march=native -ffast-math -fopenmp "$aqui/render.cpp" -o "$saida/render"; g++ -O3 -march=native -ffast-math -fopenmp "$aqui/objetos.cpp" -o "$saida/objetos"
cd "$saida"; : > lista.txt
./objetos . "$px" >> objetos.txt
for g in cookie millie; do for p in sit:24 happy:12 groom:10 back:16 walk:14 run:10 jumpUp:1 jumpDown:1 sleep:16 loaf:20 play:14 stretch:14 eat:8 held:14; do ./render . $g ${p%:*} ${p#*:} 2 "$px" >> lista.txt; done; done
