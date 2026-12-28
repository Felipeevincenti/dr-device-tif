import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError } from '@/services/api-error';
import { createHttpClient } from '@/services/http-client';
import {
  clearMockHandlers,
  registerMockHandler,
} from '@/services/mocks/mock-registry';
import type { PaginatedResponse } from '@/types/paginated-response.type';

interface SampleItem {
  id: string;
  name: string;
}

describe('HttpClient', () => {
  afterEach(() => {
    clearMockHandlers();
  });

  it('returns direct resource payloads and sends credentials include', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 'cat-1', name: 'Notebooks' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock,
    });

    const result = await client.get<SampleItem>('/categories/cat-1');

    expect(result).toEqual({ id: 'cat-1', name: 'Notebooks' });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/categories/cat-1',
      expect.objectContaining({
        method: 'GET',
        credentials: 'include',
      }),
    );
  });

  it('supports PaginatedResponse<T> payloads', async () => {
    const payload: PaginatedResponse<SampleItem> = {
      data: [{ id: 'cat-1', name: 'Celulares' }],
      meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
    };

    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const client = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock,
    });

    const result = await client.get<PaginatedResponse<SampleItem>>('/categories?page=1');

    expect(result.data).toHaveLength(1);
    expect(result.meta.totalPages).toBe(1);
  });

  it('throws normalized ApiClientError when backend returns ApiErrorResponse', async () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(async () =>
      new Response(
        JSON.stringify({
          statusCode: 400,
          code: 'VALIDATION_ERROR',
          message: 'Los datos ingresados son inválidos.',
          details: [{ field: 'email', message: 'Formato de correo inválido.' }],
          path: '/api/auth/sign-up/email',
          timestamp: '2026-12-28T18:00:00.000Z',
        }),
        {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        },
      ),
    );

    const client = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock,
    });

    await expect(
      client.post('/api/auth/sign-up/email', { email: 'invalid' }),
    ).rejects.toMatchObject({
      name: 'ApiClientError',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      message: 'Los datos ingresados son inválidos.',
      details: [{ field: 'email', message: 'Formato de correo inválido.' }],
    });

    try {
      await client.post('/api/auth/sign-up/email', { email: 'invalid' });
    } catch (error: unknown) {
      expect(error).toBeInstanceOf(ApiClientError);
    }
  });

  it('resolves registered mock handlers without calling fetch when useMocks is enabled', async () => {
    const fetchMock = vi.fn<typeof fetch>();
    registerMockHandler<SampleItem>('GET', '/categories/mock-1', () => ({
      status: 200,
      body: { id: 'mock-1', name: 'Consolas' },
    }));

    const client = createHttpClient({
      baseUrl: 'http://localhost:3000',
      fetchImpl: fetchMock,
      useMocks: true,
    });

    const result = await client.get<SampleItem>('/categories/mock-1');

    expect(result).toEqual({ id: 'mock-1', name: 'Consolas' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
