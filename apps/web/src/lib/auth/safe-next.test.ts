import { describe, expect, it } from 'vitest';

import { safeNext } from './safe-next';

describe('safeNext', () => {
  it('accepts relative application paths', () => {
    expect(safeNext('/tong-quan')).toBe('/tong-quan');
    expect(safeNext('/ho-so?tab=password')).toBe('/ho-so?tab=password');
  });

  it('rejects absolute and protocol-relative URLs', () => {
    expect(safeNext('https://evil.example')).toBeNull();
    expect(safeNext('//evil.example')).toBeNull();
    expect(safeNext('/\\evil.example')).toBeNull();
    expect(safeNext('javascript:alert(1)')).toBeNull();
  });

  it('rejects empty values, API paths, and auth pages', () => {
    expect(safeNext(null)).toBeNull();
    expect(safeNext('')).toBeNull();
    expect(safeNext('/api/auth/logout')).toBeNull();
    expect(safeNext('/dang-nhap')).toBeNull();
    expect(safeNext('/dang-ky')).toBeNull();
  });
});
