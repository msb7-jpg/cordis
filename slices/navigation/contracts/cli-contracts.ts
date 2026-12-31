/**
 * @module slices/navigation/contracts/cli-contracts
 * @description Contratos Zod v4 para controle de acesso opt-in da CLI, contagem de clientes WS e telemetria de status.
 */

import { z } from 'zod';

/**
 * Schema Zod para configuração persistida da interface de linha de comando (`data/cli-config.json`).
 * A exigência de janela do operador conectada é uma invariante fixa e não configurável.
 */
export const CliConfigSchema = z.object({
  enabled: z.boolean().default(false),
  autoStart: z.boolean().default(false),
});

/**
 * Configuração persistida da CLI do Cordis.
 */
export type CliConfig = z.infer<typeof CliConfigSchema>;

/**
 * Configuração padrão segura (opt-in) da CLI.
 */
export const DEFAULT_CLI_CONFIG: CliConfig = {
  enabled: false,
  autoStart: false,
};

/**
 * Schema Zod para atualização parcial da configuração da CLI.
 */
export const UpdateCliConfigPayloadSchema = z.object({
  enabled: z.boolean().optional(),
  autoStart: z.boolean().optional(),
});

/**
 * Schema Zod para contagem de conexões WebSocket ativas por papel de display.
 */
const WsClientCountsSchema = z.object({
  total: z.number().int().min(0),
  operator: z.number().int().min(0),
  projector: z.number().int().min(0),
  stage: z.number().int().min(0),
  broadcast: z.number().int().min(0),
});

/**
 * Contagem agregada de clientes WebSocket conectados ao daemon.
 */
export type WsClientCounts = z.infer<typeof WsClientCountsSchema>;

/**
 * Schema Zod para o estado combinado da CLI e displays retornado por `/api/cli/config`.
 */
export const CliAccessStatusSchema = z.object({
  config: CliConfigSchema,
  clientCounts: WsClientCountsSchema,
});

/**
 * Snapshot de configuração e conectividade exibido na tela de Linha de Comando (CLI).
 */
export type CliAccessStatus = z.infer<typeof CliAccessStatusSchema>;

/**
 * Códigos estruturados retornados quando uma chamada da CLI é recusada ou falha.
 */
export const CliErrorCode = {
  LOOPBACK_ONLY: 'LOOPBACK_ONLY',
  CLI_DISABLED: 'CLI_DISABLED',
  OPERATOR_UI_CLOSED: 'OPERATOR_UI_CLOSED',
  UI_SESSION_INVALID: 'UI_SESSION_INVALID',
  DAEMON_UNREACHABLE: 'DAEMON_UNREACHABLE',
} as const;
