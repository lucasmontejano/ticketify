import { describe, it, expect } from 'vitest';
import { isValidCPF, isValidEmail, isValidPassword, formatCPF } from '@/lib/utils';

describe('isValidCPF', () => {
  it('accepts valid CPF', () => {
    expect(isValidCPF('52998224725')).toBe(true);
    expect(isValidCPF('529.982.247-25')).toBe(true);
  });

  it('rejects all-same digits', () => {
    expect(isValidCPF('00000000000')).toBe(false);
    expect(isValidCPF('11111111111')).toBe(false);
  });

  it('rejects invalid CPF', () => {
    expect(isValidCPF('12345678901')).toBe(false);
    expect(isValidCPF('abc')).toBe(false);
    expect(isValidCPF('')).toBe(false);
  });

  it('rejects wrong length', () => {
    expect(isValidCPF('1234567890')).toBe(false);
    expect(isValidCPF('123456789012')).toBe(false);
  });
});

describe('isValidEmail', () => {
  it('accepts valid email', () => {
    expect(isValidEmail('user@example.com')).toBe(true);
    expect(isValidEmail('user.name@domain.co')).toBe(true);
  });

  it('rejects invalid email', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('not-an-email')).toBe(false);
    expect(isValidEmail('@domain.com')).toBe(false);
  });
});

describe('isValidPassword', () => {
  it('accepts strong password', () => {
    expect(isValidPassword('Abcdef1!')).toBe(true);
    expect(isValidPassword('Senha123')).toBe(true);
  });

  it('rejects short password', () => {
    expect(isValidPassword('Ab1')).toBe(false);
  });

  it('rejects password without uppercase', () => {
    expect(isValidPassword('abcdef123')).toBe(false);
  });

  it('rejects password without lowercase', () => {
    expect(isValidPassword('ABCDEF123')).toBe(false);
  });

  it('rejects password without digit', () => {
    expect(isValidPassword('Abcdefgh')).toBe(false);
  });
});

describe('formatCPF', () => {
  it('formats CPF correctly', () => {
    expect(formatCPF('52998224725')).toBe('529.982.247-25');
  });
});
