const ARTICLE_WORD_COUNT_THRESHOLD = 300;
const SHORT_WORD_COUNT_THRESHOLD = 100;
const MANY_LINKS_THRESHOLD = 20;
const NAV_LINK_RATIO_THRESHOLD = 0.7;
const HOMEPAGE_HUB_CONFIDENCE = 0.7;
const ARTICLE_PATTERN_CONFIDENCE = 0.8;
const NAV_CONFIDENCE = 0.7;
const HUB_LINK_CONFIDENCE = 0.7;
const ARTICLE_SCHEMA_STANDALONE_CONFIDENCE = 0.65;
const ARTICLE_SCHEMA_BOOST = 0.15;
const MAX_DOCUMENT_CONFIDENCE = 0.95;

/**
 * Raw document signals used for document type analysis.
 */
export interface Document_Signals {
  word_count?: number;
  link_count?: number;
  nav_link_count?: number;
  has_date_in_url?: boolean;
  has_article_schema?: boolean;
  has_slug_in_url?: boolean;
  is_homepage?: boolean;
}

/**
 * Document type analyzer result.
 */
export interface Document_Type_Result {
  type: 'article' | 'hub' | 'nav' | 'unknown';
  confidence: number;
  signals_used: string[];
  reasoning: string;
}

/**
 * Analyze document type from cross-domain signals.
 *
 * @param signals - Raw document and URL signals.
 * @returns Document type verdict.
 */
export function analyze_document_type(signals: Document_Signals): Document_Type_Result {
  const signals_used: string[] = [];
  const scores = {
    article: 0,
    hub: 0,
    nav: 0,
  };

  if (signals.is_homepage === true) {
    scores.hub = Math.max(scores.hub, HOMEPAGE_HUB_CONFIDENCE);
    signals_used.push('is_homepage');
  }

  if (
    (signals.word_count ?? 0) > ARTICLE_WORD_COUNT_THRESHOLD
    && signals.has_date_in_url === true
    && signals.has_slug_in_url === true
  ) {
    scores.article = Math.max(scores.article, ARTICLE_PATTERN_CONFIDENCE);
    signals_used.push('word_count', 'has_date_in_url', 'has_slug_in_url');
  }

  if (signals.link_count !== undefined && signals.nav_link_count !== undefined && signals.link_count > 0) {
    const nav_link_ratio = signals.nav_link_count / signals.link_count;

    if (nav_link_ratio > NAV_LINK_RATIO_THRESHOLD) {
      scores.nav = Math.max(scores.nav, NAV_CONFIDENCE);
      signals_used.push('nav_link_count', 'link_count');
    }
  }

  if (signals.has_article_schema === true) {
    scores.article = scores.article > 0
      ? Math.min(MAX_DOCUMENT_CONFIDENCE, scores.article + ARTICLE_SCHEMA_BOOST)
      : ARTICLE_SCHEMA_STANDALONE_CONFIDENCE;
    signals_used.push('has_article_schema');
  }

  if ((signals.word_count ?? Number.POSITIVE_INFINITY) < SHORT_WORD_COUNT_THRESHOLD && (signals.link_count ?? 0) > MANY_LINKS_THRESHOLD) {
    scores.hub = Math.max(scores.hub, HUB_LINK_CONFIDENCE);
    signals_used.push('short_word_count', 'many_links');
  }

  const ranked_types = Object.entries(scores).sort((left, right) => right[1] - left[1]);
  const best_type = ranked_types[0][0] as Document_Type_Result['type'];
  const best_score = ranked_types[0][1];

  if (best_score === 0) {
    return {
      type: 'unknown',
      confidence: 0.5,
      signals_used: [],
      reasoning: 'No document type signals were available',
    };
  }

  return {
    type: best_type,
    confidence: best_score,
    signals_used: [...new Set(signals_used)],
    reasoning: `Selected ${best_type} from strongest document type score`,
  };
}
