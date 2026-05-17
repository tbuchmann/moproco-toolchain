import { describe, it, expect } from 'vitest';
import { SDDError, ValidationError, TransformError, RegistryError } from './errors.js';

describe('SDDError', () => {
  it('is an Error with correct name', () => {
    const e = new SDDError('msg');
    expect(e).toBeInstanceOf(Error);
    expect(e.name).toBe('SDDError');
    expect(e.message).toBe('msg');
  });
});

describe('ValidationError', () => {
  it('stores diagnostics and uses default message', () => {
    const diags = [{ severity: 'error' as const, code: 'C1', message: 'bad' }];
    const e = new ValidationError(diags);
    expect(e.diagnostics).toBe(diags);
    expect(e.message).toBe('Validation failed');
    expect(e.name).toBe('ValidationError');
  });

  it('accepts a custom message', () => {
    const e = new ValidationError([], 'custom msg');
    expect(e.message).toBe('custom msg');
  });

  it('is a subclass of SDDError', () => {
    expect(new ValidationError([])).toBeInstanceOf(SDDError);
  });
});

describe('TransformError', () => {
  it('supports cause chaining', () => {
    const cause = new Error('root');
    const e = new TransformError('wrap', { cause });
    expect(e.name).toBe('TransformError');
    expect(e.cause).toBe(cause);
    expect(e).toBeInstanceOf(SDDError);
  });
});

describe('RegistryError', () => {
  it('has correct name and inheritance', () => {
    const e = new RegistryError('bad reg');
    expect(e.name).toBe('RegistryError');
    expect(e.message).toBe('bad reg');
    expect(e).toBeInstanceOf(SDDError);
  });
});
