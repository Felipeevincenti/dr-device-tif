import { ApiClientError, isApiErrorResponse } from '@/services/api-error';
import {
  resolveMockResponse,
  type HttpMethod,
} from '@/services/mocks/mock-registry';

export interface HttpClientConfig {
  baseUrl: string;
  fetchImpl?: typeof fetch;
  useMocks?: boolean;
}

export interface RequestOptions {
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

export interface HttpClient {
  get<TResponse>(path: string, options?: RequestOptions): Promise<TResponse>;
  post<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<TResponse>;
  put<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<TResponse>;
  patch<TResponse, TBody = unknown>(
    path: string,
    body?: TBody,
    options?: RequestOptions,
  ): Promise<TResponse>;
  delete<TResponse>(path: string, options?: RequestOptions): Promise<TResponse>;
}

function normalizeUrl(baseUrl: string, path: string): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

async function parseResponseBody(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return undefined;
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    return response.json();
  }

  const text = await response.text();
  return text.length > 0 ? text : undefined;
}

function toApiClientError(
  statusCode: number,
  path: string,
  payload: unknown,
): ApiClientError {
  if (isApiErrorResponse(payload)) {
    return new ApiClientError(payload);
  }

  return new ApiClientError({
    statusCode,
    code: statusCode >= 500 ? 'INTERNAL_SERVER_ERROR' : 'HTTP_ERROR',
    message:
      statusCode >= 500
        ? 'Ocurrió un error inesperado en el servidor.'
        : 'No se pudo completar la solicitud.',
    path,
    timestamp: new Date().toISOString(),
  });
}

export function createHttpClient(config: HttpClientConfig): HttpClient {
  const fetchFn = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
  const useMocks = config.useMocks ?? false;

  async function request<TResponse>(
    method: HttpMethod,
    path: string,
    body?: unknown,
    options?: RequestOptions,
  ): Promise<TResponse> {
    if (useMocks) {
      const mockResult = await resolveMockResponse({ method, path, body });
      if (mockResult !== null) {
        if (mockResult.status >= 400) {
          throw toApiClientError(mockResult.status, path, mockResult.body);
        }
        return mockResult.body as TResponse;
      }
    }

    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options?.headers,
    };

    const init: RequestInit = {
      method,
      credentials: 'include',
      headers,
      signal: options?.signal,
    };

    if (body !== undefined) {
      headers['Content-Type'] = headers['Content-Type'] ?? 'application/json';
      init.body = JSON.stringify(body);
    }

    const response = await fetchFn(normalizeUrl(config.baseUrl, path), init);
    const payload = await parseResponseBody(response);

    if (!response.ok) {
      throw toApiClientError(response.status, path, payload);
    }

    return payload as TResponse;
  }

  return {
    get: <TResponse>(path: string, options?: RequestOptions) =>
      request<TResponse>('GET', path, undefined, options),
    post: <TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: RequestOptions,
    ) => request<TResponse>('POST', path, body, options),
    put: <TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: RequestOptions,
    ) => request<TResponse>('PUT', path, body, options),
    patch: <TResponse, TBody = unknown>(
      path: string,
      body?: TBody,
      options?: RequestOptions,
    ) => request<TResponse>('PATCH', path, body, options),
    delete: <TResponse>(path: string, options?: RequestOptions) =>
      request<TResponse>('DELETE', path, undefined, options),
  };
}

export const httpClient = createHttpClient({
  baseUrl: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000',
  useMocks: process.env.NEXT_PUBLIC_USE_MOCKS === 'true',
});
