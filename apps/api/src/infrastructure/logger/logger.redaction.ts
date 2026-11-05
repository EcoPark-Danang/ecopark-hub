const SENSITIVE_KEY_PARTS = [
  'password',
  'token',
  'accesstoken',
  'refreshtoken',
  'authorization',
  'cookie',
  'set-cookie',
  'apikey',
  'secret',
  'databaseurl',
  'resendapikey',
  'email',
  'idempotencykey',
];

const REDACTED = '[REDACTED]';
const CIRCULAR = '[Circular]';

const LOGGER_REDACTION_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'req.headers["set-cookie"]',
  'req.headers.x-api-key',
  'req.body.password',
  'req.body.token',
  'req.body.accessToken',
  'req.body.refreshToken',
  'req.body.invitationToken',
  'req.body.resetToken',
  'req.body.apiKey',
  'req.body.secret',
  'req.query.token',
  'req.query.accessToken',
  'req.params.token',
  'idempotencyKey',
] as const;

export function getLoggerRedactionPaths(): string[] {
  return [...LOGGER_REDACTION_PATHS];
}

export function redactLoggerValue(value: unknown): unknown {
  return redact(value, new WeakSet<object>());
}

export function redactRequestUrl(value: string): string {
  try {
    const url = new URL(value, 'http://logger.local');

    for (const [key] of url.searchParams) {
      if (isSensitiveKey(key)) {
        url.searchParams.set(key, REDACTED);
      }
    }

    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return '[REDACTED_URL]';
  }
}

export const redactSensitiveData = redactLoggerValue;

function redact(value: unknown, seen: WeakSet<object>): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }

  if (seen.has(value)) {
    return CIRCULAR;
  }
  seen.add(value);

  if (value instanceof Error) {
    return redact(
      {
        name: value.name,
        message: value.message,
        ...(value.stack ? { stack: value.stack } : {}),
        ...(value.cause !== undefined ? { cause: value.cause } : {}),
        ...Object.fromEntries(Object.entries(value)),
      },
      seen,
    );
  }

  if (Array.isArray(value)) {
    return value.map((item) => redact(item, seen));
  }

  const result: Record<string, unknown> = {};
  for (const [key, nestedValue] of Object.entries(value)) {
    result[key] = isSensitiveKey(key) ? REDACTED : redact(nestedValue, seen);
  }

  return result;
}

function isSensitiveKey(key: string): boolean {
  const normalizedKey = key.toLowerCase().replaceAll('_', '');
  return SENSITIVE_KEY_PARTS.some((part) => normalizedKey.includes(part));
}
