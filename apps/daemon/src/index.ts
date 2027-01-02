/**
 * @module cordis/daemon
 * @description Ponto de entrada e orquestrador central do servidor de aplicação e WebSocket nativo do Cordis.
 *
 * ## Responsabilidades:
 * - Inicializar persistência SQLite WAL e semente do acervo musical offline.
 * - Compor dependências (`FsmEngine`, `DbClient`, repositórios e motores de fatias).
 * - Instanciar o roteador de API REST (`createApiRouter`) e o manipulador WebSocket (`createWebSocketHandler`).
 * - Inicializar o servidor HTTP e WebSocket de ultra-baixa latência (`Bun.serve`).
 */

import { existsSync } from 'node:fs';
import { FsmEngine } from '@cordis/core';
import { createLogger } from '@cordis/core/logger';
import { AutomationRepository, DagRunner, LumikitClient, ObsClient } from '@slices/automation';
import { BibleRepository } from '@slices/bible';
import { KeymapRepository } from '@slices/keymap';
import { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import { MediaRepository } from '@slices/media';
import { MediaPlayerStateRepository } from '@slices/media/daemon/media-player-state-repository';
import { CliConfigRepository, DisplayRepository, SettingsRepository } from '@slices/navigation';
import { PptxRepository } from '@slices/pptx';
import { triggerStartupPptxSync } from '@slices/pptx/daemon/routes/pptx-router';
import { RemoteAuthManager } from '@slices/remote';
import type { Song } from '@slices/songs';
import { SongHistoryRepository, SongRepository, VagalumeClient } from '@slices/songs';
import { StageEngine } from '@slices/stage';
import { TrashRepository } from '@slices/trash';
import defaultSongs from '../../../slices/songs/default-songs.json';
import { createApiRouter } from './api/router';
import { DbClient } from './db/db-client';
import { bindFsmLifecycle } from './fsm-lifecycle';
import { resolveRuntimePaths } from './runtime-paths';
import { bindRuntimeState } from './runtime-state';
import { seedDefaultBackgrounds } from './seed-backgrounds';
import { createWebSocketHandler, type WebSocketData } from './ws/ws-handler';

await (await import('./cli')).runCliIfRequested(Bun.argv.slice(2));
const logger = createLogger('daemon');
const PORT = parseInt(process.env.PORT || '4040', 10);
const paths = resolveRuntimePaths();
const uiPort = paths.uiDistDir ? PORT : parseInt(process.env.UI_PORT || '3000', 10);

const fsm = new FsmEngine();
const dbClient = new DbClient(paths.dbPath);
const songRepo = new SongRepository(dbClient.getDb());
const songHistoryRepo = new SongHistoryRepository(dbClient.getDb());
const vagalumeClient = new VagalumeClient();
const bibleRepo = new BibleRepository(dbClient.getDb());
const liturgyRepo = new LiturgyRepository(paths.liturgyPath);
const automationRepo = new AutomationRepository(paths.automationPath);
const keymapRepo = new KeymapRepository(paths.keymapPath);
const mediaRepo = new MediaRepository(paths.mediaPlaylistsPath, paths.mediaDir);
const playerStateRepo = new MediaPlayerStateRepository(paths.mediaPlayerStatePath);
if (seedDefaultBackgrounds(paths.backgroundsSeedDir, paths.mediaDir, logger) > 0) {
  mediaRepo.scanMediaDirectory(true);
}
const settingsRepo = new SettingsRepository(paths.settingsPath);
const displayRepo = new DisplayRepository(paths.displaySettingsPath, settingsRepo);
const cliConfigRepo = new CliConfigRepository(paths.cliConfigPath, settingsRepo);
const operatorSessionNonce = crypto.randomUUID();
const stageEngine = new StageEngine(settingsRepo.getSettings().stage);
settingsRepo.subscribe(updated => stageEngine.applyDefaults(updated.stage));
const remoteAuth = new RemoteAuthManager(PORT, uiPort, paths.remoteConfigPath);
const pptxRepo = new PptxRepository(paths.pptxDecksPath, paths.pptxFilesDir);
const trashRepo = new TrashRepository(paths.dataDir);
const initialAutomation = automationRepo.load();
const obsClient = new ObsClient(initialAutomation.obsConnection);
obsClient.connect();
const lumikitClient = new LumikitClient(initialAutomation.lumikitConnection);
const wsHandler = createWebSocketHandler({ fsm, stageEngine, displayRepo, liturgyRepo, operatorSessionNonce, logger });
const resolveBackgroundName = (source: string): string => {
  if (!source.startsWith('/api/media/stream/')) return source;
  const mediaId = source.slice('/api/media/stream/'.length);
  return mediaRepo.listMedia().find(item => item.id === mediaId)?.name || mediaId || source;
};
const dagRunner = new DagRunner(
  automationRepo,
  obsClient,
  command => fsm.dispatch(command),
  toast => wsHandler.publishOperatorToast(toast),
  resolveBackgroundName,
  lumikitClient,
);

songRepo.seedIfEmpty(defaultSongs as Song[]);
logger.info({ songsCount: songRepo.count() }, 'Acervo inicializado');

if (!bibleRepo.hasBibles()) {
  if (existsSync(paths.bibleSeedPath)) {
    bibleRepo.seedFromBibFile(paths.bibleSeedPath, 'ACF', 'Almeida Corrigida e Fiel');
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
  playerStateRepo,
  displayRepo,
  settingsRepo,
  cliConfigRepo,
  operatorSessionNonce,
  getClientCounts: () => wsHandler.getClientCounts(),
  stageEngine,
  remoteAuth,
  pptxRepo,
  trashRepo,
  obsClient,
  lumikitClient,
  thumbCacheDir: paths.thumbCacheDir,
  ffmpegBinaryPath: paths.ffmpegBinaryPath,
  bibleSeedPath: paths.bibleSeedPath,
  uiDistDir: paths.uiDistDir,
  broadcastDistDir: paths.broadcastDistDir,
});

logger.info({ port: PORT }, 'Inicializando Daemon Cordis...');
const server = Bun.serve<WebSocketData>({
  hostname: '0.0.0.0',
  port: PORT,
  fetch: (request, serverInstance) => apiRouter.handle(request, serverInstance),
  websocket: wsHandler.websocket,
});
wsHandler.bindFsm(server);
bindFsmLifecycle({ fsm, songRepo, songHistoryRepo, dagRunner, logger });
bindRuntimeState(paths.dataDir, server.port ?? PORT);
logger.info({ port: server.port ?? PORT, url: `http://localhost:${server.port ?? PORT}` }, 'Daemon Cordis ativo');
triggerStartupPptxSync(pptxRepo, progress => wsHandler.publishPptxRenderProgress(progress));
