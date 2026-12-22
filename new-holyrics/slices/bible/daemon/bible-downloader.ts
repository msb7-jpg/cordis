/**
 * @module slices/bible/daemon/bible-downloader
 * @description Gerenciador de Catálogo, Download e Instalação Dinâmica de Traduções Bíblicas (RF-17).
 *
 * ## Referência no Código Original:
 * - `src/com/limagiran/bible/download/AvailableDownloads.java`
 * - `src/com/limagiran/bible/download/DownloadView.java`
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { BibleRepository } from './bible-repository';
import { extractHolyricsBibBuffer, extractHolyricsBibFile } from './bib-extractor';
import { fetchOnlineBibleData, ONLINE_BIBLE_SOURCES } from './bible-online-sources';
import type { AvailableBibleDownloadItem, ExtractedBibleData } from '../contracts/bible-contracts';

type CanonicalBibleId = 'ACF' | 'NVI' | 'ARA' | 'NAA' | 'NVT' | 'ARC' | 'KJV';

interface InstallVersionOptions {
  versionId: string;
  versionName?: string;
  bibBuffer?: Buffer;
  extractedData?: ExtractedBibleData;
  fetcher?: typeof fetch;
}

interface CatalogBibleEntry {
  id: CanonicalBibleId;
  name: string;
  abbrev: string;
  language: string;
}

const CANONICAL_BIBLE_CATALOG: readonly CatalogBibleEntry[] = [
  { id: 'ACF', name: 'Almeida Corrigida e Fiel', abbrev: 'pt_acrf', language: 'pt-BR' },
  { id: 'NVI', name: 'Nova Versão Internacional', abbrev: 'pt_nvi', language: 'pt-BR' },
  { id: 'ARA', name: 'Almeida Revista e Atualizada', abbrev: 'pt_ara', language: 'pt-BR' },
  { id: 'NAA', name: 'Nova Almeida Atualizada', abbrev: 'pt_naa', language: 'pt-BR' },
  { id: 'NVT', name: 'Nova Versão Transformadora', abbrev: 'pt_nvt', language: 'pt-BR' },
  { id: 'ARC', name: 'Almeida Revista e Corrigida', abbrev: 'pt_arc', language: 'pt-BR' },
  { id: 'KJV', name: 'King James Version', abbrev: 'en_kjv', language: 'en-US' },
];

/**
 * Gerenciador de traduções bíblicas para consulta de catálogo, instalação em tempo de execução e remoção.
 */
export class BibleDownloader {
  private readonly bibleRepo: BibleRepository;
  private readonly seedBibPath?: string;

  /**
   * Inicializa o gerenciador acoplado ao `BibleRepository`.
   *
   * @param bibleRepo - Instância do repositório SQLite bíblico.
   * @param seedBibPath - Caminho opcional para o arquivo `pt_acrf.bib` empacotado.
   */
  constructor(bibleRepo: BibleRepository, seedBibPath?: string) {
    this.bibleRepo = bibleRepo;
    this.seedBibPath = seedBibPath;
  }

  /**
   * Lista todas as traduções disponíveis no catálogo oficial combinadas com as versões já instaladas no banco.
   *
   * @returns Lista de `AvailableBibleDownloadItem` indicando quais já estão instaladas.
   */
  listAvailableDownloads(): AvailableBibleDownloadItem[] {
    const installedList = this.bibleRepo.listVersions();
    const installedMap = new Map(installedList.map(ver => [ver.id.toUpperCase(), ver]));

    const catalogItems: AvailableBibleDownloadItem[] = CANONICAL_BIBLE_CATALOG.map(entry => {
      const installed = installedMap.get(entry.id);
      const source = entry.id === 'ACF' ? 'BUNDLED' : ONLINE_BIBLE_SOURCES[entry.id] ? 'ONLINE' : 'CUSTOM';
      return {
        id: entry.id,
        name: entry.name,
        abbrev: entry.abbrev,
        language: entry.language,
        installed: Boolean(installed),
        verseCount: installed ? installed.verseCount : 0,
        source,
      };
    });

    // Adiciona eventuais versões customizadas instaladas fora do catálogo fixo
    for (const installed of installedList) {
      if (!CANONICAL_BIBLE_CATALOG.some(item => item.id === installed.id.toUpperCase())) {
        catalogItems.push({
          id: installed.id,
          name: installed.name,
          abbrev: installed.abbrev,
          language: installed.language,
          installed: true,
          verseCount: installed.verseCount,
          source: 'CUSTOM',
        });
      }
    }

    return catalogItems;
  }

  /**
   * Instala uma nova versão bíblica em tempo de execução a partir do catálogo, de um buffer `.bib` criptografado ou de dados extraídos.
   *
   * @param options - Opções de instalação contendo `versionId`, `versionName` opcional, `bibBuffer` opcional ou `extractedData` já extraído.
   * @returns Resumo da versão recém-instalada.
   */
  installVersion(options: InstallVersionOptions): AvailableBibleDownloadItem {
    const targetId = options.versionId.trim().toUpperCase();
    const catalogMatch = CANONICAL_BIBLE_CATALOG.find(item => item.id === targetId);
    const displayName = options.versionName || catalogMatch?.name || `Bíblia ${targetId}`;

    if (options.extractedData) {
      this.bibleRepo.seedFromExtractedData(options.extractedData, targetId, displayName);
    } else if (options.bibBuffer) {
      const extracted = extractHolyricsBibBuffer(options.bibBuffer);
      this.bibleRepo.seedFromExtractedData(extracted, targetId, displayName);
    } else if (catalogMatch?.id === 'ACF') {
      const localBibPath = this.seedBibPath ?? resolve(import.meta.dir, '../pt_acrf.bib');
      if (existsSync(localBibPath)) {
        const extracted = extractHolyricsBibFile(localBibPath);
        this.bibleRepo.seedFromExtractedData(extracted, targetId, displayName);
      } else {
        throw new Error(`Arquivo base para instalação da versão ${targetId} não encontrado`);
      }
    } else {
      throw new Error(
        `Pacote offline para a tradução ${targetId} não está disponível. Forneça um arquivo .bib válido.`,
      );
    }

    const totalVerses = this.bibleRepo.count(targetId);
    return {
      id: targetId,
      name: displayName,
      abbrev: catalogMatch?.abbrev || targetId.toLowerCase(),
      language: catalogMatch?.language || 'pt-BR',
      installed: true,
      verseCount: totalVerses,
      source: catalogMatch?.id === 'ACF' ? 'BUNDLED' : options.bibBuffer ? 'CUSTOM' : 'ONLINE',
    };
  }

  /**
   * Instala uma tradução bíblica tentando dados locais/buffer primeiro e, quando ausentes,
   * realizando o download automático da fonte online configurada.
   *
   * @param options - Opções de instalação com `fetcher` opcional para testes.
   * @returns Resumo da versão recém-instalada.
   */
  async installVersionAsync(options: InstallVersionOptions): Promise<AvailableBibleDownloadItem> {
    const targetId = options.versionId.trim().toUpperCase();
    const catalogMatch = CANONICAL_BIBLE_CATALOG.find(item => item.id === targetId);

    if (options.extractedData || options.bibBuffer || catalogMatch?.id === 'ACF') {
      return this.installVersion(options);
    }

    if (ONLINE_BIBLE_SOURCES[targetId]) {
      const extractedData = await fetchOnlineBibleData(targetId, options.fetcher);
      return this.installVersion({ ...options, extractedData });
    }

    throw new Error(`Pacote offline para a tradução ${targetId} não está disponível. Forneça um arquivo .bib válido.`);
  }
}
