import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

const PAGINATION_QUERY_KEYS = ['page', 'p', 'start', 'offset'] as const;
const PAGINATION_PATH_PATTERN = /\/page\/\d+(?:\/|$)/i;

/**
 * URL fact checking for pagination patterns.
 */
export class Has_Pagination_Pattern extends Fact_Base {
  /**
   * Create the pagination fact extractor.
   *
   * @returns A pagination fact extractor.
   */
  constructor() {
    super({
      name: 'has_pagination_pattern',
      description: 'URL contains query or path pagination markers',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  }

  /**
   * Extract whether the URL contains pagination.
   *
   * @param input - Input containing a URL string.
   * @returns Extracted pagination fact.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const pathname = url.pathname;
      const search = url.search;
      const matched_query_key = PAGINATION_QUERY_KEYS.find((key) => (
        new RegExp(`(?:\\?|&)${key}=`, 'i').test(search)
      ));
      const matched_path = pathname.match(PAGINATION_PATH_PATTERN);
      const value = matched_query_key !== undefined || matched_path !== null;

      return this.create_fact(value, {
        url: raw_url,
        pathname,
        search,
        matched_query_key: matched_query_key ?? null,
        matched_path: matched_path?.[0] ?? null,
      });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
