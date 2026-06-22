const defaultSensitiveKeys = ['password', 'authorization', 'token', 'cookie', 'secret'];

export function redact(value: unknown, sensitiveKeys: string[] = []): unknown {
  const keys = [...defaultSensitiveKeys, ...sensitiveKeys].map((key) => key.toLowerCase());
  const visited = new WeakSet<object>();

  function visit(current: unknown): unknown {
    if (Array.isArray(current)) {
      if (visited.has(current)) {
        return '[Circular]';
      }
      visited.add(current);
      return current.map(visit);
    }

    if (current === null || typeof current !== 'object') {
      return current;
    }
    if (visited.has(current)) {
      return '[Circular]';
    }
    visited.add(current);

    return Object.fromEntries(
      Object.entries(current).map(([key, nestedValue]) => [
        key,
        keys.some((sensitiveKey) => key.toLowerCase().includes(sensitiveKey))
          ? '[REDACTED]'
          : visit(nestedValue),
      ]),
    );
  }

  return visit(value);
}
