/**
 * @module slices/holyrics-import/daemon/holyrics-crypto
 * @description Descriptografia AES-128-CBC compatível com `RWObj.java` e `Security.java` do Holyrics legado.
 */

import { createDecipheriv, createHash } from 'node:crypto';

/**
 * Chave utilizada pelo Holyrics em `ControllerFactory` e `SettingsFactory` para arquivos `*.hly`.
 */
export const HOLYRICS_HLY_PASSPHRASE = '&p4ssS3sp';

/**
 * Chave utilizada pelo Holyrics em `Music.java` para registros da tabela `music` em `database.db`.
 */
const HOLYRICS_MUSIC_PASSPHRASE = '$%#@keyOBJ*&¨123';

const HOLYRICS_FIXED_IV = Buffer.from('AAAAAAAAAAAAAAAA', 'utf8');

/**
 * Deriva a chave AES-128 usada por `Security.getPass16(key)` no Holyrics:
 * primeiros 16 caracteres hexadecimais em maiúsculo do SHA-256 em UTF-8.
 *
 * @param passphrase - Frase-chave original do Holyrics.
 * @returns Buffer de 16 bytes para AES-128-CBC.
 */
export function deriveHolyricsKey16(passphrase: string): Buffer {
  const normalized = passphrase.length > 0 ? passphrase : 'A';
  const digestHex = createHash('sha256').update(normalized, 'utf8').digest('hex').toUpperCase();
  return Buffer.from(digestHex.slice(0, 16), 'utf8');
}

/**
 * Descriptografa um payload binário AES-128-CBC com PKCS5/PKCS7 padding e IV fixo do Holyrics.
 *
 * @param cipherBytes - Bytes criptografados do arquivo ou registro.
 * @param passphrase - Chave do contexto (`HOLYRICS_HLY_PASSPHRASE` ou `HOLYRICS_MUSIC_PASSPHRASE`).
 * @returns Buffer descriptografado.
 */
export function decryptHolyricsBytes(cipherBytes: Uint8Array, passphrase: string): Buffer {
  const key = deriveHolyricsKey16(passphrase);
  const decipher = createDecipheriv('aes-128-cbc', key, HOLYRICS_FIXED_IV);
  const firstChunk = decipher.update(cipherBytes);
  const finalChunk = decipher.final();
  return Buffer.concat([firstChunk, finalChunk]);
}

/**
 * Descriptografa um registro Base64 da tabela `music` de `database.db`.
 *
 * @param base64Payload - Conteúdo textual da coluna `music`.
 * @returns Bytes do objeto Java serializado `com.limagiran.holyrics.model.Music`.
 */
export function decryptHolyricsMusicBase64(base64Payload: string): Buffer {
  const cipherBytes = Buffer.from(base64Payload.trim(), 'base64');
  return decryptHolyricsBytes(cipherBytes, HOLYRICS_MUSIC_PASSPHRASE);
}
