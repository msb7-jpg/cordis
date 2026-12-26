# Plano — Notas Round 4 (`docs/notes/notes.md`)

Especificação e sequência de execução para as **6 novas notas** adicionadas em [`docs/notes/notes.md`](../notes/notes.md).

> **Fora deste round (já especificados anteriormente):**
> - [`slide-transitions.md`](./slide-transitions.md) — aguardando decisões de mapeamento Holyrics e `SONG ↔ BIBLE`.
> - [`song-auto-split.md`](./song-auto-split.md) — aguardando 3–5 exemplos reais de letras.

---

## Fase 1 — Padronização dos botões de copiar (`CopyButton`)

### Diagnóstico atual
Foram encontrados **3 pontos distintos** que copiam texto para o `navigator.clipboard`, cada um com visual, feedback, tamanho e tratamento de erro diferentes:
- `slices/navigation/ui/components/CliCommandRow.tsx` — já tem bom feedback `"Copiado"`, mas inline e acoplado.
- `slices/remote/ui/components/RemotePairingModal.tsx` (`useRemotePairing.ts`) — ícone `Check` sem cor positiva clara e sem `try/catch` de erro de clipboard.
- `slices/navigation/ui/components/DiagnosticsModal.tsx` — `size="xs"`, feedback inline sem tratamento de erro.

*(Outros usos do ícone `Copy` encontrados são ações de **duplicar**, não copiar para clipboard: `AutomationNodeInspector.tsx`, `AutomationCanvas.tsx`, `liturgy-context-actions.ts`, e o ícone de restaurar janela em `WindowControls.tsx`.)*

### Proposta
1. Criar primitivo reutilizável **`apps/ui/src/components/ui/copy-button.tsx`** (`<= 90` linhas) com:
   - Ícone `Copy` → `Check` (verde `text-live-foreground`) com transição limpa e **largura estável** (zero layout shift).
   - Timeout de reset gerenciado em hook limpo (`copied` por `1800ms`).
   - Feedback de erro via `toast.error(...)` se `navigator.clipboard.writeText` falhar (sem `catch {}` silencioso).
   - Suporte a `size` (`xs` | `sm` | `default`), `variant` (`secondary` | `ghost` | `icon`), `label` / `copiedLabel`, `aria-label` e `onCopy` opcional.
2. Migrar `CliCommandRow`, `RemotePairingModal` e `DiagnosticsModal` para `<CopyButton />`.
3. Avaliar se `AutomationNodeInspector` / `AutomationCanvas` / `liturgy-context-actions` devem trocar o ícone de "Duplicar" para um ícone semântico distinto (ex.: `Layers` / `Files` — opcional, apenas se aprovado) para evitar confusão visual com "Copiar".

### Critério de pronto
- Todos os botões de copiar texto usam `<CopyButton />` com visual, cor positiva e feedback de erro idênticos.
- Testes unitários para `<CopyButton />` (sucesso, reset e falha de clipboard).

---

## Fase 2 — Inputs com estado de erro visual (vermelho) em modais

### Diagnóstico atual
- `apps/ui/src/components/ui/input.tsx` (`Input`) e `Textarea` **não possuem** variante ou estado visual de erro (`invalid` / `aria-invalid:border-destructive`).
- Em `slices/stage/ui/components/AlertsTabPanel.tsx`, ao clicar em **"Projetar"** com mensagem vazia ou duração inválida, apenas aparece um `toast.error(...)` — o campo **não fica vermelho**, não exibe mensagem inline no `Field` e não recebe foco.
- O mesmo padrão ocorre em `TimerTabPanel`, `StageTabPanel` (hoje apenas desabilita o botão, sem explicar), `QuickTextModal`, `LiturgyNoteModal`, `ObsConfigModal`, `RemotePairingModal` e outros formulários de modal.

### Proposta
1. Adicionar suporte nativo a **`invalid?: boolean`** (mapeando `aria-invalid={invalid || undefined}`) em `Input` e `Textarea` com estilo semântico: `border-destructive/80 ring-1 ring-destructive/40 focus:border-destructive focus:ring-destructive/60` (reusando tokens existentes em `apps/ui/src/index.css`).
2. Adicionar suporte a **`error?: string`** em `Field` (`apps/ui/src/components/ui/label.tsx`) usando a linha reservada (`\u00A0`) para **zero layout jump** quando o erro aparece/desaparece.
3. Limpar o erro automaticamente ao digitar (`onChange`).
4. Aplicar nos modais de ação rápida:
   - `AlertsTabPanel`: mensagem vazia + duração fora de `3..600s` (destacar campo + focar + inline error).
   - `TimerTabPanel`: duração inválida / alvo vazio.
   - `StageTabPanel`: permitir clicar em "Projetar" ou validar com feedback claro no input caso vazio.
   - `QuickTextModal` e `LiturgyNoteModal`: título/conteúdo vazio.
   - Auditar rapidamente demais modais com campos obrigatórios (`SongEditorTab`, `ObsConfigModal`, etc.).

