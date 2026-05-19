import { Intelligence_Fuser } from '../../src/engine/index.js';
import type { Domain_Results, Intelligence_Result, Page_Input } from '../../src/types/index.js';

function intelligence_result(results: Record<string, unknown>, module = 'test', confidence = 0.8): Intelligence_Result<unknown> {
  return {
    module,
    processing_time_ms: 1,
    results,
    confidence,
  };
}

function empty_domain_results(): Domain_Results {
  return {
    places: null,
    document: null,
    url: null,
  };
}

const page_input: Page_Input = {
  url: 'https://reuters.com/news/2024/01/15/london-council-approves-new-plan',
  title: 'London council approves new plan',
  html: '<article></article>',
  text: 'London council approved a new plan.',
};

describe('Intelligence_Fuser', () => {
  it('analyze with only URL produces a verdict', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.module).toBe('general');
    expect(verdict.url).toBe(page_input.url);
    expect(verdict.classification.classification).toBeDefined();
  });

  it('analyze with all domain results runs all analyzers', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: intelligence_result({
        mentions: [
          { name: 'London', latitude: 51.5074, longitude: -0.1278 },
          { name: 'Birmingham', latitude: 52.4862, longitude: -1.8904 },
        ],
        places: [{ name: 'London', place_id: 1 }],
      }, 'places'),
      document: intelligence_result({
        classification: 'article',
        confidence: 0.82,
        word_count: 600,
        link_count: 10,
        nav_link_count: 2,
        has_article_schema: true,
        topics: ['council'],
        place_names: ['London'],
        title_entities: [{ name: 'London', type: 'place' }],
        entities: [{ name: 'London', type: 'place' }],
      }, 'document'),
      url: intelligence_result({
        classification: 'article',
        confidence: 0.78,
        topics: ['council'],
        places: ['London'],
        entities: [{ name: 'London', type: 'place' }],
      }, 'url'),
    });

    expect(verdict.cross_cutting.place_coherence).not.toBeNull();
    expect(verdict.cross_cutting.place_url_confirmation).not.toBeNull();
    expect(verdict.cross_cutting.url_content_agreement).not.toBeNull();
    expect(verdict.cross_cutting.publisher_prior).not.toBeNull();
    expect(verdict.cross_cutting.document_type).not.toBeNull();
    expect(verdict.cross_cutting.entity_co_reference).not.toBeNull();
  });

  it('disabled analyzer is skipped', () => {
    const fuser = new Intelligence_Fuser({ analyzers: { publisher_prior: false } });
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.cross_cutting.publisher_prior).toBeNull();
    expect(verdict.notes).toContain('Skipped publisher_prior analyzer');
  });

  it('timing is recorded for each analyzer', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.timings.place_coherence_ms).toBeGreaterThanOrEqual(0);
    expect(verdict.timings.place_url_confirmation_ms).toBeGreaterThanOrEqual(0);
    expect(verdict.timings.url_content_agreement_ms).toBeGreaterThanOrEqual(0);
    expect(verdict.timings.publisher_prior_ms).toBeGreaterThanOrEqual(0);
    expect(verdict.timings.document_type_ms).toBeGreaterThanOrEqual(0);
    expect(verdict.timings.entity_co_reference_ms).toBeGreaterThanOrEqual(0);
  });

  it('facts are extracted from URL', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.facts.has_date_segment.value).toBe(true);
    expect(verdict.facts.has_news_keyword.value).toBe(true);
    expect(verdict.facts.has_slug_pattern.value).toBe(true);
  });

  it('Page_Verdict has the correct shape', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict).toMatchObject({
      module: 'general',
      url: page_input.url,
      title: page_input.title,
      domain_results: empty_domain_results(),
    });
    expect(verdict.processing_time_ms).toBeGreaterThanOrEqual(0);
  });

  it('fuse runs without classification cascade', () => {
    const fuser = new Intelligence_Fuser();
    const summary = fuser.fuse({
      places: intelligence_result({
        mentions: [
          { name: 'London', latitude: 51.5074, longitude: -0.1278 },
          { name: 'Birmingham', latitude: 52.4862, longitude: -1.8904 },
        ],
      }, 'places'),
      document: null,
      url: intelligence_result({ url: page_input.url }, 'url'),
    });

    expect(summary.place_coherence).not.toBeNull();
    expect(summary.timings.classification_ms).toBeUndefined();
  });

  it('empty domain results produce a minimal verdict', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze({ url: 'https://example.com/' }, empty_domain_results());

    expect(verdict.domain_results).toEqual(empty_domain_results());
    expect(verdict.classification.classification).toBe('hub');
  });

  it('budget tracking is recorded', () => {
    const fuser = new Intelligence_Fuser({ budget_ms: 1 });
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.timings.budget_ms).toBe(1);
    expect(verdict.timings.remaining_budget_ms).toBeDefined();
  });

  it('notes accumulate from analyzers', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.notes.length).toBeGreaterThan(3);
    expect(verdict.notes.some((note) => note.includes('Document type'))).toBe(true);
  });

  it('uses domain classification stages when present', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: null,
      document: intelligence_result({ classification: 'article', confidence: 0.8, reason: 'content' }, 'document'),
      url: intelligence_result({ classification: 'article', confidence: 0.7, reason: 'url' }, 'url'),
    });

    expect(verdict.classification.classification).toBe('article');
    expect(verdict.classification.provenance.aggregator.decision).toBe('unanimous_agreement');
  });

  it('stage weights are passed to the aggregator', () => {
    const fuser = new Intelligence_Fuser({ stage_weights: { url: 0.9, content: 0.1 } });
    const verdict = fuser.analyze(page_input, {
      places: null,
      document: intelligence_result({ classification: 'hub', confidence: 0.8 }, 'document'),
      url: intelligence_result({ classification: 'article', confidence: 0.8 }, 'url'),
    });

    expect(verdict.classification.classification).toBe('article');
  });

  it('verdict includes an empty places array without domain results', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, empty_domain_results());

    expect(verdict.places).toEqual([]);
  });

  it('verdict includes places from body detections', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: intelligence_result({ places: [{ name: 'London', place_id: 1 }] }, 'places'),
      document: null,
      url: null,
    });

    expect(verdict.places).toEqual([
      { name: 'London', place_id: 1, sources: ['body'], confirmed: false },
    ]);
  });

  it('verdict includes places from URL detections', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: null,
      document: null,
      url: intelligence_result({ url_places: [{ name: 'Paris', place_id: 2 }] }, 'url'),
    });

    expect(verdict.places).toEqual([
      { name: 'Paris', place_id: 2, sources: ['url'], confirmed: false },
    ]);
  });

  it('confirmed places are marked confirmed', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: intelligence_result({ places: [{ name: 'London', place_id: 1 }] }, 'places'),
      document: null,
      url: intelligence_result({ url_places: [{ name: 'London', place_id: 1 }] }, 'url'),
    });

    expect(verdict.places[0].confirmed).toBe(true);
  });

  it('duplicate places are deduplicated with merged sources', () => {
    const fuser = new Intelligence_Fuser();
    const verdict = fuser.analyze(page_input, {
      places: intelligence_result({ places: [{ name: 'London', place_id: 1 }] }, 'places'),
      document: null,
      url: intelligence_result({ url_places: [{ name: 'london' }] }, 'url'),
    });

    expect(verdict.places).toHaveLength(1);
    expect(verdict.places[0]).toMatchObject({
      name: 'London',
      place_id: 1,
      sources: ['url', 'body'],
      confirmed: true,
    });
  });
});
