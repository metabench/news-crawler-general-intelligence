const UNKNOWN_PRIOR_CONFIDENCE = 0.5;

/**
 * Publisher prior analysis result.
 */
export interface Publisher_Prior_Result {
  domain: string;
  prior_classification: 'article' | 'hub' | 'mixed' | 'unknown';
  prior_confidence: number;
  is_known: boolean;
  adjustment: number;
}

interface Publisher_Prior_Record {
  prior_classification: 'article' | 'hub' | 'mixed';
  prior_confidence: number;
}

const KNOWN_PUBLISHERS: Record<string, Publisher_Prior_Record> = {
  'reuters.com': { prior_classification: 'article', prior_confidence: 0.95 },
  'bbc.com': { prior_classification: 'article', prior_confidence: 0.9 },
  'bbc.co.uk': { prior_classification: 'article', prior_confidence: 0.9 },
  'nytimes.com': { prior_classification: 'article', prior_confidence: 0.9 },
  'theguardian.com': { prior_classification: 'article', prior_confidence: 0.9 },
  'washingtonpost.com': { prior_classification: 'article', prior_confidence: 0.88 },
  'apnews.com': { prior_classification: 'article', prior_confidence: 0.92 },
  'bloomberg.com': { prior_classification: 'article', prior_confidence: 0.88 },
  'cnn.com': { prior_classification: 'article', prior_confidence: 0.86 },
  'nbcnews.com': { prior_classification: 'article', prior_confidence: 0.86 },
  'cbsnews.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'abcnews.go.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'aljazeera.com': { prior_classification: 'article', prior_confidence: 0.86 },
  'france24.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'dw.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'reddit.com': { prior_classification: 'hub', prior_confidence: 0.85 },
  'twitter.com': { prior_classification: 'hub', prior_confidence: 0.8 },
  'x.com': { prior_classification: 'hub', prior_confidence: 0.8 },
  'wikipedia.org': { prior_classification: 'article', prior_confidence: 0.85 },
  'youtube.com': { prior_classification: 'hub', prior_confidence: 0.75 },
  'facebook.com': { prior_classification: 'hub', prior_confidence: 0.8 },
  'linkedin.com': { prior_classification: 'mixed', prior_confidence: 0.6 },
  'medium.com': { prior_classification: 'article', prior_confidence: 0.8 },
  'substack.com': { prior_classification: 'article', prior_confidence: 0.85 },
  'techcrunch.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'theverge.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'arstechnica.com': { prior_classification: 'article', prior_confidence: 0.84 },
  'hackernews.ycombinator.com': { prior_classification: 'hub', prior_confidence: 0.8 },
};

/**
 * Analyze publisher prior from a domain.
 *
 * @param domain - Hostname or URL to inspect.
 * @param known_publishers - Optional publisher prior map overriding or extending defaults.
 * @returns Publisher prior result.
 */
export function analyze_publisher_prior(
  domain: string,
  known_publishers: Record<string, Publisher_Prior_Record> = KNOWN_PUBLISHERS,
): Publisher_Prior_Result {
  const normalized_domain = normalize_domain(domain);
  const matched_domain = find_known_domain(normalized_domain, known_publishers);

  if (matched_domain === null) {
    return {
      domain: normalized_domain,
      prior_classification: 'unknown',
      prior_confidence: UNKNOWN_PRIOR_CONFIDENCE,
      is_known: false,
      adjustment: 0,
    };
  }

  const prior = known_publishers[matched_domain];

  return {
    domain: normalized_domain,
    prior_classification: prior.prior_classification,
    prior_confidence: prior.prior_confidence,
    is_known: true,
    adjustment: prior.prior_confidence - UNKNOWN_PRIOR_CONFIDENCE,
  };
}

function normalize_domain(domain: string): string {
  const trimmed_domain = domain.trim().toLocaleLowerCase();

  try {
    const url = trimmed_domain.includes('://') ? new URL(trimmed_domain) : new URL(`https://${trimmed_domain}`);

    return url.hostname.replace(/^www\./, '');
  } catch {
    return trimmed_domain.replace(/^www\./, '');
  }
}

function find_known_domain(
  domain: string,
  known_publishers: Record<string, Publisher_Prior_Record>,
): string | null {
  const known_domains = Object.keys(known_publishers).sort((left, right) => right.length - left.length);

  for (const known_domain of known_domains) {
    if (domain === known_domain || domain.endsWith(`.${known_domain}`)) {
      return known_domain;
    }
  }

  return null;
}