### Critério de pronto
- Clicar em confirmar com campo obrigatório vazio deixa o input vermelho, mostra mensagem inline **sem pular altura** e foca o campo.
- Digitar limpa o estado de erro imediatamente.

---

## Fase 3 — Idempotência em ações de confirmar / salvar / disparar

### Diagnóstico atual
- `AutomationCanvasToolbar.tsx`: botão **"Salvar Regras"** e **"Testar Fluxo"** não exibem estado `isSaving` / trava contra duplo clique rápido.
- `AlertsTabPanel.tsx`: botão **"Projetar"** não bloqueia enquanto `stageService.triggerAlert` está em voo (um duplo clique dispara 2 alertas na fila!).
- `dialog-store.ts` (`ConfirmDialog`) e outros modais de ação/importação/lixeira precisam de auditoria para garantir:
  - Lock síncrono/reativo imediato (`isSubmitting`) contra double-click.
  - Estado visual claro (`disabled` + `Loader2` / texto de progresso sem layout shift).
  - Decisão consistente sobre **quando fechar o modal** após sucesso (ações "one-shot" como importar/confirmar/excluir fecham; painéis de envio contínuo como alertas/recados permanecem abertos e limpam o campo).

### Proposta
1. Auditar todos os handlers de `Salvar`, `Confirmar`, `Projetar`, `Importar`, `Excluir`, `Restaurar` e `Executar` em `slices/automation/`, `slices/stage/`, `slices/trash/`, `slices/liturgy/`, `slices/songs/`, `slices/media/` e `apps/ui/src/operator/`.
2. Criar um helper/hook enxuto **`useAsyncAction`** (ou padrão único de `isPending` em controllers) que:
   - Ignora cliques subsequentes enquanto uma Promise ainda está em voo (guarda síncrona contra race condition no mesmo frame!).
   - Garante `finally` liberando o botão em caso de erro.
3. Aplicar nos pontos críticos:
   - `AutomationCanvasToolbar` + `useAutomationCanvas` (salvar regras, testar fluxo).
   - `AlertsTabPanel` (projetar, remover alertas).
   - `TimerTabPanel` (iniciar/aplicar/zerar).
   - `StageTabPanel` (já tem `isSending`, validar guarda síncrona).
   - `ConfirmDialog` (`dialog-store.ts` / modal global) — impedir resolução dupla e travar botões durante ação.
   - `TrashModal` (restaurar / excluir / esvaziar).

### Critério de pronto
- Duplo clique rápido em **"Projetar"**, **"Salvar Regras"**, **"Testar Fluxo"** ou confirmação de modal dispara **exatamente 1 requisição**.
- Testes unitários cobrindo double-click simultâneo (`Promise` pendente).

---

## Fase 4 — Destaque do slide ativo + investigação de destaque anterior preso

### Diagnóstico inicial
1. **Borda fina & pouca presença:** `Card` (`apps/ui/src/components/ui/card.tsx`) usa `variant="positive"` com `border-live/40 ring-1 ring-live/20`, que some facilmente sobre miniaturas coloridas/escuras em `LiveSlideThumbCard.tsx`.
2. **Efeito visual de "slide anterior ainda destacado":** `cardVariants` usa **`transition-all duration-300`**, animando `border`, `ring`, `box-shadow`, `opacity` e `scale` por 300ms. Em trocas rápidas (`NAV_NEXT`/`NAV_PREV`), o slide anterior continua esmeralda/expandido por 300ms enquanto o novo também acende!
3. **Investigação pendente de bug lógico:** Verificar em tempo real se existem casos onde dois itens ficam com `isLive`/`isActive` simultaneamente:
   - `isLiturgyItemLive` em `LiturgyScheduleTabContent.tsx` (duas entradas da mesma música ou leitura no roteiro compartilham `songId` ou `bible_${reference}`).
   - `focusedIndex` vs `activeSlideIndex` em `SongStanzaGrid.tsx` e `BibleVerseGrid.tsx`.
   - `data-live-slide-index` em `LiveSlideStrip.tsx` (garantir chave/índice estável ao trocar entre itens).

### Proposta
1. Criar uma variante ou reforço claro no `Card` para estado ao vivo de alto destaque (ex.: `positive-strong` ou aprimorar `positive` com borda `border-live/80` + `ring-2 ring-live/40` + glow esmeralda equilibrado, mantendo a identidade da aba central).
2. Em **`LiveSlideThumbCard.tsx`**:
   - Expansão permanente sutil do slide ativo: `scale-[1.06]` + `z-10` com padding vertical suficiente no scroll container (`py-3.5`) para não cortar a borda/glow.
   - Substituir `transition-all duration-300` por transição **instantânea na troca de cor/borda** (ou `duration-150` apenas em `transform` via `transition-transform duration-150 ease-out`) — zero rastro visual do slide anterior!
