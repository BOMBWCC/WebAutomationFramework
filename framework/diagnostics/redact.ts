const defaultSensitiveKeys = ['password', 'authorization', 'token', 'cookie', 'secret'];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function redactString(value: string, keys: string[]): string {
  let result = value.replace(
    /authorization\s*:\s*bearer\s+[^\s,;]+/gi,
    'Authorization: [REDACTED]',
  );

  for (const key of keys) {
    result = result.replace(
      new RegExp(`(${escapeRegExp(key)}\\s*[:=]\\s*)([^&\\s,;]+)`, 'gi'),
      '$1[REDACTED]',
    );
  }

  return result.replace(/https?:\/\/[^\s"'<>]+/gi, (urlText) => {
    try {
      const url = new URL(urlText);
      for (const parameter of [...url.searchParams.keys()]) {
        if (keys.some((key) => parameter.toLowerCase().includes(key))) {
          url.searchParams.set(parameter, '[REDACTED]');
        }
      }
      return url.toString();
    } catch {
      return urlText;
    }
  });
}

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

    if (typeof current === 'string') {
      return redactString(current, keys);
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
