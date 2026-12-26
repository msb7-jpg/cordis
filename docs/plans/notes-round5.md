# Plano — Rodada 5 de Notas (`docs/notes/notes.md`)

Planejamento técnico para os 7 novos itens adicionados em `docs/notes/notes.md`, seguindo os padrões de arquitetura (`AGENTS.md`, `docs/DESIGN.md`, `docs/PATTERNS.md`) e a skill `humanizer`.

---

## 1. Atalho `Delete` no Roteiro com Modal de Confirmação
- **Arquivos:**
  - `slices/liturgy/ui/hooks/useLiturgyDeleteShortcut.ts` (novo hook focado)
  - `slices/liturgy/ui/components/LiturgyScheduleColumn.tsx`
- **Comportamento:**
  - Escuta `keydown` (`event.key === 'Delete'`) apenas quando `activeTab === 'ROTEIRO'` e há `selectedLiturgyItemId`.
  - Ignora eventos quando o foco está em `INPUT`, `TEXTAREA`, `contentEditable` ou qualquer `[role="dialog"]` (mesmo padrão de segurança de `useWorkspaceEnterShortcut`).
  - Abre `confirmDialog` (`@ui/core/dialog/dialog-store`) pedindo confirmação com o título do item antes de chamar `controller.handleRemoveItem(item.id)`.

## 2. Atalhos Fixos com Drag & Drop + Ícone Minimalista de Arraste
- **Arquivos:**
  - `apps/ui/src/components/ui/icons.tsx` (exportar `GripVertical`)
  - `slices/navigation/ui/components/TopBarToolSlots.tsx` (extrair helper se passar de 200 linhas)
  - `slices/liturgy/ui/components/LiturgyItemCard.tsx`
- **Comportamento:**
  - No popover de **Atalhos fixos**:
    - Grupo superior **Fixados**: apenas os itens ativos, na ordem exata de `topbar.slots`, arrastáveis com `draggable`, indicador de soltar (`h-0.5`), `Check` verde e ícone minimalista `GripVertical` (sem texto).
    - Separador + grupo inferior **Disponíveis**: demais ferramentas em ordem fixa do catálogo.
    - Remove as setas `←` / `→` redundantes.
    - Reordenar persiste via `updateSettings.mutate({ topbar: { slots } })` preservando comentários JSONC.
  - No **Roteiro** (`LiturgyItemCard`): adiciona o mesmo `GripVertical` discreto e sem texto no canto direito do cabeçalho do card.

## 3. Nomes Consistentes para Configurações (JSON)
- **Referência:** `docs/notes/confunsing-names.png`
- **Padrão proposto (sem expor nome do arquivo `settings.json`):**
  - Menu `Ferramentas`, Command Palette (`Ctrl+K`) e tooltip da topbar: **`Configurações (JSON)`**
  - Slot compacto no popover: **`Config (JSON)`** (ou **`Configurações`**)
  - Título do modal: **`Configurações`**
  - Abas internas do modal: **`Geral (JSON)`** | **`Atalhos (JSON)`** *(sem `.json` nos nomes de arquivo, ou manter `settings.json` / `keybindings.json` apenas nas abas — confirmar com usuário)*

## 4. Diretriz de Microcopy + Rodada `humanizer` na UI
- **Referências:** `docs/notes/settings-text-not-needed.png`, `docs/notes/not-needed-text.png`
- **Diretriz nova em `docs/DESIGN.md`:**
  - Textos de UI orientam o que o usuário pode fazer na tela; nunca descrevem detalhes internos de implementação (`JSONC`, `Error Lens`, `Monaco`, `WebSocket`, `SQLite`, `Zod`, nomes de arquivo como `settings.json`).
