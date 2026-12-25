import { describe, it, expect } from 'bun:test';
import { httpClient, ApiError, resolveApiBaseUrl } from '../http-client';

describe('httpClient (Ky Service Wrapper)', () => {
  it('expõe os métodos HTTP suportados pelo wrapper', () => {
    expect(typeof httpClient.get).toBe('function');
    expect(typeof httpClient.post).toBe('function');
    expect(typeof httpClient.delete).toBe('function');
  });

  it('resolveApiBaseUrl retorna fallback localhost fora do navegador', () => {
    expect(resolveApiBaseUrl()).toBe('http://localhost:4040');
  });

  it('ApiError formata mensagem e status code', () => {
    const error = new ApiError('Not found', 404, { detail: 'missing' });
    expect(error.message).toBe('Not found');
    expect(error.statusCode).toBe(404);
    expect(error.name).toBe('ApiError');
    expect(error.originalData).toEqual({ detail: 'missing' });
  });
});
