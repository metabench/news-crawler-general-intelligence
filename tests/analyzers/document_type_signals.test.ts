import { analyze_document_type } from '../../src/analyzers/index.js';

describe('document_type_signals', () => {
  it('high word count with date and slug is article', () => {
    const result = analyze_document_type({
      word_count: 800,
      has_date_in_url: true,
      has_slug_in_url: true,
    });

    expect(result.type).toBe('article');
    expect(result.confidence).toBe(0.8);
  });

  it('homepage is hub', () => {
    const result = analyze_document_type({ is_homepage: true });

    expect(result.type).toBe('hub');
    expect(result.confidence).toBe(0.7);
  });

  it('high nav link ratio is nav', () => {
    const result = analyze_document_type({ link_count: 100, nav_link_count: 80 });

    expect(result.type).toBe('nav');
    expect(result.confidence).toBe(0.7);
  });

  it('article schema boosts article confidence', () => {
    const result = analyze_document_type({
      word_count: 800,
      has_date_in_url: true,
      has_slug_in_url: true,
      has_article_schema: true,
    });

    expect(result.type).toBe('article');
    expect(result.confidence).toBeCloseTo(0.95);
  });

  it('low word count with many links is hub', () => {
    const result = analyze_document_type({ word_count: 50, link_count: 30 });

    expect(result.type).toBe('hub');
    expect(result.confidence).toBe(0.7);
  });

  it('no signals returns unknown', () => {
    const result = analyze_document_type({});

    expect(result.type).toBe('unknown');
    expect(result.confidence).toBe(0.5);
  });

  it('mixed signals produce a moderate confidence winner', () => {
    const result = analyze_document_type({
      word_count: 50,
      link_count: 100,
      nav_link_count: 80,
    });

    expect(['hub', 'nav']).toContain(result.type);
    expect(result.confidence).toBe(0.7);
  });

  it('article schema alone gives article signal', () => {
    const result = analyze_document_type({ has_article_schema: true });

    expect(result.type).toBe('article');
    expect(result.confidence).toBe(0.65);
  });
});
