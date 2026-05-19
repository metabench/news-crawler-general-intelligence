import { analyze_place_url_confirmation } from '../../src/analyzers/index.js';

describe('place_url_confirmation', () => {
  it('confirms London between URL and body', () => {
    const result = analyze_place_url_confirmation([{ name: 'london' }], [{ name: 'London' }]);

    expect(result.confirmed_places).toHaveLength(1);
    expect(result.confirmed_places[0].boost).toBe(0.2);
  });

  it('confirms Nice from nice-france URL phrase', () => {
    const result = analyze_place_url_confirmation([{ name: 'nice-france' }], [{ name: 'Nice' }]);

    expect(result.confirmed_places[0].name).toBe('Nice');
  });

  it('reports url_only when body has no places', () => {
    const result = analyze_place_url_confirmation([{ name: 'London' }], []);

    expect(result.url_only).toEqual(['London']);
    expect(result.body_only).toEqual([]);
  });

  it('reports body_only when URL has no places', () => {
    const result = analyze_place_url_confirmation([], [{ name: 'Paris' }]);

    expect(result.url_only).toEqual([]);
    expect(result.body_only).toEqual(['Paris']);
  });

  it('multiple confirmed places produce higher score', () => {
    const result = analyze_place_url_confirmation(
      [{ name: 'London' }, { name: 'Paris' }],
      [{ name: 'london' }, { name: 'paris' }],
    );

    expect(result.confirmed_places).toHaveLength(2);
    expect(result.confirmation_score).toBe(0.4);
  });

  it('case-insensitive matching works', () => {
    const result = analyze_place_url_confirmation([{ name: 'LoNdOn' }], [{ name: 'london' }]);

    expect(result.confirmed_places).toHaveLength(1);
  });

  it('empty inputs return no confirmations', () => {
    const result = analyze_place_url_confirmation([], []);

    expect(result.confirmed_places).toEqual([]);
    expect(result.confirmation_score).toBe(0);
  });

  it('preserves place_id from URL when confirmed', () => {
    const result = analyze_place_url_confirmation([{ name: 'London', place_id: 10 }], [{ name: 'London' }]);

    expect(result.confirmed_places[0].place_id).toBe(10);
  });
});
