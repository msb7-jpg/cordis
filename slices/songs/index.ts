/**
 * @module slices/songs
 * @description Fatia de Gestão de Músicas, Letras, Acervo, Importador Legado (RF-11), Histórico (RF-12) e Busca FTS5.
 */

export type { Song } from './contracts/song-contracts';
export { SongRepository } from './daemon/song-repository';
export { SongHistoryRepository } from './daemon/song-history-repository';
export { VagalumeClient } from './daemon/vagalume-client';
