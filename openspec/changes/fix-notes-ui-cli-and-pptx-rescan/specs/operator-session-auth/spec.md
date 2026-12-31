# Spec Delta

## Purpose

Garante que mutações compartilhadas acionadas pela UI do operador (como cronômetros e alertas de palco) sejam autorizadas de forma confiável e não exibam erros de CLI desativada quando a sessão local está ausente ou expirada.

## ADDED Requirements

### Requirement: Operator UI shared mutations do not require CLI enabled
The daemon MUST allow authenticated local operator UI requests to execute shared mutation endpoints (such as `/api/stage/timer`, `/api/stage/alert`, `/api/stage/pastor-message`, and `/api/stage/uppercase`) even when the CLI integration is disabled.

#### Scenario: Operator starts timer while CLI is disabled
- **WHEN** the operator desktop UI sends `POST /api/stage/timer` from loopback with a valid `X-Cordis-Ui-Session` header while `cli.enabled` is `false`
- **THEN** the daemon accepts and executes the timer command with HTTP 200

### Requirement: Clear error when operator UI session header is missing or stale
When a shared mutation request comes from a loopback caller that is not authenticated as a valid operator session and does not explicitly identify itself as a CLI request, the daemon MUST return a session-related error instead of claiming the CLI is disabled unless the CLI gate explicitly applies.

#### Scenario: Operator UI sends request before session nonce is synchronized
- **WHEN** a request reaches `POST /api/stage/timer` from loopback without a matching `X-Cordis-Ui-Session` header and without a valid remote operator token
- **THEN** the daemon rejects the request with HTTP 403 and a clear message distinguishing missing/stale session from CLI configuration

#### Scenario: Operator UI reconnects after daemon restart
- **WHEN** the WebSocket reconnects and receives a new `SYNC_STATE` containing `operatorSessionNonce`
- **THEN** subsequent HTTP mutations from the operator UI include the updated `X-Cordis-Ui-Session` header automatically
