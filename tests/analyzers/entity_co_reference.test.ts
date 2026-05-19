import { analyze_entity_co_reference } from '../../src/analyzers/index.js';

describe('entity_co_reference', () => {
  it('same entity in URL and body gets score 0.6', () => {
    const result = analyze_entity_co_reference([
      { source: 'url', entities: [{ name: 'London', type: 'place' }] },
      { source: 'body', entities: [{ name: 'London', type: 'place' }] },
    ]);

    expect(result.shared_entities[0].confirmation_score).toBe(0.6);
  });

  it('same entity in all three sources gets score 1.0', () => {
    const result = analyze_entity_co_reference([
      { source: 'url', entities: [{ name: 'London', type: 'place' }] },
      { source: 'title', entities: [{ name: 'London', type: 'place' }] },
      { source: 'body', entities: [{ name: 'London', type: 'place' }] },
    ]);

    expect(result.shared_entities[0].confirmation_score).toBe(1);
  });

  it('no overlap returns empty shared entities and zero density', () => {
    const result = analyze_entity_co_reference([
      { source: 'url', entities: [{ name: 'London', type: 'place' }] },
      { source: 'body', entities: [{ name: 'Paris', type: 'place' }] },
    ]);

    expect(result.shared_entities).toEqual([]);
    expect(result.density).toBe(0);
  });

  it('case-insensitive matching works', () => {
    const result = analyze_entity_co_reference([
      { source: 'url', entities: [{ name: 'LONDON', type: 'place' }] },
      { source: 'body', entities: [{ name: 'london', type: 'place' }] },
    ]);

    expect(result.shared_entities).toHaveLength(1);
  });

  it('handles multiple shared entities', () => {
    const result = analyze_entity_co_reference([
      {
        source: 'url',
        entities: [
          { name: 'London', type: 'place' },
          { name: 'OpenAI', type: 'organization' },
        ],
      },
      {
        source: 'body',
        entities: [
          { name: 'London', type: 'place' },
          { name: 'OpenAI', type: 'organization' },
        ],
      },
    ]);

    expect(result.shared_entities).toHaveLength(2);
  });

  it('calculates density correctly', () => {
    const result = analyze_entity_co_reference([
      {
        source: 'url',
        entities: [
          { name: 'London', type: 'place' },
          { name: 'Paris', type: 'place' },
        ],
      },
      { source: 'body', entities: [{ name: 'London', type: 'place' }] },
    ]);

    expect(result.density).toBe(0.5);
  });

  it('ignores blank entity names', () => {
    const result = analyze_entity_co_reference([
      { source: 'url', entities: [{ name: ' ', type: 'topic' }] },
    ]);

    expect(result.density).toBe(0);
  });

  it('records source names for shared entities', () => {
    const result = analyze_entity_co_reference([
      { source: 'title', entities: [{ name: 'Budget', type: 'topic' }] },
      { source: 'body', entities: [{ name: 'Budget', type: 'topic' }] },
    ]);

    expect(result.shared_entities[0].found_in).toEqual(['body', 'title']);
  });
});
