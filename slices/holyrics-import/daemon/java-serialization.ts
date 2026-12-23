/**
 * @module slices/holyrics-import/daemon/java-serialization
 * @description Leitor seguro e sem dependências externas para streams Java Object Serialization (0xAC 0xED 0x00 0x05) usados pelo Holyrics.
 */

const STREAM_MAGIC = 0xaced;
const STREAM_VERSION = 0x0005;
const BASE_WIRE_HANDLE = 0x7e0000;
const MAX_DEPTH = 32;
const MAX_ARRAY_LEN = 100_000;
const SC_WRITE_METHOD = 0x01;
const SC_BLOCK_DATA = 0x08;

const Tag = {
  TC_NULL: 0x70,
  TC_REFERENCE: 0x71,
  TC_CLASSDESC: 0x72,
  TC_OBJECT: 0x73,
  TC_STRING: 0x74,
  TC_ARRAY: 0x75,
  TC_CLASS: 0x76,
  TC_BLOCKDATA: 0x77,
  TC_ENDBLOCKDATA: 0x78,
  TC_RESET: 0x79,
  TC_BLOCKDATALONG: 0x7a,
  TC_LONGSTRING: 0x7c,
  TC_PROXYCLASSDESC: 0x7d,
  TC_ENUM: 0x7e,
} as const;

const OBJECT_TYPE_CODES = new Set(['L', '[']);
const PRIMITIVE_READERS: Record<string, (reader: JavaStreamReader) => unknown> = {
  B: reader => reader.readI8(),
  C: reader => String.fromCharCode(reader.readU16()),
  D: reader => reader.readF64(),
  F: reader => reader.readF32(),
  I: reader => reader.readI32(),
  J: reader => reader.readI64AsNumber(),
  S: reader => reader.readI16(),
  Z: reader => reader.readU8() !== 0,
};

interface JavaFieldDesc {
  typeCode: string;
  name: string;
  className: string | null;
}

interface JavaClassDesc {
  name: string;
  flags: number;
  fields: JavaFieldDesc[];
  superClass: JavaClassDesc | null;
}

/** Objeto Java desserializado em estrutura TypeScript simples. */
export interface JavaObject {
  $class: string;
  fields: Record<string, unknown>;
  annotations?: unknown[];
}

/** Valor de enum Java desserializado. */
interface JavaEnum {
  $enum: string;
  value: string;
}

/**
 * Verifica se um valor desconhecido é um `JavaObject`.
 *
 * @param candidate - Valor desserializado.
 * @returns Verdadeiro quando o valor possui `$class` e `fields`.
 */
export function isJavaObject(candidate: unknown): candidate is JavaObject {
  return typeof candidate === 'object' && candidate !== null && '$class' in candidate && 'fields' in candidate;
}

/**
 * Verifica se um valor desconhecido é um `JavaEnum`.
 *
 * @param candidate - Valor desserializado.
 * @returns Verdadeiro quando o valor possui `$enum` e `value`.
 */
function isJavaEnum(candidate: unknown): candidate is JavaEnum {
  return typeof candidate === 'object' && candidate !== null && '$enum' in candidate && 'value' in candidate;
}

class JavaStreamReader {
  private readonly view: DataView;
  private readonly bytes: Uint8Array;
  private readonly handles: unknown[] = [];
  private offset = 0;

  constructor(input: Uint8Array) {
    this.bytes = input;
    this.view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  }

  readHeader(): void {
    const magic = this.readU16();
    const version = this.readU16();
    if (magic !== STREAM_MAGIC || version !== STREAM_VERSION) {
      throw new Error(`Cabeçalho de stream Java inválido (0x${magic.toString(16)}, v${version}).`);
    }
  }

