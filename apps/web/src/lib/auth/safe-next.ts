const BLOCKED_PREFIXES = ['/api', '/dang-nhap', '/dang-ky'] as const;

export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return null;
  }

  if (
    value.includes('\\') ||
    Array.from(value).some((character) => character.charCodeAt(0) < 0x20)
  ) {
    return null;
  }

  if (BLOCKED_PREFIXES.some((prefix) => value.startsWith(prefix))) {
    return null;
  }

  return value;
}
