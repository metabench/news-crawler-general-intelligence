import { create_analysis_context } from '../../src/types/index.js';

describe('create_analysis_context', () => {
  it('creates a valid context with defaults', () => {
    const context = create_analysis_context('https://example.com/news');

    expect(context.url).toBe('https://example.com/news');
    expect(context.title).toBeNull();
    expect(context.html).toBeNull();
    expect(context.text).toBeNull();
    expect(context.classification).toBeNull();
  });

  it('starts with an empty facts map', () => {
    const context = create_analysis_context('https://example.com/news');

    expect(context.facts).toBeInstanceOf(Map);
    expect(context.facts.size).toBe(0);
  });

  it('starts domain results as null', () => {
    const context = create_analysis_context('https://example.com/news');

    expect(context.domain_results.places).toBeNull();
    expect(context.domain_results.document).toBeNull();
    expect(context.domain_results.url).toBeNull();
  });

  it('creates nullable cross cutting slots', () => {
    const context = create_analysis_context('https://example.com/news');

    expect(context.cross_cutting.place_coherence).toBeNull();
    expect(context.cross_cutting.url_content_agreement).toBeNull();
    expect(context.cross_cutting.place_url_confirmation).toBeNull();
    expect(context.cross_cutting.publisher_prior).toBeNull();
    expect(context.cross_cutting.document_type).toBeNull();
    expect(context.cross_cutting.entity_co_reference).toBeNull();
  });

  it('allows custom options to override defaults', () => {
    const places = { module: 'places', processing_time_ms: 1, results: {}, confidence: 0.8 };
    const context = create_analysis_context('https://example.com/news', {
      title: 'Title',
      html: '<main></main>',
      text: 'Body',
      domain_results: { places },
      notes: ['seed'],
    });

    expect(context.title).toBe('Title');
    expect(context.html).toBe('<main></main>');
    expect(context.text).toBe('Body');
    expect(context.domain_results.places).toBe(places);
    expect(context.notes).toEqual(['seed']);
  });
});