  readContent(depth: number): unknown {
    if (depth > MAX_DEPTH) throw new Error('Profundidade máxima excedida ao ler objeto Java serializado.');
    const tag = this.readU8();
    if (tag === Tag.TC_NULL) return null;
    if (tag === Tag.TC_REFERENCE) return this.readReference();
    if (tag === Tag.TC_STRING) return this.registerHandle(this.readUtf(this.readU16()));
    if (tag === Tag.TC_LONGSTRING) return this.registerHandle(this.readUtf(this.readU64AsNumber()));
    if (tag === Tag.TC_OBJECT) return this.readObject(depth + 1);
    if (tag === Tag.TC_ARRAY) return this.readArray(depth + 1);
    if (tag === Tag.TC_ENUM) return this.readEnum(depth + 1);
    if (tag === Tag.TC_CLASS) return this.registerHandle(this.readClassDesc(depth + 1));
    if (tag === Tag.TC_BLOCKDATA) return this.readBytes(this.readU8());
    if (tag === Tag.TC_BLOCKDATALONG) return this.readBytes(this.readU32());
    if (tag === Tag.TC_ENDBLOCKDATA) return undefined;
    if (tag === Tag.TC_RESET) {
      this.handles.length = 0;
      return undefined;
    }
    throw new Error(`Tag de serialização Java não suportada: 0x${tag.toString(16)}.`);
  }

  private readObject(depth: number): JavaObject | Record<string, unknown> | unknown[] {
    const classDesc = this.readClassDesc(depth);
    if (!classDesc) throw new Error('Descritor de classe nulo encontrado em TC_OBJECT.');
    const obj: JavaObject = { $class: classDesc.name, fields: {} };
    this.registerHandle(obj);

    const hierarchy: JavaClassDesc[] = [];
    for (let cursor: JavaClassDesc | null = classDesc; cursor; cursor = cursor.superClass) {
      hierarchy.unshift(cursor);
    }
    for (const desc of hierarchy) {
      for (const field of desc.fields) obj.fields[field.name] = this.readSingleValue(field.typeCode, depth);
      if ((desc.flags & SC_WRITE_METHOD) !== 0 || (desc.flags & SC_BLOCK_DATA) !== 0) {
        const annotations = this.readAnnotations(depth);
        if (annotations.length > 0) obj.annotations = [...(obj.annotations ?? []), ...annotations];
      }
    }

    return this.decodeCollectionObject(classDesc.name, obj);
  }

  private decodeCollectionObject(className: string, obj: JavaObject): JavaObject | Record<string, unknown> | unknown[] {
    if (!obj.annotations) return obj;
    const values = obj.annotations.filter(entry => !(entry instanceof Uint8Array));
    if (className.endsWith('java.util.ArrayList')) return values;
    if (!className.endsWith('java.util.HashMap')) return obj;
    const mapResult: Record<string, unknown> = {};
    for (let index = 0; index + 1 < values.length; index += 2) {
      const rawKey = values[index];
      mapResult[isJavaEnum(rawKey) ? rawKey.value : String(rawKey)] = values[index + 1];
    }
    return mapResult;
  }

  private readSingleValue(typeCode: string, depth: number): unknown {
    if (OBJECT_TYPE_CODES.has(typeCode)) return this.readContent(depth + 1);
    const primitiveReader = PRIMITIVE_READERS[typeCode];
    if (primitiveReader) return primitiveReader(this);
    throw new Error(`Tipo de campo Java inválido: ${typeCode}`);
  }

  private readArray(depth: number): unknown[] {
    const classDesc = this.readClassDesc(depth);
    const length = this.readI32();
    if (length < 0 || length > MAX_ARRAY_LEN) throw new Error(`Tamanho de array Java inválido: ${length}.`);
    const items: unknown[] = [];
    this.registerHandle(items);
    const componentCode = classDesc?.name.charAt(1) ?? 'L';
    for (let index = 0; index < length; index += 1) items.push(this.readSingleValue(componentCode, depth));
    return items;
  }

  private readEnum(depth: number): JavaEnum {
    const classDesc = this.readClassDesc(depth);
    const enumObj: JavaEnum = { $enum: classDesc?.name ?? 'Enum', value: '' };
    this.registerHandle(enumObj);
    const rawName = this.readContent(depth + 1);
    enumObj.value = typeof rawName === 'string' ? rawName : String(rawName ?? '');
    return enumObj;
  }

