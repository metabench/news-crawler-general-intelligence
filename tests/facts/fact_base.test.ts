import { Fact_Base } from '../../src/facts/index.js';
import type { Fact_Base_Options } from '../../src/facts/index.js';
import type { Fact_Result } from '../../src/types/index.js';

class Test_Fact extends Fact_Base {
  constructor(options: Partial<Fact_Base_Options> = {}) {
    super({
      name: 'test_fact',
      description: 'Test fact',
      category: 'url',
      requires: ['url'],
      version: 1,
      ...options,
    });
  }

  extract(input: Record<string, unknown>): Fact_Result {
    return this.create_fact(Boolean(input.url), { input });
  }
}

describe('Fact_Base', () => {
  it('cannot instantiate Fact_Base directly', () => {
    const fact_class = Fact_Base as unknown as new (options: Fact_Base_Options) => Fact_Base;

    expect(() => new fact_class({
      name: 'base',
      description: 'Base',
      category: 'url',
      requires: [],
      version: 1,
    })).toThrow('abstract');
  });

  it('allows subclasses to extract facts', () => {
    const fact = new Test_Fact();
    const result = fact.extract({ url: 'https://example.com' });

    expect(result.name).toBe('test_fact');
    expect(result.value).toBe(true);
  });

  it('create_fact produces the correct shape', () => {
    const fact = new Test_Fact();
    const result = fact.create_fact(true, { matched: true });

    expect(result).toMatchObject({
      name: 'test_fact',
      value: true,
      evidence: { matched: true },
      version: 1,
    });
    expect(new Date(result.extracted_at).toString()).not.toBe('Invalid Date');
  });

  it('get_metadata returns all fields', () => {
    const fact = new Test_Fact();

    expect(fact.get_metadata()).toEqual({
      name: 'test_fact',
      description: 'Test fact',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  });

  it('can_extract checks requirements correctly', () => {
    const fact = new Test_Fact();

    expect(fact.can_extract({ url: 'https://example.com' })).toBe(true);
    expect(fact.can_extract({ title: 'Missing URL' })).toBe(false);
  });

  it('throws on missing name', () => {
    expect(() => new Test_Fact({ name: '' })).toThrow('name');
  });

  it('throws on missing description', () => {
    expect(() => new Test_Fact({ description: '' })).toThrow('description');
  });

  it('throws on missing category', () => {
    expect(() => new Test_Fact({ category: '' as Fact_Base_Options['category'] })).toThrow('category');
  });

  it('throws on invalid version', () => {
    expect(() => new Test_Fact({ version: 0 })).toThrow('version');
  });
});
