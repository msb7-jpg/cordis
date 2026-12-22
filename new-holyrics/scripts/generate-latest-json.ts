/**
 * @module scripts/generate-latest-json
 * @description Gera o manifesto `latest.json` do Tauri Updater apontando para o instalador NSIS no GitHub Releases.
 */

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ROOT_DIR = resolve(import.meta.dir, '..');
const TAURI_DIR = join(ROOT_DIR, 'apps', 'ui', 'src-tauri');
const NSIS_DIR = join(TAURI_DIR, 'target', 'release', 'bundle', 'nsis');
const REPO_SLUG = 'msb7-jpg/holyrics-analysis';

const tauriConfig = JSON.parse(readFileSync(join(TAURI_DIR, 'tauri.conf.json'), 'utf8')) as {
  version: string;
};

const rawTag = process.env.GITHUB_REF_NAME?.trim();
const version = rawTag && rawTag.startsWith('v') ? rawTag.slice(1) : tauriConfig.version;

if (!existsSync(NSIS_DIR)) {
  throw new Error(`Diretório NSIS não encontrado em: ${NSIS_DIR}`);
}

const files = readdirSync(NSIS_DIR);
const installerFile = files.find(file => file.endsWith('-setup.exe'));
const sigFile = installerFile ? `${installerFile}.sig` : undefined;

if (!installerFile || !sigFile || !files.includes(sigFile)) {
  throw new Error(`Instalador ou assinatura .sig ausentes em ${NSIS_DIR}. Arquivos: ${files.join(', ')}`);
}

const signature = readFileSync(join(NSIS_DIR, sigFile), 'utf8').trim();
const releaseTag = rawTag && rawTag.startsWith('v') ? rawTag : `v${version}`;
const downloadUrl = `https://github.com/${REPO_SLUG}/releases/download/${releaseTag}/${encodeURIComponent(installerFile)}`;

const manifest = {
  version,
  notes: `Atualização do LumenLite v${version}`,
  pub_date: new Date().toISOString(),
  platforms: {
    'windows-x86_64': {
      signature,
      url: downloadUrl,
    },
  },
};

const outputPath = join(NSIS_DIR, 'latest.json');
writeFileSync(outputPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generated ${outputPath} -> ${downloadUrl}`);
