# Spec: Faixa Inferior de Slides Ao Vivo, Estados de Loading & Renderização Fiel de PPTX/PDF

> **Status:** Aprovado para execução  
> **Origem:** `notes.md`  
> **Decisões confirmadas:** A1 (Híbrido convert-once em disco), A2 (Espelhar sempre o Ao Vivo e recolher em `EMPTY`), A3 (Barra enxuta sem duplicar Blackout/Ocultar Letra/Congelar).

---

## 1. Objetivos

1. **Frente A — Estados de Loading & Cache nas Abas da Coluna Esquerda:**
   - Eliminar o flash de lista vazia (`"Nenhuma mídia nesta pasta"` / `"Nenhum arquivo nesta pasta"`) ao clicar em abas da coluna esquerda (`Roteiro`, `Letras`, `Imagens`, `Vídeos`, `Áudio`, `Arquivos`).
   - Migrar catálogos de **Media** e **PPTX/Arquivos** para **TanStack Query v5** (`queryOptions` + chaves hierárquicas + `AbortSignal` + invalidação em mutations), expondo os 4 estados: Loading (skeletons `animate-pulse`), Erro com retry, Vazio e Populado.
   - Padronizar skeletons compactos também em `LiturgyRoteiroTab` e `SongSearchList`.

2. **Frente B — Renderização Fiel de Apresentações PPTX & PDF (Convert-Once):**
   - Nunca tentar adaptar XML de PowerPoint para HTML/CSS nem sobrescrever um slide com apenas a primeira imagem embutida.
   - Converter apresentações `.pptx` **uma única vez na importação** em fila serializada (concorrência = 1) no daemon (`0 MB` de RAM em repouso durante o culto):
     1. **PowerPoint COM** (Windows / WSL2 via `powershell.exe`), abrindo em modo read-only sem janela e encerrando apenas se a instância foi criada pelo daemon.
     2. **LibreOffice Headless + Rasterizador (`mutool` / `pdftoppm` / `gs`)** com perfil isolado em pasta temporária.
     3. **Fallback explícito (`text_fallback`)** com aviso claro na UI, diagnóstico no `DiagnosticsModal` e botão `"Re-renderizar"`.
   - Salvar imagens rasterizadas de PPTX e PDF em `assets/media/files/.renders/<deckId>/slide-NNN.(png|jpg|webp)` e servi-las via HTTP (`GET /api/pptx/slides/:deckId/:slideIndex` com cache imutável), removendo base64 pesado de `data/pptx-decks.json` e do WebSocket.
   - Ocultar diretórios iniciados por `.` em `PptxRepository.listFolders()` para que `.renders` nunca apareça como pasta do usuário.

3. **Frente C — Barra Inferior de Slides Ao Vivo (`LiveSlideStrip`):**
   - Exibir faixa inferior horizontal de miniaturas 16:9 em largura total abaixo das 3 colunas do `OperatorView`.
   - Sempre espelhar o conteúdo **Ao Vivo** (`state.foreground.slides`), desacoplado do Workspace central.
   - Em modo `EMPTY`, recolher automaticamente para uma barra compacta discreta (`h-7`).
   - Controles enxutos na barra: título/indicador ao vivo, contador `slide / total`, `Anterior`, `Próximo`, `ESC Sair` (`CLEAR_SCREEN`), zoom `- / +` (persistido em `localStorage`) e `Minimizar / Expandir` (persistido em `localStorage`).
   - Clique simples em qualquer card dispara `NAV_GOTO` imediatamente; slide ao vivo destacado em Esmeralda (`#10B981`) com auto-scroll horizontal.

---

## 2. Contratos de API e Schemas

- `PptxRenderEngine`: `'powerpoint_com' | 'libreoffice_pdf' | 'pdfjs_client' | 'text_fallback'`
- `PptxRenderCapabilities`: `{ powerpointAvailable: boolean; libreofficeAvailable: boolean; pdfRasterizer: 'mutool' | 'pdftoppm' | 'gs' | 'none'; preferredEngine: PptxRenderEngine }`
- `PptxPresentation`: campos opcionais `renderEngine`, `renderWarning`, `renderedAt`.
- Novas rotas em `/api/pptx/*`:
  - `GET /api/pptx/capabilities` — retorna `PptxRenderCapabilities`.
  - `GET /api/pptx/slides/:deckId/:slideIndex` — faz stream da imagem em disco com `Cache-Control: public, max-age=31536000, immutable`.
  - `POST /api/pptx/rerender` (`{ id }`) — re-renderiza um deck existente em disco e atualiza `pptx-decks.json`.
- `httpClient`: suporte opcional a `timeout` por requisição (`60000ms` para ingestão e re-renderização de apresentações).

---

## 3. Componentes e Módulos

- **Frente A:**
  - `slices/media/ui/queries/media-queries.ts`
  - `slices/media/ui/components/MediaGridStatusView.tsx`
  - `slices/pptx/ui/queries/pptx-queries.ts`
  - `slices/pptx/ui/components/PptxFilesStatusView.tsx`
- **Frente B:**
  - `slices/pptx/daemon/pptx-engine-detector.ts`
  - `slices/pptx/daemon/pptx-render-storage.ts`
  - `slices/pptx/daemon/pptx-renderer.ts`
  - Integração em `pptx-extractor.ts`, `pptx-repository.ts`, `pptx-router.ts`, `pptx-service.ts`, `PptxDeckRow.tsx`, `PptxWorkspacePanel.tsx`, `DiagnosticsModal.tsx`.
- **Frente C:**
  - `slices/navigation/ui/hooks/live-slide-strip-helpers.ts`
  - `slices/navigation/ui/hooks/useLiveSlideStrip.ts`
  - `slices/navigation/ui/components/LiveSlideStripHeader.tsx`
  - `slices/navigation/ui/components/LiveSlideThumbCard.tsx`
  - `slices/navigation/ui/components/LiveSlideStrip.tsx`
  - Integração em `apps/ui/src/operator/OperatorView.tsx` (`<= 120` linhas).

---

## 4. Critérios de Conclusão (Definition of Done)

- Testes unitários cobrindo storage/segurança/fila de renderização PPTX, extrator e helpers da `LiveSlideStrip`.
- Testes E2E (`operator-console.e2e.ts` e `a11y.e2e.ts`) cobrindo a barra inferior e navegação nas abas da coluna esquerda sem violações WCAG.
- Documentação atualizada: `docs/BUSINESS_RULES.md`, `docs/FLOWS.md`, `docs/ARCHITECTURE.md` e `.agents/skills/lumen-domain/SKILL.md`.
- `make check` e `make test-e2e` encerrando com código `0`.
