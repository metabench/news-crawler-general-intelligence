const CLASSIFICATION_WEIGHT = 0.5;
const TOPIC_WEIGHT = 0.25;
const GEOGRAPHY_WEIGHT = 0.25;
const CONFIDENCE_ADJUSTMENT_SCALE = 0.1;

/**
 * Signals available for URL/content agreement analysis.
 */
export interface Agreement_Signals {
  classification?: string;
  topics?: string[];
  places?: string[];
}

/**
 * URL/content agreement analysis result.
 */
export interface Agreement_Result {
  agreement_score: number;
  signals: Array<{
    dimension: string;
    url_value: string;
    content_value: string;
    agrees: boolean;
    weight: number;
  }>;
  confidence_adjustment: number;
}

/**
 * Analyze agreement between URL-derived and content-derived signals.
 *
 * @param url_signals - Signals extracted from URL analysis.
 * @param content_signals - Signals extracted from content analysis.
 * @returns Agreement result and confidence adjustment.
 */
export function analyze_url_content_agreement(
  url_signals: Agreement_Signals,
  content_signals: Agreement_Signals,
): Agreement_Result {
  const signals: Agreement_Result['signals'] = [];
  let score = 0;
  let total_weight = 0;

  if (url_signals.classification !== undefined && content_signals.classification !== undefined) {
    const agrees = normalize_value(url_signals.classification) === normalize_value(content_signals.classification);
    signals.push({
      dimension: 'classification',
      url_value: url_signals.classification,
      content_value: content_signals.classification,
      agrees,
      weight: CLASSIFICATION_WEIGHT,
    });
    total_weight += CLASSIFICATION_WEIGHT;
    score += agrees ? CLASSIFICATION_WEIGHT : -CLASSIFICATION_WEIGHT;
  }

  const topic_overlap = overlapping_values(url_signals.topics ?? [], content_signals.topics ?? []);

  if ((url_signals.topics?.length ?? 0) > 0 && (content_signals.topics?.length ?? 0) > 0 && topic_overlap.length > 0) {
    signals.push({
      dimension: 'topic',
      url_value: topic_overlap.join(', '),
      content_value: topic_overlap.join(', '),
      agrees: true,
      weight: TOPIC_WEIGHT,
    });
    total_weight += TOPIC_WEIGHT;
    score += TOPIC_WEIGHT;
  }

  const place_overlap = overlapping_values(url_signals.places ?? [], content_signals.places ?? []);

  if ((url_signals.places?.length ?? 0) > 0 && (content_signals.places?.length ?? 0) > 0 && place_overlap.length > 0) {
    signals.push({
      dimension: 'geography',
      url_value: place_overlap.join(', '),
      content_value: place_overlap.join(', '),
      agrees: true,
      weight: GEOGRAPHY_WEIGHT,
    });
    total_weight += GEOGRAPHY_WEIGHT;
    score += GEOGRAPHY_WEIGHT;
  }

  const agreement_score = total_weight === 0 ? 0 : score / total_weight;

  return {
    agreement_score,
    signals,
    confidence_adjustment: agreement_score * CONFIDENCE_ADJUSTMENT_SCALE,
  };
}

function normalize_value(value: string): string {
  return value.trim().toLocaleLowerCase();
}

function overlapping_values(left: string[], right: string[]): string[] {
  const right_values = new Set(right.map(normalize_value));

  return left
    .filter((value) => right_values.has(normalize_value(value)))
    .map((value) => value.trim());
}