  private readClassDesc(depth: number): JavaClassDesc | null {
    const tag = this.readU8();
    if (tag === Tag.TC_NULL) return null;
    if (tag === Tag.TC_REFERENCE) return this.readReference() as JavaClassDesc;
    if (tag === Tag.TC_PROXYCLASSDESC) {
      const ifaceCount = this.readI32();
      for (let index = 0; index < ifaceCount; index += 1) this.readUtf(this.readU16());
      this.readAnnotations(depth);
      return this.readClassDesc(depth);
    }
    if (tag !== Tag.TC_CLASSDESC) throw new Error(`Descritor de classe esperado, recebido 0x${tag.toString(16)}.`);

    const name = this.readUtf(this.readU16());
    this.ensureBytes(8);
    this.offset += 8;
    const flags = this.readU8();
    const fieldCount = this.readU16();
    const desc: JavaClassDesc = { name, flags, fields: [], superClass: null };
    this.registerHandle(desc);

    for (let index = 0; index < fieldCount; index += 1) {
      const typeCode = String.fromCharCode(this.readU8());
      const fieldName = this.readUtf(this.readU16());
      const className = OBJECT_TYPE_CODES.has(typeCode) ? String(this.readContent(depth + 1) ?? '') : null;
      desc.fields.push({ typeCode, name: fieldName, className });
    }
    this.readAnnotations(depth);
    desc.superClass = this.readClassDesc(depth);
    return desc;
  }

  private readAnnotations(depth: number): unknown[] {
    const items: unknown[] = [];
    while (this.offset < this.bytes.length) {
      if (this.bytes[this.offset] === Tag.TC_ENDBLOCKDATA) {
        this.offset += 1;
        break;
      }
      const value = this.readContent(depth + 1);
      if (value !== undefined) items.push(value);
    }
    return items;
  }

  private readReference(): unknown {
    const handle = this.readI32();
    const index = handle - BASE_WIRE_HANDLE;
    if (index < 0 || index >= this.handles.length) {
      throw new Error(`Referência Java fora do intervalo: 0x${handle.toString(16)}.`);
    }
    return this.handles[index];
  }

  private registerHandle<T>(value: T): T {
    this.handles.push(value);
    return value;
  }

  private ensureBytes(count: number): void {
    if (this.offset + count > this.bytes.length) throw new Error('Fim inesperado do stream Java serializado.');
  }

  private readBytes(count: number): Uint8Array {
    this.ensureBytes(count);
    const slice = this.bytes.subarray(this.offset, this.offset + count);
    this.offset += count;
    return slice;
  }

  readU8(): number {
    this.ensureBytes(1);
    return this.view.getUint8(this.offset++);
  }

  readI8(): number {
    this.ensureBytes(1);
    return this.view.getInt8(this.offset++);
  }

  readU16(): number {
    this.ensureBytes(2);
    const val = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return val;
  }

  readI16(): number {
    this.ensureBytes(2);
    const val = this.view.getInt16(this.offset, false);
    this.offset += 2;
    return val;
  }

  readU32(): number {
    this.ensureBytes(4);
    const val = this.view.getUint32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readI32(): number {
    this.ensureBytes(4);
    const val = this.view.getInt32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readF32(): number {
    this.ensureBytes(4);
    const val = this.view.getFloat32(this.offset, false);
    this.offset += 4;
    return val;
  }

  readF64(): number {
    this.ensureBytes(8);
    const val = this.view.getFloat64(this.offset, false);
    this.offset += 8;
    return val;
  }

  private readU64AsNumber(): number {
    return this.readU32() * 0x100000000 + this.readU32();
  }

  readI64AsNumber(): number {
    this.ensureBytes(8);
    const val = this.view.getBigInt64(this.offset, false);
    this.offset += 8;
    return Number(val);
  }

  private readUtf(byteLength: number): string {
    return new TextDecoder('utf-8', { fatal: false }).decode(this.readBytes(byteLength));
  }
}

/**
 * Desserializa o primeiro objeto raiz de um stream binário Java (`ObjectOutputStream`).
 *
 * @param inputBytes - Bytes descriptografados iniciando em `0xAC 0xED 0x00 0x05`.
 * @returns Objeto/array/mapa Java convertido para estrutura TypeScript.
 */
export function parseJavaSerializedStream(inputBytes: Uint8Array): unknown {
  const reader = new JavaStreamReader(inputBytes);
  reader.readHeader();
  return reader.readContent(0);
}
