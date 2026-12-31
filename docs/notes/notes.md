# Notas e Pendências do Cordis

## Ajustes & Investigações em Aberto

- [ ] **Bordas arredondadas na janela do Linux (AppImage)**
    - Adiado até testar transparência/sombra em um Linux AppImage real (`decorations: false` sem `transparent: true`).

tive o seguinte erro ao ligar o cronometro na tela, notificação de erro -> CLI desativada. Ative em Ferramentas → Linha de Comando (CLI).
![](cli-disabled-error.png)

nao entendi a causa do erro dado que nao sao independentes? pq a cli atrapalha essa funcao?

![](responsivity-breaking-in-actions.png)
aqui embaixo tb ta quebrando, queria um comportamento similar a em media grid actions que fica so o icone e o texto desaparece

![](slide-resolution-off.png) -> basicamente o slide ta ocuoando toda largura, ele deveria seguir o mesmo padrao visual das iamgens, audios e tal, e ele ta ficando em uma linha so, ao inves do layout igual ao dos outros, pq isso ta fazendo

outro bug que achei ja estar resolvido, do estado dos modais nao ser resetado, basicamente acontece por exemplo no modal da tela de automações, e clico no modal nested do obs de configurar, e aperto esc, e dps volto pra tela de automações, o mesmo nested modal vai estar aberto

![](scroll-not-going-to-end.png) basicamente ele nao mostra o item até o fim qd dou scroll nesse modal das uatomações tb

arrastar um arquivo de outra tela por exemplo meu explorador de rquivos para o media grid actions nao esta funcionando, preicsamos entender o pq para corrigir
  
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