- **Ajustes mapeados:**
  - `SettingsModal.tsx`: remover o subtítulo `"JSONC com comentários //, auto-formatação, Error Lens e autocomplete (Ctrl+Space)"`.
  - `TopBarToolSlots.tsx`: `"Personalizar atalhos da barra superior (settings.json)"` → `"Personalizar atalhos"`, toast `"Falha ao salvar atalhos"`.
  - `useSettingsModalController.ts`: `"Configurações salvas"` / `"Atalhos salvos"`.
  - `DiagnosticsModal.tsx`: `"Online (WebSocket Ativo)"` → `"Conectado"`.
  - Manter `"WebSocket"` apenas em `ObsConnectionModal.tsx` (nome literal do menu do OBS Studio) e `/api/settings/schema` apenas dentro do prompt copiável para agente em `cli-command-catalog.ts`.

## 5. Preview de Slides na Tela de Arquivos (`PPTX / PDF`)
- **Arquivos:**
  - `slices/pptx/ui/components/PptxPreviewModal.tsx` (novo, reutilizando `<Lightbox>`)
  - `slices/pptx/ui/components/pptx-files-menu-helpers.ts`
  - `slices/pptx/ui/components/PptxFilesPanel.tsx`
- **Comportamento:**
  - Ação **"Pré-visualizar slides"** no menu de contexto (botão direito) de cada deck.
  - Abre `<Lightbox>` (16:9) com imagem rasterizada do slide atual, botões **Anterior / Próximo**, navegação por setas `←` / `→`, contador `1 / N`, e botão **Abrir no Workspace**.
  - Fallback limpo com o texto do slide quando `renderEngine === 'text_fallback'` ou sem `imageUrl`.

## 6. Pastas de Imagens com Previews Empilhadas ("Espiando")
- **Arquivos:**
  - `slices/media/ui/components/MediaGridFolderList.tsx`
  - `slices/media/ui/components/MediaGridPanel.tsx` (passar lista `media` ou mapa `previewsByFolder`)
  - `slices/media/ui/hooks/media-grid-helpers.ts` (helper `collectFolderPreviewThumbs`)
- **Comportamento:**
  - Para pastas que contenham imagens (diretamente ou em subpastas), exibe até **3 miniaturas** (`getMediaThumbUrl`) levemente deslocadas/inclinadas **espiando pelo topo** da aba da pasta.
  - Mantém nome da pasta, drag-over highlight e menu de contexto.
  - Pastas sem imagens continuam com visual compacto limpo.

## 7. Remover Barra Horizontal Morta + Breadcrumb Colapsável
- **Referência:** `docs/notes/dead-horizontal-bar.png`
- **Arquivos:**
  - `slices/media/ui/components/MediaGridToolbar.tsx`
  - `slices/pptx/ui/components/PptxFilesToolbar.tsx`
  - `slices/media/ui/components/MediaFolderBreadcrumbs.tsx`
- **Comportamento:**
  - Corrigir `showBreadcrumbs` de `Boolean(currentFolder) || immediateChildFoldersCount > 0` para **`Boolean(currentFolder)`** nos dois toolbars (elimina a barra vazia na raiz).
  - Em `MediaFolderBreadcrumbs`: exibir `Pasta Pai > Pasta Filho > Pasta Neta` com a pasta ativa em destaque.
  - Quando profundidade **`> 3` níveis**, colapsar prefixos antigos exibindo botão **`..`** (volta um nível acima e também aceita drop de arquivos) seguido dos **últimos 3 segmentos**: `.. > Avô > Pai > Atual`.
  - Justificativa do corte `3`: a coluna esquerda é estreita (`~320–360px`); até 3 segmentos + `..` cabem sem truncar ou gerar scroll horizontal.

---

## Decisões Rápidas Antes de Implementar
1. Nas **abas internas do modal de Configurações**, prefere **`Geral (JSON)` | `Atalhos (JSON)`** (sem nome de arquivo) ou manter `settings.json` | `keybindings.json` só nas abas?
2. No **breadcrumb de pastas aninhadas**, o corte em **`> 3` níveis** (`.. > Avô > Pai > Atual`) fica bom?
3. No **preview de pastas de imagens**, aplicar apenas na aba **Imagens** (e em `Todos`), mantendo Vídeos/Áudio/Arquivos compactos — ou incluir miniatura de vídeo também?
