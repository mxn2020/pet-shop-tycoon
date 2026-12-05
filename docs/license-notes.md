# License notes

All art is drawn in code (Canvas 2D: pets, eggs, customers, shop, decor) and all sound is synthesized with WebAudio at runtime. No images, fonts, audio files or external requests. Names, characters and rules are original. Build-time tools only: vite, typescript, tsx, wrangler (dev). Nothing third-party ships in the bundle. The ads module is present but disabled (NullAdsProvider); the CrazyGames adapter and ads provider are empty stubs until Phase 3.

Deviations from the spec's tech choices (agreed rules for the games batch): plain Canvas 2D instead of PixiJS, WebAudio synth instead of Howler, no atlas or ogg files (so the size budget is about 30 kB gzipped).
