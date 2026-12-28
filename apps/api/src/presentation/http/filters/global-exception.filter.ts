import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { DomainError, type DomainErrorCategory } from '../../../domain/errors/domain.error';
import type { ApiErrorDetail, ApiErrorResponse } from '../contracts/api-error-response.contract';

const STATUS_CODE_MAP: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'BAD_REQUEST',
  [HttpStatus.UNAUTHORIZED]: 'UNAUTHORIZED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
  [HttpStatus.UNPROCESSABLE_ENTITY]: 'UNPROCESSABLE_ENTITY',
  [HttpStatus.TOO_MANY_REQUESTS]: 'TOO_MANY_REQUESTS',
  [HttpStatus.SERVICE_UNAVAILABLE]: 'SERVICE_UNAVAILABLE',
  [HttpStatus.INTERNAL_SERVER_ERROR]: 'INTERNAL_SERVER_ERROR',
};

const DOMAIN_CATEGORY_STATUS_MAP: Readonly<Record<DomainErrorCategory, number>> = {
  VALIDATION: HttpStatus.BAD_REQUEST,
  UNAUTHORIZED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
};

function defaultCodeForStatus(statusCode: number): string {
  return STATUS_CODE_MAP[statusCode] ?? 'HTTP_ERROR';
}

function parseHttpExceptionBody(exception: HttpException): {
  statusCode: number;
  code: string;
  message: string;
  details?: ApiErrorDetail[];
} {
  const statusCode = exception.getStatus();
  const raw = exception.getResponse();

  if (typeof raw === 'string') {
    return {
      statusCode,
      code: defaultCodeForStatus(statusCode),
      message: raw,
    };
  }

  if (raw && typeof raw === 'object') {
    const body = raw as Record<string, unknown>;
    const code = typeof body.code === 'string' && body.code.trim()
      ? body.code
      : defaultCodeForStatus(statusCode);
    if (Array.isArray(body.message)) {
      const messages = body.message.filter((item): item is string => typeof item === 'string');
      return {
        statusCode,
        code,
        message: messages[0] ?? exception.message,
        details: messages.map((msg) => ({ field: 'body', message: msg })),
      };
    }
    if (typeof body.message === 'string') {
      return { statusCode, code, message: body.message };
    }
  }

  return {
    statusCode,
    code: defaultCodeForStatus(statusCode),
    message: exception.message,
  };
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const path = request.url;
    const timestamp = new Date().toISOString();

    let payload: ApiErrorResponse;

    if (exception instanceof DomainError) {
      payload = {
        statusCode: DOMAIN_CATEGORY_STATUS_MAP[exception.category],
        code: exception.code,
        message: exception.message,
        path,
        timestamp,
      };
    } else if (exception instanceof HttpException) {
      const parsed = parseHttpExceptionBody(exception);
      payload = {
        statusCode: parsed.statusCode,
        code: parsed.code,
        message: parsed.message,
        ...(parsed.details ? { details: parsed.details } : {}),
        path,
        timestamp,
      };
    } else {
      payload = {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Error interno del servidor',
        path,
        timestamp,
      };
    }

    response.status(payload.statusCode).json(payload);
  }
}
