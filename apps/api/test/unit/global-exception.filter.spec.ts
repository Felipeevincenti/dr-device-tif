import {
  BadRequestException,
  ForbiddenException,
  UnauthorizedException,
  type ArgumentsHost,
} from '@nestjs/common';
import { CategoryError } from '../../src/domain/errors/category.error';
import { StorageError } from '../../src/domain/errors/storage.error';
import { UserError } from '../../src/domain/entities/user.entity';
import { GlobalExceptionFilter } from '../../src/presentation/http/filters/global-exception.filter';

function createHost(url = '/test-path') {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const response = { status };
  const request = { url };
  const host = {
    switchToHttp: () => ({
      getResponse: () => response,
      getRequest: () => request,
    }),
  } as unknown as ArgumentsHost;
  return { host, status, json };
}

describe('GlobalExceptionFilter', () => {
  const filter = new GlobalExceptionFilter();

  it('formats NestJS HttpException into ApiErrorResponse', () => {
    const { host, status, json } = createHost('/test-protected/me');
    filter.catch(new UnauthorizedException('Debes iniciar sesión para acceder a este recurso'), host);

    expect(status).toHaveBeenCalledWith(401);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 401,
        code: 'UNAUTHORIZED',
        message: 'Debes iniciar sesión para acceder a este recurso',
        path: '/test-protected/me',
        timestamp: expect.any(String),
      }),
    );
  });

  it('formats ForbiddenException with FORBIDDEN code', () => {
    const { host, status, json } = createHost('/test-protected/admin');
    filter.catch(new ForbiddenException('No tienes permisos suficientes para acceder a este recurso'), host);

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'No tienes permisos suficientes para acceder a este recurso',
        path: '/test-protected/admin',
      }),
    );
  });

  it('formats validation array messages into message + details', () => {
    const { host, status, json } = createHost('/orders');
    filter.catch(new BadRequestException(['title es obligatorio', 'price debe ser positivo']), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'BAD_REQUEST',
        message: 'title es obligatorio',
        details: [
          { field: 'body', message: 'title es obligatorio' },
          { field: 'body', message: 'price debe ser positivo' },
        ],
      }),
    );
  });

  it('maps UserError and StorageError to domain codes and HTTP statuses', () => {
    const userErr = createHost('/users');
    filter.catch(new UserError('INVALID_ROLE', 'Rol inválido'), userErr.host);
    expect(userErr.status).toHaveBeenCalledWith(400);
    expect(userErr.json).toHaveBeenCalledWith(
      expect.objectContaining({ statusCode: 400, code: 'INVALID_ROLE', message: 'Rol inválido' }),
    );

    const storageErr = createHost('/assets/1');
    filter.catch(new StorageError('ASSET_IN_USE'), storageErr.host);
    expect(storageErr.status).toHaveBeenCalledWith(409);
    expect(storageErr.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: 'ASSET_IN_USE',
        message: 'El archivo está en uso y no puede eliminarse',
      }),
    );
  });

  it('maps CategoryError categories to HTTP 400, 404, and 409', () => {
    const validationErr = createHost('/api/categories');
    filter.catch(new CategoryError('INVALID_CATEGORY_NAME'), validationErr.host);
    expect(validationErr.status).toHaveBeenCalledWith(400);
    expect(validationErr.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 400,
        code: 'INVALID_CATEGORY_NAME',
        message: 'El nombre de la categoría debe tener entre 1 y 100 caracteres',
      }),
    );

    const notFoundErr = createHost('/api/categories/550e8400-e29b-41d4-a716-446655440000');
    filter.catch(new CategoryError('CATEGORY_NOT_FOUND'), notFoundErr.host);
    expect(notFoundErr.status).toHaveBeenCalledWith(404);
    expect(notFoundErr.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 404,
        code: 'CATEGORY_NOT_FOUND',
        message: 'No se encontró la categoría solicitada',
      }),
    );

    const conflictErr = createHost('/api/categories');
    filter.catch(new CategoryError('CATEGORY_ALREADY_EXISTS'), conflictErr.host);
    expect(conflictErr.status).toHaveBeenCalledWith(409);
    expect(conflictErr.json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 409,
        code: 'CATEGORY_ALREADY_EXISTS',
        message: 'Ya existe una categoría activa con ese nombre',
      }),
    );
  });

  it('masks unexpected errors as 500 without leaking internal messages', () => {
    const { host, status, json } = createHost('/boom');
    filter.catch(new Error('postgres://secret-password@db'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({
        statusCode: 500,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Error interno del servidor',
        path: '/boom',
      }),
    );
    const payload = JSON.stringify(json.mock.calls[0]?.[0]);
    expect(payload).not.toContain('secret-password');
  });
});
