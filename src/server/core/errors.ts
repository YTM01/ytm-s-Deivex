import "server-only";

export type AppErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_ERROR"
  | "PERMISSION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "EXTERNAL_SERVICE_ERROR"
  | "DATABASE_ERROR"
  | "INTERNAL_ERROR";

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly status: number;
  readonly details?: Record<string, unknown>;
  readonly retryable: boolean;

  constructor({
    message,
    code = "INTERNAL_ERROR",
    status = 500,
    details,
    retryable = false,
  }: {
    message: string;
    code?: AppErrorCode;
    status?: number;
    details?: Record<string, unknown>;
    retryable?: boolean;
  }) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.retryable = retryable;
  }
}

export class ValidationAppError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({ message, code: "VALIDATION_ERROR", status: 400, details });
    this.name = "ValidationAppError";
  }
}

export class AuthAppError extends AppError {
  constructor(message = "Authentication required") {
    super({ message, code: "AUTH_ERROR", status: 401 });
    this.name = "AuthAppError";
  }
}

export class PermissionAppError extends AppError {
  constructor(message = "Permission denied") {
    super({ message, code: "PERMISSION_ERROR", status: 403 });
    this.name = "PermissionAppError";
  }
}

export class NotFoundAppError extends AppError {
  constructor(message = "Resource not found") {
    super({ message, code: "NOT_FOUND", status: 404 });
    this.name = "NotFoundAppError";
  }
}

export class ConflictAppError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({ message, code: "CONFLICT", status: 409, details });
    this.name = "ConflictAppError";
  }
}

export class RateLimitAppError extends AppError {
  constructor(message = "Rate limit exceeded", details?: Record<string, unknown>) {
    super({ message, code: "RATE_LIMITED", status: 429, details, retryable: true });
    this.name = "RateLimitAppError";
  }
}

export class ExternalServiceAppError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({
      message,
      code: "EXTERNAL_SERVICE_ERROR",
      status: 502,
      details,
      retryable: true,
    });
    this.name = "ExternalServiceAppError";
  }
}

export class DatabaseAppError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super({
      message,
      code: "DATABASE_ERROR",
      status: 500,
      details,
      retryable: true,
    });
    this.name = "DatabaseAppError";
  }
}

export function normalizeError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  const message = error instanceof Error ? error.message : String(error);
  return new AppError({ message });
}

