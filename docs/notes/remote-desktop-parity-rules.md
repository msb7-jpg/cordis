# Regras Estritas: Paridade Desktop ↔ Remoto Móvel & Previews

> Documento criado após investigação de divergências reais entre o console principal (`apps/ui/src/operator`) e o controle remoto móvel (`/remote/operator`, `/remote/preacher`).

## Causas Raiz Encontradas

1. **Referências bíblicas divergentes (`JOÃO 3:1-27 (V.2) [ACF]` vs. `JOÃO 3:2 · ACF`):**
   - `remote-liturgy-projector.ts` e `OperatorRemoteBibleTab.tsx` tinham uma cópia local obsoleta do mapeamento de `SlideItem[]` em vez de reutilizar o helper do Desktop (`operator-projection-helpers.ts`).
   - **Correção:** extraído `buildBiblePresentationSlides` / `formatSingleVerseReference` para `slices/bible/contracts/bible-slide-helpers.ts` (agora compartilhado por Desktop e Mobile, preservando `dualVersion`).

2. **Capa e estrofes de música divergentes (`Capa` / `Estrofe 1` vs. `CAPA` / `''`):**
   - `remote-liturgy-projector.ts` concatenava `[song.title, song.artist]` em `content` em vez de usar `secondaryContent`, alterando o layout da capa no telão desktop quando projetada pelo celular.
   - **Correção:** alinhado `projectSongItem` ao mesmo contrato de `buildSongPresentCommand` (`content: [song.title]`, `secondaryContent`, `reference: 'CAPA'` e estrofes com `reference: ''`).

3. **Texto deslocando ao segurar para dar zoom (`SlideHoldLightbox`):**
   - Slides **ativos** renderizavam `<ProjectorScreen isPreview />` (fonte, alinhamento, margem segura e auto-fit reais).
   - Slides **inativos/adjacentes** em `SlideHoldLightbox.tsx` (e `AdjacentSlidePeekCard.tsx`) renderizavam um `<p className="text-xl font-semibold">` hardcoded sem `globalTheme`, sem `alignment`, sem `safeAreaMarginPercent` e sem auto-fit — causando salto visual e quebra de linha diferente.
   - **Correção:** `SlideHoldLightbox.tsx` agora reutiliza `<ProjectorScreen isPreview />` para **todos** os slides de texto (substituindo `<video>` por cor sólida nos slides inativos para evitar decodificadores duplicados no celular).

---

## Regras Obrigatórias daqui em diante

1. **Única Fonte de Verdade para `PRESENT_ITEM` / `SlideItem[]`:**
   - É **proibido** duplicar montagem de slides entre Desktop e Remoto Móvel.
   - Todo builder puro (`BIBLE`, `SONG`, `PPTX`, `TEXT`) deve viver em `slices/<dominio>/contracts/` e ser importado por **ambos** (`apps/ui/src/operator/` e `slices/remote/ui/`).
   - O celular **nunca** pode enviar um payload `PRESENT_ITEM` que altere o visual da projeção/transmissão em relação ao mesmo item disparado pelo Desktop.

2. **Paridade 1:1 de Preview (`ProjectorScreen`):**
   - Qualquer prévia ampliada ou modal de visualização de slide (`SlideHoldLightbox`, `ThemeTypographyPreview`, `OutputMonitorPanel`) **deve** renderizar `<ProjectorScreen isPreview />`.
   - Nunca reimplemente texto de slide com `<p className="text-xl font-semibold">` paralelo fora de `ForegroundTextDisplay`.

3. **Preservação de Recursos no Celular:**
   - Em slides inativos/adjacentes no carrossel ou lightbox, substitua fundos `video` por cor sólida (`#0F172A`) ao instanciar `<ProjectorScreen isPreview />`, garantindo paridade tipográfica sem abrir múltiplos `<video>`.

4. **Testes de Paridade:**
   - Toda alteração em builders de `SlideItem` ou `PRESENT_ITEM` deve ser coberta por teste unitário verificando que Desktop e Mobile produzem o mesmo `reference`, `content` e `secondaryContent`.
