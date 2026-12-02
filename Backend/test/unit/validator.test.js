const { validateObject } = require('../../src/utils/validator');

describe('validator', () => {
  it('coerces and strips unknown fields', () => {
    const v = validateObject({ n: { type: 'integer', required: true }, e: { type: 'email' } }, { n: '5', e: ' A@B.CO ', extra: 'x' });
    expect(v).toEqual({ n: 5, e: 'a@b.co' });
  });
  it('reports every error with the field name', () => {
    try { validateObject({ a: { type: 'string', required: true }, b: { type: 'integer', max: 3 } }, { b: 9 }); throw new Error('no throw'); } catch (e) {
      expect(e.status).toBe(422);
      expect(e.details.map(d => d.field).sort()).toEqual(['a', 'b']);
    }
  });
  it('applies defaults and honours partial updates', () => {
    expect(validateObject({ s: { type: 'enum', values: ['a', 'b'], default: 'a' } }, {})).toEqual({ s: 'a' });
    expect(validateObject({ s: { type: 'string', required: true } }, {}, { partial: true })).toEqual({});
  });
  it('rejects bad enums and nested array items', () => {
    expect(() => validateObject({ s: { type: 'enum', values: ['a'] } }, { s: 'z' })).toThrow();
    expect(() => validateObject({ ids: { type: 'array', items: { type: 'integer', min: 1 } } }, { ids: [1, 0] })).toThrow();
  });
  it('nullable fields accept null only when allowed', () => {
    expect(validateObject({ a: { type: 'string', nullable: true } }, { a: null })).toEqual({ a: null });
    expect(() => validateObject({ a: { type: 'string' } }, { a: null })).toThrow();
  });
});
