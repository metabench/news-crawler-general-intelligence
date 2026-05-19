import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

/**
 * URL-informed fact: checks if URL path segments match known place names.
 *
 * This bridges URL analysis with place intelligence. It requires an
 * external gazetteer or place list to be provided at construction time.
 */
export class Contains_Place_Name extends Fact_Base {
  private readonly known_places: Map<string, string>;

  /**
   * Create the place name URL fact.
   *
   * @param place_names - Array of known place names to match against URL segments.
   * @returns A URL-informed place name fact extractor.
   */
  constructor(place_names: string[]) {
    super({
      name: 'url.contains_place_name',
      description: 'URL path contains a segment matching a known place name from the gazetteer',
      category: 'url',
      requires: ['url'],
      version: 1,
    });

    this.known_places = new Map<string, string>();

    for (const name of place_names) {
      const normalized_name = name.trim().toLocaleLowerCase();

      if (normalized_name.length > 0) {
        this.known_places.set(normalized_name, name);
      }
    }
  }

  /**
   * Extract whether the URL contains a known place name.
   *
   * @param input - Input containing a URL string.
   * @returns Fact result with matched place names.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const segments = url.pathname
        .split('/')
        .filter((segment) => segment.length > 0)
        .map((segment) => decodeURIComponent(segment));
      const matches: Array<{ segment: string; place_name: string }> = [];

      for (const segment of segments) {
        const normalized_segment = segment.toLocaleLowerCase();
        const direct_match = this.known_places.get(normalized_segment);

        if (direct_match !== undefined) {
          matches.push({
            segment,
            place_name: direct_match,
          });
          continue;
        }

        if (segment.includes('-')) {
          const dehyphenated_segment = segment.replace(/-/g, ' ').toLocaleLowerCase();
          const dehyphenated_match = this.known_places.get(dehyphenated_segment);

          if (dehyphenated_match !== undefined) {
            matches.push({
              segment,
              place_name: dehyphenated_match,
            });
          }
        }
      }

      return this.create_fact(matches.length > 0, {
        url: raw_url,
        pathname: url.pathname,
        matches,
        segment_count: segments.length,
      });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
