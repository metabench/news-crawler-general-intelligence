import {
  Has_Date_Segment,
  Has_News_Keyword,
  Has_Pagination_Pattern,
  Has_Slug_Pattern,
  Is_Homepage,
  create_all_url_facts,
} from '../../src/facts/index.js';
import type { Fact_Result } from '../../src/types/index.js';

function expect_fact_shape(result: Fact_Result, name: string): void {
  expect(result.name).toBe(name);
  expect(typeof result.value).toBe('boolean');
  expect(result.evidence).toBeDefined();
  expect(result.version).toBe(1);
  expect(new Date(result.extracted_at).toString()).not.toBe('Invalid Date');
}

describe('URL facts', () => {
  it('Has_Date_Segment matches slash date paths', () => {
    const result = new Has_Date_Segment().extract({ url: 'https://example.com/2024/01/15/story' });

    expect(result.value).toBe(true);
    expect(result.evidence.matched_segment).toBe('/2024/01/15/');
  });

  it('Has_Date_Segment matches dashed date paths', () => {
    const result = new Has_Date_Segment().extract({ url: 'https://example.com/news/2024-01-15/story' });

    expect(result.value).toBe(true);
  });

  it('Has_Date_Segment rejects non-date paths', () => {
    const result = new Has_Date_Segment().extract({ url: 'https://example.com/about/' });

    expect(result.value).toBe(false);
  });

  it('Has_News_Keyword matches news path', () => {
    const result = new Has_News_Keyword().extract({ url: 'https://example.com/news/story' });

    expect(result.value).toBe(true);
    expect(result.evidence.matched_keyword).toBe('news');
  });

  it('Has_News_Keyword matches article path', () => {
    const result = new Has_News_Keyword().extract({ url: 'https://example.com/article/123' });

    expect(result.value).toBe(true);
  });

  it('Has_News_Keyword rejects product paths', () => {
    const result = new Has_News_Keyword().extract({ url: 'https://example.com/products/123' });

    expect(result.value).toBe(false);
  });

  it('Has_Pagination_Pattern matches page query', () => {
    const result = new Has_Pagination_Pattern().extract({ url: 'https://example.com/news?page=2' });

    expect(result.value).toBe(true);
    expect(result.evidence.matched_query_key).toBe('page');
  });

  it('Has_Pagination_Pattern matches page path', () => {
    const result = new Has_Pagination_Pattern().extract({ url: 'https://example.com/news/page/3' });

    expect(result.value).toBe(true);
  });

  it('Has_Pagination_Pattern rejects normal URLs', () => {
    const result = new Has_Pagination_Pattern().extract({ url: 'https://example.com/news/story' });

    expect(result.value).toBe(false);
  });

  it('Has_Slug_Pattern matches article title slugs', () => {
    const result = new Has_Slug_Pattern().extract({ url: 'https://example.com/this-is-an-article-title' });

    expect(result.value).toBe(true);
    expect(result.evidence.matched_segment).toBe('this-is-an-article-title');
  });

  it('Has_Slug_Pattern rejects short paths', () => {
    const result = new Has_Slug_Pattern().extract({ url: 'https://example.com/about' });

    expect(result.value).toBe(false);
  });

  it('Is_Homepage matches root path', () => {
    const result = new Is_Homepage().extract({ url: 'https://example.com/' });

    expect(result.value).toBe(true);
  });

  it('Is_Homepage matches index path', () => {
    const result = new Is_Homepage().extract({ url: 'https://example.com/index.html' });

    expect(result.value).toBe(true);
  });

  it('Is_Homepage rejects article paths', () => {
    const result = new Is_Homepage().extract({ url: 'https://example.com/news/article' });

    expect(result.value).toBe(false);
  });

  it('each fact returns a valid Fact_Result shape', () => {
    for (const fact of create_all_url_facts()) {
      const result = fact.extract({ url: 'https://example.com/news/2024/01/15/this-is-a-good-slug?page=2' });

      expect_fact_shape(result, fact.get_metadata().name);
    }
  });

  it('each fact handles invalid URLs gracefully', () => {
    for (const fact of create_all_url_facts()) {
      const result = fact.extract({ url: 'not a url' });

      expect(result.value).toBe(false);
      expect(result.evidence.invalid_url).toBe(true);
    }
  });
});
