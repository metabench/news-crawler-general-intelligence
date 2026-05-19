import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

const DATE_SEGMENT_PATTERNS = [
  /\/(?<year>\d{4})\/(?<month>\d{2})\/(?<day>\d{2})(?:\/|$)/,
  /\/(?<date>\d{4}-\d{2}-\d{2})(?:\/|$)/,
];

/**
 * URL fact checking for date-like path segments.
 */
export class Has_Date_Segment extends Fact_Base {
  /**
   * Create the date segment fact extractor.
   *
   * @returns A date segment fact extractor.
   */
  constructor() {
    super({
      name: 'has_date_segment',
      description: 'URL path contains a date segment such as /2024/01/15/ or /2024-01-15/',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  }

  /**
   * Extract whether the URL contains a date segment.
   *
   * @param input - Input containing a URL string.
   * @returns Extracted date segment fact.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const pathname = url.pathname;

      for (const pattern of DATE_SEGMENT_PATTERNS) {
        const match = pathname.match(pattern);

        if (match !== null) {
          return this.create_fact(true, {
            url: raw_url,
            pathname,
            matched_pattern: pattern.source,
            matched_segment: match[0],
          });
        }
      }

      return this.create_fact(false, { url: raw_url, pathname });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
