import { analyze_url_content_agreement } from '../../src/analyzers/index.js';

describe('url_content_agreement', () => {
  it('positive agreement when both classify as article', () => {
    const result = analyze_url_content_agreement({ classification: 'article' }, { classification: 'article' });

    expect(result.agreement_score).toBe(1);
    expect(result.confidence_adjustment).toBeGreaterThan(0);
  });

  it('negative agreement when classifications conflict', () => {
    const result = analyze_url_content_agreement({ classification: 'article' }, { classification: 'hub' });

    expect(result.agreement_score).toBe(-1);
    expect(result.signals[0].agrees).toBe(false);
  });

  it('matching topics are positive', () => {
    const result = analyze_url_content_agreement({ topics: ['climate'] }, { topics: ['climate', 'energy'] });

    expect(result.agreement_score).toBe(1);
    expect(result.signals[0].dimension).toBe('topic');
  });

  it('no topic overlap is neutral', () => {
    const result = analyze_url_content_agreement({ topics: ['sports'] }, { topics: ['politics'] });

    expect(result.agreement_score).toBe(0);
    expect(result.signals).toHaveLength(0);
  });

  it('matching places produce positive boost', () => {
    const result = analyze_url_content_agreement({ places: ['London'] }, { places: ['london'] });

    expect(result.agreement_score).toBe(1);
    expect(result.signals[0].dimension).toBe('geography');
  });

  it('empty signals return neutral result', () => {
    const result = analyze_url_content_agreement({}, {});

    expect(result.agreement_score).toBe(0);
    expect(result.confidence_adjustment).toBe(0);
  });

  it('combined dimensions produce a weighted score', () => {
    const result = analyze_url_content_agreement(
      { classification: 'article', topics: ['policy'], places: ['Paris'] },
      { classification: 'hub', topics: ['policy'], places: ['Paris'] },
    );

    expect(result.agreement_score).toBeCloseTo(0);
    expect(result.signals).toHaveLength(3);
  });

  it('normalizes classification case', () => {
    const result = analyze_url_content_agreement({ classification: 'Article' }, { classification: 'article' });

    expect(result.agreement_score).toBe(1);
  });
});
