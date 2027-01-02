# Tasks

## 1. Primitives de ícone e guia de margem segura (`projection-theme-typography-modal`)

- [ ] 1.1 Exportar `SquareDashed` (adaptado de `lucide-react` via `adaptIcon`, `strokeWidth={1.5}` travado) em `apps/ui/src/components/ui/icons.tsx`; verificar com `bun run typecheck`.
- [ ] 1.2 Adicionar a prop opcional `showSafeAreaGuide?: boolean` em `slices/navigation/ui/components/ProjectorScreen.tsx` renderizando o overlay pontilhado no `previewWrapperRef` não escalado com `padding: `${effectiveConfig.safeAreaMarginPercent}%`` (mantendo `ProjectorScreen.tsx` `<= 200` linhas efetivas); verificar com teste unitário/snapshot ou render de `ProjectorScreen`.
- [ ] 1.3 Garantir que `slices/navigation/ui/hooks/useAutoFitText.ts` reexecute a medição de auto-fit quando `fontFamily` mudar (conectado a `ForegroundTextDisplay.tsx` se necessário); verificar com teste unitário ou checagem de tipo.

## 2. Novo layout em 2 colunas da aba Tipografia (`projection-theme-typography-modal`)

- [ ] 2.1 Atualizar `slices/navigation/ui/components/ThemeTypographyPreview.tsx` para preencher toda a largura da coluna esquerda (removendo `max-w-md`), exibir `<Badge variant="secondary" size="xs">16:9</Badge>`, `SegmentedControl` `[2 linhas] [4 linhas] [Versículo]` com `INITIAL_SCREEN_STATE.background` (`SONG` e `BIBLE` `'Salmos 23:1 · ACF'`) e botão toggle `[Guias de margem]` com `SquareDashed` e `aria-pressed` (padrão ligado), preservando `[data-testid="theme-typography-preview"] [data-slot="aspect-fit-frame"]`.
- [ ] 2.2 Refatorar `slices/navigation/ui/components/ThemeTypographyFields.tsx` para pilha vertical na coluna direita (`Fonte Padrão`, grid 2 colunas `Alinhamento Vertical` | `Cor do Texto` com `<ColorInput size="sm" />` + input HEX `#RRGGBB` validado em `<Surface className="h-8">`, `Tamanho do Texto`, `Margem Segura Padrão`, `Peso (Negrito)` `[Normal] [Semi] [Bold]`), sem `strokeWidth` overrides nem violações de `shadcn/*`.
- [ ] 2.3 Atualizar `slices/navigation/ui/components/ProjectionThemeModal.tsx` para montar o grid 2 colunas na aba `Tipografia` com divisor vertical `border-r border-border-subtle`, padding apenas à esquerda (`pl-*`) na coluna direita, e moldura sutil no ícone do header; manter `Fundos` e rodapé (`Restaurar Padrões`, `Fechar`, `Salvar Tema Global`) funcionando sem overflow em `1024×720` e `1280×720`.
- [ ] 2.4 Reconciliar o copy dos toasts em `slices/navigation/ui/hooks/useProjectionThemeDraft.ts` (`"Tema Global"` vs `"Tema"`) conforme decisão do usuário.

## 3. Testes unitários e E2E

- [ ] 3.1 Adicionar/atualizar testes unitários para os presets de amostra (`2 linhas`, `4 linhas`, `Versículo`), toggle de guias de margem e validação de input HEX em `slices/navigation/ui/__tests__/`.
- [ ] 3.2 Executar `bun test slices/navigation/` e confirmar que todos os testes da fatia passam.

## 4. Verificação integrada

- [ ] 4.1 Executar `make check` e confirmar saída `0` sem novos warnings.
- [ ] 4.2 Executar `bunx playwright test e2e/operator-console.e2e.ts e2e/remote-parity-and-motion.e2e.ts` (ou `make test-e2e`) confirmando que o preview 16:9 mantém dimensões válidas e os asserts do modal passam; validar visualmente o layout 2 colunas em `1024×720` e `1280×720`.

## Workflow follow-up

- Atualizar `docs/FLOWS.md` (seção de Tema da Projeção) e remover o item concluído de `docs/notes/notes.md`.
- Criar commit semântico e arquivar a change após validação.
