#!/usr/bin/env bash
# Gera public/neuracast-theme.mp3 (22 s) a partir da faixa completa:
# corta a partir de START (a entrada forte cai em 12,57 s do vídeo), fade out
# e cauda de eco no tempo da música (~139 BPM) + reverb sintético.
# Uso: scripts/make-theme.sh caminho/da/musica.mp3 [START=15.9]
set -euo pipefail
IN="$1"; START="${2:-15.9}"
DIR="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
ffmpeg -v error -y -f lavfi -i "aevalsrc=(random(0)*2-1)*exp(-2.4*t)|(random(1)*2-1)*exp(-2.4*t):s=44100:d=2.6" "$TMP/ir.wav"
ffmpeg -v error -y -i "$IN" -i "$TMP/ir.wav" -filter_complex "
[0:a]atrim=start=${START}:duration=22,asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.15,asplit=2[dry][src];
[dry]afade=t=out:st=18.9:d=1.6[d];
[src]afade=t=out:st=19.6:d=0.5,apad=pad_dur=3,aecho=0.8:0.85:432|863|1295|1727:0.6|0.45|0.32|0.22[e];
[e][1:a]afir=dry=4:wet=8:length=1[r];
[r]volume='2.6*if(lt(t,18.3),0,min(1,(t-18.3)/1.0))':eval=frame,afade=t=out:st=20.0:d=1.95:curve=qsin[w];
[d][w]amix=inputs=2:normalize=0:duration=longest,apad,atrim=0:22,alimiter=limit=0.95[out]" \
  -map "[out]" -ar 44100 -b:a 192k "$DIR/public/neuracast-theme.mp3"
echo "ok: $DIR/public/neuracast-theme.mp3"
