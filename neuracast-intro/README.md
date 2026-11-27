# NeuraCast — intro animada (Remotion)

Intro do podcast feita com Remotion: os traços do logo são desenhados como contornos, o "?" e as faíscas surgem, o wordmark é traçado e preenchido, e depois o logo fica flutuando em loop com pontos de luz percorrendo os traços do monograma.

- `src/NeuraCastIntro.tsx`: animação (intro de ~3,4 s + loop contínuo de 4 s)
- `src/logoData.ts`: traços do logo vetorizados a partir de `public/neuracast-logo.png`
- Composições: `NeuraCastIntro` (1920×1080) e `NeuraCastIntroSquare` (1080×1080), 30 fps, 11,4 s

```bash
npm i
npm run dev                                         # Remotion Studio
npx remotion render NeuraCastIntro out/intro.mp4    # renderizar
```
