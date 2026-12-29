import { describe, it, expect, vi } from 'vitest';
const { isValidPassword, createSessionToken, isValidSessionToken } = require('../../../services/adminAuthService');
const adminConfig = require('../../../config/admin');
const { adminPassword, wrongPassword } = require('../../fixtures/admin');

describe('services/adminAuthService', () => {
  it('menerima kata sandi admin yang benar', () => {
    expect(isValidPassword(adminPassword)).toBe(true);
  });

  it.each([wrongPassword, '', undefined])('menolak kata sandi %s', (input) => {
    expect(isValidPassword(input)).toBe(false);
  });

  it('token yang baru dibuat valid, lalu ditolak setelah kedaluwarsa', () => {
    const token = createSessionToken();
    expect(isValidSessionToken(token)).toBe(true);
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + adminConfig.sessionMaxAgeMs + 1000);
    expect(isValidSessionToken(token)).toBe(false);
  });

  it('menolak token yang masa berlakunya diubah atau formatnya salah', () => {
    const [expires, signature] = createSessionToken().split('.');
    expect(isValidSessionToken(`${Number(expires) + 1000}.${signature}`)).toBe(false);
    expect(isValidSessionToken('bukan-token')).toBe(false);
    expect(isValidSessionToken(null)).toBe(false);
  });
});
