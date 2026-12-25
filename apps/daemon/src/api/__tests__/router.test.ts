import { describe, expect, it, beforeAll, beforeEach, afterAll } from 'bun:test';
import type { Server } from 'bun';
import { Database } from 'bun:sqlite';
import { resolve, join } from 'node:path';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { FsmEngine } from '@cordis/core';
import { SongRepository, VagalumeClient } from '@slices/songs';
import type { Song } from '@slices/songs';
import { BibleRepository } from '@slices/bible';
import { LiturgyRepository } from '@slices/liturgy/daemon/liturgy-repository';
import { AutomationRepository, DagRunner } from '@slices/automation';
import { KeymapRepository } from '@slices/keymap';
import { MediaRepository } from '@slices/media';
import { CliConfigRepository, DisplayRepository } from '@slices/navigation';
import type { WebSocketData } from '../../ws/ws-handler';
import { createApiRouter } from '../router';

describe('Daemon API Router', () => {
  let router: ReturnType<typeof createApiRouter>;
  let songRepo: SongRepository;
  let mockServer: Server<WebSocketData>;
  let automationRepo: AutomationRepository;
  let cliConfigRepo: CliConfigRepository;
  let operatorCount = 0;
  let tempDir = '';

  beforeAll(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'cordis-router-'));
    const database = new Database(':memory:');
    songRepo = new SongRepository(database);
    const bibleRepo = new BibleRepository(database);
    const defaultBibPath = resolve(import.meta.dir, '../../../../../slices/bible/pt_acrf.bib');
    const bibCandidates = [defaultBibPath];
    const bibFilePath = bibCandidates.find(candidate => existsSync(candidate)) ?? defaultBibPath;
    bibleRepo.seedFromBibFile(bibFilePath, 'ACF', 'Almeida Corrigida e Fiel');

    const fsm = new FsmEngine();
    const vagalumeClient = new VagalumeClient();
    const liturgyRepo = new LiturgyRepository(join(tempDir, 'culto.json'));
    automationRepo = new AutomationRepository(join(tempDir, 'automation.json'));
    const keymapRepo = new KeymapRepository(join(tempDir, 'keymap.json'));
    const mediaRepo = new MediaRepository(join(tempDir, 'media.json'));
    const displayRepo = new DisplayRepository(join(tempDir, 'display.json'));
    cliConfigRepo = new CliConfigRepository(join(tempDir, 'cli-config.json'));
    const dagRunner = new DagRunner(automationRepo, null, cmd => fsm.dispatch(cmd));

    router = createApiRouter({
      fsm,
      songRepo,
      vagalumeClient,
      bibleRepo,
      liturgyRepo,
      automationRepo,
      dagRunner,
      keymapRepo,
      mediaRepo,
      displayRepo,
      cliConfigRepo,
      getClientCounts: () => ({
        total: operatorCount,
        operator: operatorCount,
        projector: 0,
        stage: 0,
        broadcast: 0,
      }),
    });

    const sampleSong: Song = {
      id: 'test-song-1',
      title: 'Quão Grande És Tu',
      artist: 'Tradicional',
      sections: [
        {
          id: 'sec-1',
          index: 1,
          lines: ['Senhor meu Deus, quando eu maravilhado'],
        },
      ],
    };
    songRepo.upsertSong(sampleSong);

    mockServer = {
      subscriberCount: (_channel: string) => 2,
      upgrade: () => false,
    } as unknown as Server<WebSocketData>;
  });

  beforeEach(() => {
    operatorCount = 0;
    cliConfigRepo.saveConfig({ enabled: false, autoStart: false });
  });

  afterAll(() => {
    if (tempDir && existsSync(tempDir)) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('deve responder requisições OPTIONS com cabeçalhos CORS completos', async () => {
    const request = new Request('http://localhost:4040/api/songs', { method: 'OPTIONS' });
    const response = await router.handle(request, mockServer);

    expect(response).toBeDefined();
    expect(response?.status).toBe(200);
    expect(response?.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(response?.headers.get('Access-Control-Allow-Methods')).toContain('GET, POST, PUT, DELETE, OPTIONS');
  });

  it('deve retornar métricas e integridade no endpoint /api/status', async () => {
    const request = new Request('http://localhost:4040/api/status', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.clients).toBe(2);
    expect(json.songsCount).toBe(1);
    expect(json.state.mode).toBe('EMPTY');
    expect(json.cli.enabled).toBe(false);
  });

  it('deve buscar músicas no banco FTS5 via GET /api/songs', async () => {
    const request = new Request('http://localhost:4040/api/songs?q=grande', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].title).toBe('Quão Grande És Tu');
  });

  it('deve retornar música por ID via GET /api/songs/:id', async () => {
    // Encontrada
    const requestOk = new Request('http://localhost:4040/api/songs/test-song-1', { method: 'GET' });
    const responseOk = await router.handle(requestOk, mockServer);
    expect(responseOk?.status).toBe(200);
    const jsonOk = await responseOk?.json();
    expect(jsonOk.data.id).toBe('test-song-1');

    // 404 Not Found
    const requestNotFound = new Request('http://localhost:4040/api/songs/inexistente', { method: 'GET' });
    const responseNotFound = await router.handle(requestNotFound, mockServer);
    expect(responseNotFound?.status).toBe(404);
    const jsonNotFound = await responseNotFound?.json();
    expect(jsonNotFound.ok).toBe(false);
  });

  it('deve inserir nova música via POST /api/songs', async () => {
    const newSong: Song = {
      id: 'test-song-2',
      title: 'Em Espírito, Em Verdade',
      artist: 'Ministério',
      sections: [{ id: 'sec-2-1', index: 1, lines: ['Te adoramos'] }],
    };

    const request = new Request('http://localhost:4040/api/songs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newSong),
    });

    const response = await router.handle(request, mockServer);
    expect(response?.status).toBe(201);
    expect(songRepo.count()).toBe(2);
  });

  it('deve retornar rota de fallback amigável para / e 404 JSON para /api/* desconhecida', async () => {
    const request = new Request('http://localhost:4040/', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const text = await response?.text();
    expect(text).toBe('Cordis Daemon Active');

    const missingApi = new Request('http://localhost:4040/api/inexistente', { method: 'GET' });
    const missingRes = await router.handle(missingApi, mockServer);
    expect(missingRes?.status).toBe(404);
    const missingJson = await missingRes?.json();
    expect(missingJson.ok).toBe(false);
  });

  it('deve realizar lookup bíblico via GET /api/bible/lookup', async () => {
    const request = new Request('http://localhost:4040/api/bible/lookup?ref=jo+3+16', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.data.reference).toBe('João 3:16');
    expect(json.data.verses.length).toBe(1);
    expect(json.data.verses[0].text).toContain('Porque Deus amou o mundo');
  });

  it('deve realizar busca textual por palavra-chave via GET /api/bible/search', async () => {
    const request = new Request('http://localhost:4040/api/bible/search?q=luz+do+mundo', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.data.length).toBeGreaterThan(0);
    expect(json.data[0].snippet).toContain('<mark');
  });

  it('deve listar versões bíblicas cadastradas via GET /api/bible/versions', async () => {
    const request = new Request('http://localhost:4040/api/bible/versions', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.data.length).toBe(1);
    expect(json.data[0].id).toBe('ACF');
    expect(json.data[0].verseCount).toBe(31106);
  });

  it('deve retornar o grafo ativo e status do OBS via GET /api/automation', async () => {
    const request = new Request('http://localhost:4040/api/automation', { method: 'GET' });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
    expect(json.data.graph).toBeDefined();
    expect(json.data.graph.nodes.length).toBeGreaterThan(0);
    expect(json.data.obsStatus).toBeDefined();
  });

  it('deve salvar e validar novo grafo DAG via PUT /api/automation', async () => {
    const current = automationRepo.load();
    const request = new Request('http://localhost:4040/api/automation', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(current),
    });
    const response = await router.handle(request, mockServer);

    expect(response?.status).toBe(200);
    const json = await response?.json();
    expect(json.ok).toBe(true);
  });

  it('bloqueia POST /api/fsm/dispatch por padrão e libera após ativar CLI com operador conectado', async () => {
    const blockedReq = new Request('http://localhost:4040/api/fsm/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' },
      }),
    });
    const blockedRes = await router.handle(blockedReq, mockServer);
    expect(blockedRes?.status).toBe(403);
    const blockedJson = await blockedRes?.json();
    expect(blockedJson.code).toBe('CLI_DISABLED');

    cliConfigRepo.saveConfig({ enabled: true, autoStart: true });
    const noUiReq = new Request('http://localhost:4040/api/fsm/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' },
      }),
    });
    const noUiRes = await router.handle(noUiReq, mockServer);
    expect(noUiRes?.status).toBe(403);
    const noUiJson = await noUiRes?.json();
    expect(noUiJson.code).toBe('OPERATOR_UI_CLOSED');

    operatorCount = 1;
    const postReq = new Request('http://localhost:4040/api/fsm/dispatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        command: { type: 'TOGGLE_OUTPUT_CONTROL', target: 'blackout' },
      }),
    });
    const postRes = await router.handle(postReq, mockServer);
    expect(postRes?.status).toBe(200);
    const postJson = await postRes?.json();
    expect(postJson.ok).toBe(true);
    expect(postJson.data.outputControl.blackout).toBe(true);

    // Consulta estado
    const getReq = new Request('http://localhost:4040/api/fsm/state', { method: 'GET' });
    const getRes = await router.handle(getReq, mockServer);
    expect(getRes?.status).toBe(200);
    const getJson = await getRes?.json();
    expect(getJson.ok).toBe(true);
    expect(getJson.data.outputControl.blackout).toBe(true);
  });

  it('deve consultar e restaurar atalhos via GET e POST /api/keymap', async () => {
    // GET /api/keymap
    const getReq = new Request('http://localhost:4040/api/keymap', { method: 'GET' });
    const getRes = await router.handle(getReq, mockServer);
    expect(getRes?.status).toBe(200);
    const getJson = await getRes?.json();
    expect(getJson.ok).toBe(true);
    expect(getJson.data.bindings.length).toBeGreaterThan(0);

    // POST /api/keymap/reset
    const resetReq = new Request('http://localhost:4040/api/keymap/reset', { method: 'POST' });
    const resetRes = await router.handle(resetReq, mockServer);
    expect(resetRes?.status).toBe(200);
    const resetJson = await resetRes?.json();
    expect(resetJson.ok).toBe(true);
    expect(resetJson.data.bindings.length).toBeGreaterThan(0);
  });

  it('deve listar mídias e playlists de áudio via GET /api/media e /api/media/audio/playlists', async () => {
    // GET /api/media
    const mediaReq = new Request('http://localhost:4040/api/media', { method: 'GET' });
    const mediaRes = await router.handle(mediaReq, mockServer);
    expect(mediaRes?.status).toBe(200);
    const mediaJson = await mediaRes?.json();
    expect(mediaJson.ok).toBe(true);
    expect(Array.isArray(mediaJson.data)).toBe(true);

    // GET /api/media/audio/playlists
    const playlistReq = new Request('http://localhost:4040/api/media/audio/playlists', { method: 'GET' });
    const playlistRes = await router.handle(playlistReq, mockServer);
    expect(playlistRes?.status).toBe(200);
    const playlistJson = await playlistRes?.json();
    expect(playlistJson.ok).toBe(true);
    expect(Array.isArray(playlistJson.data)).toBe(true);
  });
});
