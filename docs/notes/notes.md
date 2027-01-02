# Notas e Pendências do Cordis

> [!NOTE]
> Ao concluir qualquer correção ou feature listada aqui, remova o item resolvido e quaisquer screenshots órfãos em `docs/notes/` no mesmo commit.

## Ajustes & Investigações em Aberto

### Infra / Plataforma

- [ ] **Bordas arredondadas na janela do Linux (AppImage)**
  - Adiado até testar transparência/sombra em um Linux AppImage real (`decorations: false` sem `transparent: true`).

---

## Manuais / Testes / Infra Externa

- [ ] Registrar app no **Microsoft Winget** (e Linux posteriormente).
- [ ] Configurar **assinatura de código (code signing)** para evitar alertas de "fornecedor desconhecido".
- [ ] Testar extensivamente todas as partes do app antes da 1.0.
- [ ] Adicionar mídias no Holyrics original para validar importação de mídias e fundos.
- [ ] Validar **auto-present no 2º monitor** no build/artifact final (`useAutoPresentSecondary`).
- [ ] Testar uso de **IA (CLI)** para montar o roteiro de culto completo após importar as artes da igreja.
- [ ] Executar **profile no Linux AppImage** em hardware lento para mapear gargalos.

---

## Adiado / Fora de Escopo

- [ ] **Divisão inteligente de músicas em slides e repetições (`1x`, `2x`)** _(Spec escrita — aguardando exemplos práticos)_
  - Ver [`docs/plans/song-auto-split.md`](../plans/song-auto-split.md).
  - Compartilhar 3–5 letras reais com quebras problemáticas e confirmar onde exibir indicadores `1x`/`2x` e sintaxe de manter linhas juntas.

- [ ] **Aplicar Chrome Modern Web Guidance**
  - Avaliar guias nativos/Baseline aplicáveis sem quebrar `AGENTS.md`/`DESIGN.md`.

- [ ] **Padrão obrigatório para hooks (`use*Options` / `use*Return`)**
  - Definir todas as funções dentro do hook (não no objeto de retorno), padronizar interfaces `use<Nome>Options` e `use<Nome>Return` com tipagem completa e TSDoc.
