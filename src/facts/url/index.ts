import { Fact_Base } from '../fact_base.js';
import { Has_Date_Segment } from './has_date_segment.js';
import { Has_News_Keyword } from './has_news_keyword.js';
import { Has_Pagination_Pattern } from './has_pagination_pattern.js';
import { Has_Slug_Pattern } from './has_slug_pattern.js';
import { Is_Homepage } from './is_homepage.js';

export { Has_Date_Segment } from './has_date_segment.js';
export { Has_News_Keyword } from './has_news_keyword.js';
export { Has_Pagination_Pattern } from './has_pagination_pattern.js';
export { Has_Slug_Pattern } from './has_slug_pattern.js';
export { Is_Homepage } from './is_homepage.js';

/**
 * Create all built-in URL fact extractors.
 *
 * @returns Built-in URL facts.
 */
export function create_all_url_facts(): Fact_Base[] {
  return [
    new Has_Date_Segment(),
    new Has_News_Keyword(),
    new Has_Pagination_Pattern(),
    new Has_Slug_Pattern(),
    new Is_Homepage(),
  ];
}
