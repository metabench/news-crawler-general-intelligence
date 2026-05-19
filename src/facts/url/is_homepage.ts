import { Fact_Base } from '../fact_base.js';
import type { Fact_Result } from '../../types/index.js';

const HOMEPAGE_PATHS = ['/', '/index.html', '/index.htm', '/default.html', '/default.htm'] as const;

/**
 * URL fact checking whether the URL points to a homepage.
 */
export class Is_Homepage extends Fact_Base {
  /**
   * Create the homepage fact extractor.
   *
   * @returns A homepage fact extractor.
   */
  constructor() {
    super({
      name: 'is_homepage',
      description: 'URL path is a homepage or default index path',
      category: 'url',
      requires: ['url'],
      version: 1,
    });
  }

  /**
   * Extract whether the URL is a homepage path.
   *
   * @param input - Input containing a URL string.
   * @returns Extracted homepage fact.
   */
  extract(input: Record<string, unknown>): Fact_Result {
    const raw_url = String(input.url ?? '');

    try {
      const url = new URL(raw_url);
      const pathname = url.pathname.toLocaleLowerCase();
      const value = HOMEPAGE_PATHS.includes(pathname as (typeof HOMEPAGE_PATHS)[number]);

      return this.create_fact(value, {
        url: raw_url,
        pathname,
        homepage_paths: [...HOMEPAGE_PATHS],
      });
    } catch {
      return this.create_fact(false, { url: raw_url, invalid_url: true });
    }
  }
}