3. Reproduzir via Playwright/Chromium e corrigir qualquer bug lógico de duplo destaque encontrado (ex.: em `LiturgyItemCard` / `isLiturgyItemLive`, priorizar match exato por `item.id` antes de fallback por `songId`/`reference`, garantindo no máximo 1 card destacado quando houver duplicatas no roteiro).
4. Validar com vídeo curto em 20–30 fps trocando slides rapidamente (`NAV_NEXT`/`NAV_PREV`).

---

## Fase 5 — Barra superior editável com slots de ferramentas

### Escopo solicitado
> *"adicionar a barra editavel na parte superior de poder adicionar a ferramenta que vc quer como biblia, automacoes etc, meio q separando a parte de cima em slots"*

### Decisões confirmadas
1. **Persistência global estilo VS Code (`settings.json`):** Criar um arquivo JSON global de configuração no daemon (validado com Zod v4, ex.: `settings.json` em `CORDIS_DATA_DIR`), começando pelos slots da barra superior (`topbar.slots`) e pronto para receber futuras preferências globais sem proliferar arquivos soltos.
2. **Escopo:** Executar **Fases 4 → 2 → 3 → 1 → 5**; **Fase 6 (Modern Web Guidance)** fica **fora deste round** por enquanto.
3. **Catálogo inicial de atalhos:** Bíblia (`Ctrl+B`), Automações, Palco/Alertas, Timer, Tema de Projeção, Monitores, Importar Holyrics, Lixeira, Controle Remoto, CLI.
4. **Posição e capacidade:** 3–4 slots compactos na barra superior (editáveis via popover `"Personalizar"` / `+`, sem drag complexo na v1).

### Proposta técnica
- Criar contrato `TopBarSlotItem` (tipado, zero strings soltas) + store/hook `useTopBarSlots` com lista padrão enxuta e validação Zod v4.
- Manter `OperatorTopBar.tsx` `<= 120` linhas (orquestrador fino), delegando a renderização para `<TopBarToolSlots />` e `<TopBarSlotEditorPopover />`.
- Respeitar `glass="xl"` na camada irmã `-z-10` (sem quebrar o backdrop root corrigido em `065375a`).
- Validar visualmente em `1280px` e `1440px` para zero overflow/truncamento com `WindowControls`.

---

## Fase 6 — Auditoria Chrome Modern Web Guidance

### Contexto
O **Modern Web Guidance** do Chrome (`developer.chrome.com` / `web.dev`) é um conjunto de guias e checagens de recursos nativos modernos da plataforma web (Baseline).

### Proposta (auditoria conservadora, sem novas dependências sem aprovação)
1. Rodar `bun x modern-web-guidance@latest` (ou consultar guias online read-only, conforme aprovação do usuário) focado em padrões relevantes ao Cordis:
   - `dialog` / `popover` top-layer & animação (`@starting-style`, `transition-behavior`)
   - `scrollbar-gutter`, `overscroll-behavior`, `overflow: clip`
   - `content-visibility: auto` para listas longas
   - `:focus-visible`, `forced-colors`, `prefers-reduced-motion`
   - Semântica de formulários (`enterKeyHint`, `autoComplete`, `aria-invalid`, `aria-describedby`)
   - `loading="lazy"` / `decoding="async"` / `fetchpriority` em imagens
2. Gerar um relatório objetivo separando:
   - **Ganhos rápidos seguros** (CSS/atributos nativos que respeitam Tauri WebView + `AGENTS.md`/`DESIGN.md`).
   - **Incompatíveis / desnecessários** (ex.: substituir `motion/react` ou `radix-ui`, que já estão padronizados no projeto).
3. Aplicar apenas o subconjunto aprovado pelo usuário.

---

## Ordem de Execução Sugerida
1. **Fase 4** (Slide ativo: destaque + investigação de duplo ativo — maior impacto ao vivo durante o culto).
2. **Fase 2** (Inputs vermelhos / validação inline em modais).
3. **Fase 3** (Idempotência de confirmar/salvar/disparar).
4. **Fase 1** (`<CopyButton />` padronizado).
5. **Fase 5** (Barra superior editável em slots — após confirmar layout e persistência).
6. **Fase 6** (Auditoria Modern Web Guidance — após fechar os itens funcionais).

Em cada fase: implementar → `make check` → `make test-e2e` (quando houver impacto em UI/fluxo) → validação visual via screenshot/vídeo → commit semântico.
