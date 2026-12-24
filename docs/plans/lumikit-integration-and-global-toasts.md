# Plano de Integração: Lumikit SHOW (DMX) & Sistema Global de Notificações (Toasts)

> Especificação técnica e mapeamento de endpoints do Lumikit SHOW WebRemote e arquitetura do sistema global de toasts para feedback de automação no Cordis.

---

## 1. Contexto e Decisões Aprovadas

1. **Feedback UX via Toasts Globais:**
   - Aprovada a decisão de adotar um **sistema global de toasts** (sucesso, erro, alerta, info) na interface do operador.
   - **Motivação principal:** Feedback reativo nas **Automações**. Sempre que um gatilho de automação rodar (ex.: troca de slide com condição específica atendida, envio de cena DMX ou mudança de cena no OBS), o operador que está no controle visualiza toasts discretos confirmando o sucesso ou alertando sobre erros de execução.

2. **Integração com Lumikit SHOW (Iluminação / DMX):**
   - Mapeamento realizado diretamente na instalação ativa do Lumikit SHOW (`C:\Program Files\Lumikit\`) e validado em tempo de execução via WebRemote em `http://192.168.1.12:5000/`.
   - Os arquivos de show (`C:\Program Files\Lumikit\shows\Live.show`, `MovingPanels.show`, etc.) definem o patch e as cenas no Lumikit. O WebRemote expõe dinamicamente o estado e os controles do show que estiver aberto.
   - O protocolo primário para o Cordis é o **HTTP REST (WebRemote)** pela porta 5000. Protocolos secundários disponíveis no Lumikit incluem OSC (UDP 8000/9000) e UDP direto.

---

## 2. Mapeamento Completo da API do Lumikit SHOW (WebRemote)

### 2.1. Especificações do Protocolo
* **Método HTTP:** Todas as chamadas de serviço são **`GET`**.
* **Padrão de URL:** `http://<IP>:5000/services/<serviço>/<parâmetro1>/<parâmetro2>/...`
* **Formato de Resposta (JSON):** Envelope padronizado `{"data": [ ... ]}`
  * Sucesso em comando de ação: `{"data": ["OK"]}`
  * Erro de sintaxe / serviço inexistente / parâmetros incorretos: `{"data": ["ERROR"]}`
  * Falha na execução da ação: `{"data": ["EXCEPTION"]}`
  * Janela fechada (Playback/CUEs/Timeline): `{"data": ["ERROR"]}`
  * Show bloqueado por senha de operação: `{"data": [{"locked":"true"}]}`
* **Codificação:** Declarado em `charset=windows-1252`. Nomes com acentos devem ser decodificados nessa codificação.
* **Indexação Baseada em Zero (0-indexed):**
  * Página 1 = índice `0`, Página 2 = índice `1`.
  * Cena A = índice `0`, Cena B = índice `1`, ..., Cena P = índice `15`.

---

### 2.2. Catálogo de Endpoints e Ações

#### A. Status e Inspeção Geral
| Endpoint | Descrição | Exemplo de Resposta |
| :--- | :--- | :--- |
| `GET /services/show_get_status` | Consulta estado completo: show ativo, blackout, página/cena ativas, status de janelas (Playback, CUEs, Timelines), relógio e forms. | `{"data":[{"showname":"","lang":"br","blackout":"false","locked":"false","activeScene":{"activePage":"0","activeScene":"1"},"playback":{"active":"true"},"cues":{"active":"true","pages":["Page 1"]},"timelines":{"active":"false"}}]}` |

#### B. Controle de Blackout
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/main_set_blackout_on` | Ativa o Blackout imediatamente. |
| `GET /services/main_set_blackout_off` | Desativa o Blackout. |
| `GET /services/main_is_blackout_on` | Retorna o estado atual do blackout (`"true"` ou `"false"`). |

#### C. Cenas da Grade Principal (EDMX)
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/edmx_change_scene/<página>/<cena>` | Dispara uma cena específica. Ex.: `/services/edmx_change_scene/0/2` (ativa a 3ª cena da 1ª página). |
| `GET /services/edmx_get_active_scene` | Retorna `{"activePage": "0", "activeScene": "2"}` da cena ativa no momento. |
| `GET /services/edmx_get_scenes_status/<página>` | Retorna nome e cor das 16 cenas da página solicitada. |

#### D. Funções Extras (EF)
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/main_press_ef/<índice>` | Pressiona o botão de função extra indicado (0-indexed). |
| `GET /services/main_release_ef/<índice>` | Solta o botão de função extra indicado. |
| `GET /services/main_get_ef_status` | Retorna o estado das funções extras da janela principal. |

#### E. Faders de Playback *(Exige janela de Playback aberta)*
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/playback_is_active` | Verifica se a janela de Playback está aberta. |
| `GET /services/playback_get_levels/<página>` | Retorna nome, cor, nível (0 a 255) e estado das 16 cenas da página no Playback. |
| `GET /services/playback_set_levels/<página>/<cena>/<valor>` | Define o fader da cena no Playback com nível `valor` (0 a 255; 0 retira a cena do playback). Com `<cena>` >= 16, ajusta o fader Entrada DMX. |
| `GET /services/playback_release_all` | Libera todos os faders ativos no Playback. |

#### F. Disparos de CUEs *(Exige janela de CUEs aberta)*
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/cues_is_active` | Verifica se a janela de CUEs está aberta. |
| `GET /services/cues_get_page_names` | Retorna lista de páginas de CUEs configuradas. |
| `GET /services/cues_get_page_status/<página>` | Retorna nomes e estado dos botões da página. |
| `GET /services/cues_press/<página>/<botão>` | Dispara o botão de CUE indicado (0-indexed). |
| `GET /services/cues_release/<página>/<botão>` | Libera o botão de CUE indicado. |
| `GET /services/cues_release_page/<página>` | Libera todos os botões de CUE da página informada. |
| `GET /services/cues_release_all` | Libera todos os botões de CUE de todas as páginas. |

#### G. Timelines *(Exige janela de Timelines aberta)*
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/timeline_is_active` | Verifica se a janela de Timelines está aberta. |
| `GET /services/timeline_get_names` | Retorna lista das timelines disponíveis. |
| `GET /services/timeline_get_status` | Retorna o estado da timeline em execução. |
| `GET /services/timeline_play/<id>` | Inicia a timeline especificada por ID. |
| `GET /services/timeline_stop` | Para a timeline atualmente em execução. |

#### H. Janelas Personalizadas (Custom Forms)
| Endpoint | Descrição |
| :--- | :--- |
| `GET /services/ff_get_forms` | Lista as janelas personalizadas (id, nome, ativa, hash). |
| `GET /services/ff_press/<janela>/<página>/<hash>/<controle>` | Pressiona um controle em formulário customizado validando hash anti-dessincronização. |
| `GET /services/ff_change/<janela>/<página>/<hash>/<controle>/<valor>` | Altera o valor de fader em formulário customizado. |

---

## 3. Arquitetura do Sistema Global de Toasts

### 3.1. Diretrizes de Design (Slate Pro Studio)
De acordo com `docs/DESIGN.md` e os tokens semânticos do Cordis:
* **Posicionamento:** Canto inferior direito (`bottom-4 right-4 z-50`) ou superior direito no `OperatorView`.
* **Superfície:** `bg-surface-elevated` com borda sutil (`border border-border/40`), raio de canto padrão (`rounded-md`), sombra de elevação (`shadow-lg`).
* **Variantes Semânticas:**
  * **Success:** Ícone `CheckCircle2`, acento verde esmeralda (`text-success` / `border-success/30`).
  * **Error / Destructive:** Ícone `AlertCircle`, acento vermelho carmesim (`text-destructive` / `border-destructive/30`).
  * **Warning:** Ícone `AlertTriangle`, acento âmbar (`text-warning` / `border-warning/30`).
  * **Info:** Ícone `Info`, acento ciano/azul (`text-primary` / `border-primary/30`).
* **Comportamento:** Auto-dispensa em 4 segundos por padrão, com botão de fechar manual e barra de progresso sutil ou animação suave de fade/slide (`animate-in fade-in slide-in-from-right-2`).

### 3.2. Armazenamento e Invocação (Preact Signals + WebSocket)
1. **Store de Toast na UI (`apps/ui/src/store/toast-store.ts`):**
   * Signal reativo `toasts = signal<ToastItem[]>([])`.
   * Métodos utilitários:
     * `toast.success(title, message?)`
     * `toast.error(title, message?)`
     * `toast.warning(title, message?)`
     * `toast.info(title, message?)`
2. **Disparo Remoto via WebSocket Daemon:**
   * O daemon pode emitir eventos `OPERATOR_TOAST` para clientes conectados.
   * `CordisWebSocketStore` escuta o evento e invoca `toast[level](title, message)`.

---

## 4. Integração: Automações + Lumikit + Notificações

```
[ Gatilho de Automação ]
(Ex.: Troca de Slide / Letra com seção 'Refrão')
          │
          ▼
[ DAG Runner (daemon) ]
          │
    ┌─────┴─────────────────────────────────┐
    ▼                                       ▼
[ Ação Lumikit SHOW ]              [ Feedback Operador ]
GET /services/edmx_change_scene/0/2       WebSocket emit:
    │                               'OPERATOR_TOAST'
    ├─► [200 OK]: "Cena 3 ativada" ──► Toast Sucesso (Verde)
    └─► [Erro/Timeout]: "Falha DMX" ─► Toast Erro (Vermelho)
```

### 4.1. Novos Componentes no DAG Runner (`slices/automation`)
1. **Ação `NOTIFY_OPERATOR`:**
   * Nó de automação que envia toast com mensagem personalizada ao operador.
   * Campos: `title`, `description`, `variant: 'success' | 'error' | 'warning' | 'info'`.
2. **Ação Nativa `LUMIKIT_ACTION`:**
   * Ação dedicada com presets:
     * `CHANGE_SCENE` (página e cena)
     * `TOGGLE_BLACKOUT` (`on` / `off`)
     * `TRIGGER_CUE` (página e botão)
     * `PLAY_TIMELINE` (id)
   * Opção: *"Notificar operador ao executar"* (`notifyOnExecution: boolean`), gerando toast automático com o resultado da chamada HTTP.

---

## 5. Roteiro de Execução (Fases)

### Fase 1: MVP Visual do Sistema de Toasts
* Criar primitive `ToastContainer` e `ToastItem` em `apps/ui/src/components/ui/toast.tsx` (ou componente dedicado).
* Criar `toast-store.ts` com Preact Signals.
* Adicionar painel de demonstração / botões de teste no ambiente de desenvolvimento para validação do design e ergonomia.

### Fase 2: Integração com WebSocket & Daemon
* Adicionar tipo de mensagem `OPERATOR_TOAST` no WebSocket daemon-to-UI.
* Conectar `CordisWebSocketStore` ao `toast-store`.

### Fase 3: Ação Lumikit no Módulo de Automação
* Criar serviço de integração `LumikitClient` em `slices/automation/daemon/integrations/lumikit-client.ts`.
* Adicionar tipos de nó `LUMIKIT_DMX` e `NOTIFY_OPERATOR` em `slices/automation/contracts/automation-contracts.ts`.
* Atualizar o executor de DAG (`dag-runner.ts`) e o editor de automações (`AutomationCanvas.tsx`).
