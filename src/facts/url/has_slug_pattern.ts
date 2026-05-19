import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+){3,}$/i;

/**
 * URL fact checking for long slug-like path segments.
 */
export class Has_Slug_Pattern extends Fact_Base {
  /**
   * Create the slug pattern fact extractor.
   *
   * @returns A slug pattern fact extractor.
   */
  constructor() {
    super({
      name: 'has_slug_pattern',
      description: 'URL path contains a slug-like segment with at least four hyphenated words',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  }

  /**
   * Extract whether the URL contains a slug-like segment.
   *
   * @param input - Input containing a URL string.
   * @returns Extracted slug pattern fact.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const pathname = url.pathname;
      const segments = pathname.split('/').filter((segment) => segment.length > 0);
      const matched_segment = segments.find((segment) => SLUG_PATTERN.test(segment));

      return this.create_fact(matched_segment !== undefined, {
        url: raw_url,
        pathname,
        matched_pattern: SLUG_PATTERN.source,
        matched_segment: matched_segment ?? null,
      });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
