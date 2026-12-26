# Round 6 — Notas (`docs/notes/notes.md`)

Plano enxuto para resolver os 3 itens pendentes em `docs/notes/notes.md` (sem alterar detecção de monitores):

1. **CLI (`cordis-cli` / `--help`):** validar disponibilidade do daemon, flag opt-in `enabled` e janela do operador aberta (`GET /api/cli/config`) antes de imprimir o manual de ajuda.
2. **Drag-and-drop em tempo real (`ReorderList`):** encapsular `Reorder.Group`, `Reorder.Item`, `useDragControls`, `useMotionValue` e `animate` de `motion/react` em `apps/ui/src/components/ui/motion/reorder-list.tsx`, com alça `GripVertical` maior (`h-4 w-4`) e tooltip `"Arrastar para reordenar"`. Aplicar em **Roteiro** (preservando drop externo HTML5) e **Atalhos fixos (`TopBarToolSlots`)**, persistindo apenas no `onDragEnd`.
3. **Responsividade e limites mínimos (`responsivity.png`):**
   - `tauri.conf.json`: `minWidth: 1024`, `minHeight: 640` na janela principal.
   - `OperatorConsoleColumns.tsx`: `minSizes={[24, 34, 22]}` (evita esmagar abas e player).
   - `OperatorView.tsx`: `min-w-[960px] min-h-[560px]` com `overflow-x-auto`.
   - `LiturgyColumnTabsBar.tsx` / `segmented-control.tsx`: `min-w-0 overflow-hidden` + `truncate` nos labels das 6 abas.
   - `OperatorTopBar.tsx`: `min-w-0` + `<Kbd>` responsivo abaixo de `lg`/`xl`.
   - `PlayerTransportControls.tsx`: container query para não esmagar o slider de volume em painéis estreitos.
