# NeuraCast — intro animada (Remotion)

Intro do podcast feita com Remotion: os traços do logo são desenhados como contornos, o "?" e as faíscas surgem, o wordmark é traçado e preenchido, e depois o logo fica flutuando em loop com pontos de luz percorrendo os traços do monograma.

- `src/NeuraCastIntro.tsx`: animação (intro de ~3,4 s + loop flutuante de 4 s + saída de 2,2 s que volta ao quadro inicial (o vídeo roda em loop sem emenda))
- `src/logoData.ts`: traços do logo vetorizados a partir de `public/neuracast-logo.png`
- Composições: `NeuraCastIntro` (1920×1080) e `NeuraCastIntroSquare` (1080×1080), 30 fps, 13,6 s

```bash
npm i
npm run dev                                         # Remotion Studio
npx remotion render NeuraCastIntro out/intro.mp4    # renderizar
```

## Abertura do programa (`NeuraCastAbertura`)

`src/abertura/Abertura.tsx`, 1920×1080, 22 s. Onda sonora → círculo → balão de fala → palavras (PENSE / PERGUNTE / CONVERSE, cada uma com cor e estilo próprios) → formas que se transformam (círculo/quadrado/triângulo) → "?" → anel que se parte e vira o cérebro → logo.

Trilha: coloque o arquivo em `public/` e passe as props:

```bash
npx remotion render NeuraCastAbertura out/abertura.mp4 --props='{"music":"paris-in-lake.mp3","musicStartSec":0}'
```

O andamento (`MUSIC.bpm` / `MUSIC.offsetSec` no topo do arquivo) controla os pulsos sincronizados com a batida.
