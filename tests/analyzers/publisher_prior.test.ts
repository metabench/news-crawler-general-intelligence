import { analyze_publisher_prior } from '../../src/analyzers/index.js';

describe('publisher_prior', () => {
  it('reuters.com returns article with high confidence', () => {
    const result = analyze_publisher_prior('reuters.com');

    expect(result.prior_classification).toBe('article');
    expect(result.prior_confidence).toBe(0.95);
  });

  it('reddit.com returns hub with high confidence', () => {
    const result = analyze_publisher_prior('reddit.com');

    expect(result.prior_classification).toBe('hub');
    expect(result.prior_confidence).toBe(0.85);
  });

  it('unknown domains return unknown with neutral confidence', () => {
    const result = analyze_publisher_prior('unknown-site.com');

    expect(result.prior_classification).toBe('unknown');
    expect(result.prior_confidence).toBe(0.5);
  });

  it('bbc.co.uk returns article', () => {
    const result = analyze_publisher_prior('bbc.co.uk');

    expect(result.prior_classification).toBe('article');
  });

  it('subdomain handling works', () => {
    const result = analyze_publisher_prior('news.bbc.co.uk');

    expect(result.prior_classification).toBe('article');
    expect(result.is_known).toBe(true);
  });

  it('known publisher returns is_known true', () => {
    const result = analyze_publisher_prior('https://www.theguardian.com/world');

    expect(result.is_known).toBe(true);
  });

  it('unknown publisher returns is_known false', () => {
    const result = analyze_publisher_prior('example.invalid');

    expect(result.is_known).toBe(false);
  });

  it('custom publisher map can be supplied', () => {
    const result = analyze_publisher_prior('custom.example', {
      'custom.example': { prior_classification: 'mixed', prior_confidence: 0.6 },
    });

    expect(result.prior_classification).toBe('mixed');
    expect(result.adjustment).toBeCloseTo(0.1);
  });
});
