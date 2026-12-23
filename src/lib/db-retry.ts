/**
 * Retry only transient PostgreSQL connectivity failures for idempotent reads.
 * This is intentionally not used for writes or transactions.
 */
function errorText(error: unknown): string {
  const parts: string[] = [];
  const seen = new Set<unknown>();
  let current: unknown = error;

  while (current && !seen.has(current)) {
    seen.add(current);
    if (current instanceof Error) {
      parts.push(current.message, current.name);
      current = (current as Error & { cause?: unknown }).cause;
    } else if (typeof current === "object" && "message" in current) {
      const value = current as { message?: unknown; code?: unknown; cause?: unknown };
      if (value.message) parts.push(String(value.message));
      if (value.code) parts.push(String(value.code));
      current = value.cause;
    } else {
      parts.push(String(current));
      break;
    }
  }

  return parts.join(" ").toLowerCase();
}

export function isTransientDatabaseError(error: unknown): boolean {
  const message = errorText(error);
  return [
    "p1001",
    "p1002",
    "p1017",
    "etimedout",
    "econnreset",
    "econnrefused",
    "socket hang up",
    "timeout exceeded when trying to connect",
    "connection terminated unexpectedly",
    "connection terminated due to connection timeout",
    "server closed the connection unexpectedly",
    "the database system is starting up",
  ].some((pattern) => message.includes(pattern));
}

export async function withTransientDatabaseRetry<T>(
  operation: () => Promise<T>,
  label: string,
  maxAttempts = 2,
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts || !isTransientDatabaseError(error)) {
        throw error;
      }

      console.warn(
        `[db] transient connection failure during ${label}; retrying read (attempt ${attempt + 1}/${maxAttempts})`,
      );
      await new Promise((resolve) => setTimeout(resolve, attempt * 250));
    }
  }

  throw lastError;
}
