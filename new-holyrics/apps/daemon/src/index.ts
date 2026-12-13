/**
 * @module lumen/daemon
 * @description Ponto de entrada e orquestrador central do servidor de aplicação e WebSocket nativo do LumenLite.
 *
 * ## Responsabilidades:
 * - Inicializar persistência SQLite WAL e semente do acervo musical offline.
 * - Compor dependências (`FsmEngine`, `DbClient`, repositórios e motores de fatias).
 * - Instanciar o roteador de API REST (`createApiRouter`) e o manipulador WebSocket (`createWebSocketHandler`).
 * - Inicializar o servidor HTTP e WebSocket de ultra-baixa latência (`Bun.serve`).
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { FsmEngine } from '@lumen/core';
import { createLogger } from '@lumen/core/logger';
import { AutomationRepository, DagRunner, ObsClient } from '@slices/automation';
import { BibleRepository } from '@slices/bible';
import { KeymapRepository } from '@slices/keymap';
import { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import { MediaRepository } from '@slices/media';
import { DisplayRepository } from '@slices/navigation';
import { PptxRepository } from '@slices/pptx';
import { RemoteAuthManager } from '@slices/remote';
import type { Song } from '@slices/songs';
import { SongHistoryRepository, SongRepository, VagalumeClient } from '@slices/songs';
import { StageEngine } from '@slices/stage';
import defaultSongs from '../../../slices/songs/default-songs.json';
import { createApiRouter } from './api/router';
import { DbClient } from './db/db-client';
import { bindFsmLifecycle } from './fsm-lifecycle';
import type { WebSocketData } from './ws/ws-handler';
import { createWebSocketHandler } from './ws/ws-handler';

const logger = createLogger('daemon');
const PORT = parseInt(process.env.PORT || '4040', 10);

const fsm = new FsmEngine();
const dbClient = new DbClient();
const songRepo = new SongRepository(dbClient.getDb());
const songHistoryRepo = new SongHistoryRepository(dbClient.getDb());
const vagalumeClient = new VagalumeClient();
const bibleRepo = new BibleRepository(dbClient.getDb());
const liturgyRepo = new LiturgyRepository();
const automationRepo = new AutomationRepository();
const keymapRepo = new KeymapRepository();
const mediaRepo = new MediaRepository();
const displayRepo = new DisplayRepository();
const stageEngine = new StageEngine();
const remoteAuth = new RemoteAuthManager(PORT, 3000);
const pptxRepo = new PptxRepository();

const activeAutomationGraph = automationRepo.load();
const obsClient = new ObsClient(activeAutomationGraph.obsConnection);
obsClient.connect();

const dagRunner = new DagRunner(automationRepo, obsClient, command => fsm.dispatch(command));

songRepo.seedIfEmpty(defaultSongs as Song[]);
logger.info({ songsCount: songRepo.count() }, 'Acervo inicializado');

if (!bibleRepo.hasBibles()) {
  const bibleSeedPath = resolve(import.meta.dir, '../../../slices/bible/pt_acrf.bib');
  if (existsSync(bibleSeedPath)) {
    bibleRepo.seedFromBibFile(bibleSeedPath, 'ACF', 'Almeida Corrigida e Fiel');
    logger.info({ versesCount: bibleRepo.count('ACF') }, 'Bíblia ACF populada no primeiro boot');
  }
}

const apiRouter = createApiRouter({
  fsm,
  songRepo,
  songHistoryRepo,
  vagalumeClient,
  bibleRepo,
  liturgyRepo,
  automationRepo,
  dagRunner,
  keymapRepo,
  mediaRepo,
  displayRepo,
  stageEngine,
  remoteAuth,
  pptxRepo,
  obsClient,
});
const wsHandler = createWebSocketHandler({ fsm, stageEngine, displayRepo, logger });

logger.info({ port: PORT }, 'Inicializando Daemon LumenLite...');
const server = Bun.serve<WebSocketData>({
  hostname: '0.0.0.0',
  port: PORT,
  fetch(request, serverInstance) {
    return apiRouter.handle(request, serverInstance);
  },
  websocket: wsHandler.websocket,
});

wsHandler.bindFsm(server);
bindFsmLifecycle({ fsm, songRepo, songHistoryRepo, dagRunner, logger });

logger.info({ port: server.port, url: `http://localhost:${server.port}` }, 'Daemon LumenLite ativo e pronto');
