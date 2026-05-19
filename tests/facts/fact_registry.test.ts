import { Fact_Base, Fact_Registry } from '../../src/facts/index.js';
import type { Fact_Result } from '../../src/types/index.js';

class Registry_Test_Fact extends Fact_Base {
  constructor(name = 'registry_test_fact', category: 'url' | 'document' = 'url', requires = ['url']) {
    super({
      name,
      description: 'Registry test fact',
      category,
      requires,
      version: 1,
    });
  }

  extract(input: Record<string, unknown>): Fact_Result {
    return this.create_fact(Boolean(input.url));
  }
}

describe('Fact_Registry', () => {
  beforeEach(() => {
    Fact_Registry.reset();
  });

  it('uses the singleton pattern', () => {
    expect(Fact_Registry.get_instance()).toBe(Fact_Registry.get_instance());
  });

  it('reset clears state', () => {
    Fact_Registry.get_instance().register(new Registry_Test_Fact());
    Fact_Registry.reset();

    expect(Fact_Registry.get_instance().size).toBe(0);
  });

  it('register adds facts', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact());

    expect(registry.size).toBe(1);
  });

  it('duplicate registration throws', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact());

    expect(() => registry.register(new Registry_Test_Fact())).toThrow('already registered');
  });

  it('get returns registered fact', () => {
    const registry = Fact_Registry.get_instance();
    const fact = new Registry_Test_Fact();

    registry.register(fact);

    expect(registry.get('registry_test_fact')).toBe(fact);
  });

  it('has works', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact());

    expect(registry.has('registry_test_fact')).toBe(true);
    expect(registry.has('missing')).toBe(false);
  });

  it('get_by_category filters correctly', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact('url_fact', 'url'));
    registry.register(new Registry_Test_Fact('document_fact', 'document'));

    expect(registry.get_by_category('url').map((fact) => fact.get_metadata().name)).toEqual(['url_fact']);
  });

  it('get_all returns all facts', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact('one'));
    registry.register(new Registry_Test_Fact('two'));

    expect(registry.get_all()).toHaveLength(2);
  });

  it('get_runnable_facts checks requirements', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact('needs_url', 'url', ['url']));
    registry.register(new Registry_Test_Fact('needs_html', 'url', ['html']));

    expect(registry.get_runnable_facts({ url: 'https://example.com' }).map((fact) => fact.get_metadata().name)).toEqual(['needs_url']);
  });

  it('get_all_metadata returns metadata', () => {
    const registry = Fact_Registry.get_instance();

    registry.register(new Registry_Test_Fact());

    expect(registry.get_all_metadata()[0].name).toBe('registry_test_fact');
  });

  it('size property is correct', () => {
    const registry = Fact_Registry.get_instance();

    expect(registry.size).toBe(0);
    registry.register(new Registry_Test_Fact());
    expect(registry.size).toBe(1);
  });
});
