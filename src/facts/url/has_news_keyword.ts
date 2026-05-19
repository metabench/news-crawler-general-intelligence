import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

const NEWS_KEYWORDS = ['news', 'article', 'story', 'blog', 'opinion', 'editorial'] as const;

/**
 * URL fact checking for news-related path keywords.
 */
export class Has_News_Keyword extends Fact_Base {
  /**
   * Create the news keyword fact extractor.
   *
   * @returns A news keyword fact extractor.
   */
  constructor() {
    super({
      name: 'has_news_keyword',
      description: 'URL contains a news-related path keyword',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  }

  /**
   * Extract whether the URL contains a news-related keyword.
   *
   * @param input - Input containing a URL string.
   * @returns Extracted news keyword fact.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const pathname = url.pathname;
      const segments = pathname.split('/').filter((segment) => segment.length > 0);
      const matched_keyword = segments.find((segment) => (
        NEWS_KEYWORDS.some((keyword) => segment.toLocaleLowerCase() === keyword)
      ));

      return this.create_fact(matched_keyword !== undefined, {
        url: raw_url,
        pathname,
        matched_keyword: matched_keyword ?? null,
        keywords: [...NEWS_KEYWORDS],
      });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
