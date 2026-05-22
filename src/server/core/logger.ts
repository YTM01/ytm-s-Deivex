import "server-only";

import { redactRecord } from "@/server/core/redact";

export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogContext = {
  domain?: string;
  operation?: string;
  correlationId?: string;
  causationId?: string | null;
  workspaceId?: string | null;
  userId?: string | null;
  metadata?: Record<string, unknown>;
};

type LogPayload = LogContext & {
  level: LogLevel;
  message: string;
  timestamp: string;
};

function write(level: LogLevel, message: string, context: LogContext = {}) {
  const payload: LogPayload = {
    ...context,
    metadata: redactRecord(context.metadata),
    level,
    message,
    timestamp: new Date().toISOString(),
  };

  if (level === "error") {
    console.error(JSON.stringify(payload));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(payload));
    return;
  }

  console.log(JSON.stringify(payload));
}

export const logger = {
  debug(message: string, context?: LogContext) {
    write("debug", message, context);
  },
  info(message: string, context?: LogContext) {
    write("info", message, context);
  },
  warn(message: string, context?: LogContext) {
    write("warn", message, context);
  },
  error(message: string, context?: LogContext) {
    write("error", message, context);
  },
};
