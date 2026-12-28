export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface MockRequestContext {
  method: HttpMethod;
  path: string;
  body?: unknown;
}

export interface MockResponse<TBody = unknown> {
  status: number;
  body: TBody;
}

export type MockHandler<TBody = unknown> = (
  context: MockRequestContext,
) => MockResponse<TBody> | Promise<MockResponse<TBody>>;

const handlers = new Map<string, MockHandler>();

function buildKey(method: HttpMethod, path: string): string {
  return `${method.toUpperCase()} ${path}`;
}

export function registerMockHandler<TBody = unknown>(
  method: HttpMethod,
  path: string,
  handler: MockHandler<TBody>,
): void {
  handlers.set(buildKey(method, path), handler as MockHandler);
}

export function resolveMockResponse(
  context: MockRequestContext,
): Promise<MockResponse> | MockResponse | null {
  const handler = handlers.get(buildKey(context.method, context.path));
  if (!handler) {
    return null;
  }
  return handler(context);
}

export function clearMockHandlers(): void {
  handlers.clear();
}
