import type { Classification_Verdict, Provenance, Stage_Result } from '../types/index.js';

const DEFAULT_HIGH_CONFIDENCE_THRESHOLD = 0.9;
const DEFAULT_CONTENT_OVERRIDE_MARGIN = 0.15;
const DEFAULT_STAGE_WEIGHTS = {
  url: 0.25,
  content: 0.45,
  puppeteer: 0.3,
} as const;
const DEFAULT_CLASSIFICATION_PRIORITY = ['unknown', 'nav', 'hub', 'article'] as const;
const PUPPETEER_OVERRIDE_CONFIDENCE = 0.7;
const UNANIMOUS_CONFIDENCE_BOOST = 0.05;
const MAX_CONFIDENCE = 0.99;

/**
 * Options controlling classification stage aggregation.
 */
export interface Aggregator_Options {
  high_confidence_threshold?: number;
  content_override_margin?: number;
  weights?: { url?: number; content?: number; puppeteer?: number };
  classification_priority?: string[];
}

type Stage_Name = 'url' | 'content' | 'puppeteer';

interface Named_Stage {
  stage_name: Stage_Name;
  result: Stage_Result;
}

/**
 * Aggregates URL, content, and browser classification stages.
 */
export class Stage_Aggregator {
  private readonly high_confidence_threshold: number;
  private readonly content_override_margin: number;
  private readonly weights: Record<Stage_Name, number>;
  private readonly classification_priority: string[];

  /**
   * Create a stage aggregator.
   *
   * @param options - Optional aggregation thresholds, weights, and priority.
   * @returns Configured stage aggregator.
   */
  constructor(options: Aggregator_Options = {}) {
    this.high_confidence_threshold = options.high_confidence_threshold ?? DEFAULT_HIGH_CONFIDENCE_THRESHOLD;
    this.content_override_margin = options.content_override_margin ?? DEFAULT_CONTENT_OVERRIDE_MARGIN;
    this.weights = {
      url: options.weights?.url ?? DEFAULT_STAGE_WEIGHTS.url,
      content: options.weights?.content ?? DEFAULT_STAGE_WEIGHTS.content,
      puppeteer: options.weights?.puppeteer ?? DEFAULT_STAGE_WEIGHTS.puppeteer,
    };
    this.classification_priority = options.classification_priority ?? [...DEFAULT_CLASSIFICATION_PRIORITY];
  }

  /**
   * Aggregate classification stage outputs into one verdict.
   *
   * @param url_result - URL-stage classification result.
   * @param content_result - Content-stage classification result.
   * @param puppeteer_result - Browser-stage classification result.
   * @returns Final classification verdict with provenance.
   */
  aggregate(
    url_result: Stage_Result | null,
    content_result: Stage_Result | null = null,
    puppeteer_result: Stage_Result | null = null,
  ): Classification_Verdict {
    const provenance_base: Provenance = {
      url: url_result,
      content: content_result,
      puppeteer: puppeteer_result,
      aggregator: { decision: 'pending', reason: 'Aggregation not yet decided' },
    };

    const valid_stages = this.collect_valid_stages(url_result, content_result, puppeteer_result);

    if (valid_stages.length === 0) {
      return this.create_verdict('unknown', 0.5, provenance_base, 'no_valid_stages', 'No non-unknown stage results were available');
    }

    if (valid_stages.length === 1) {
      const only_stage = valid_stages[0];

      return this.create_verdict(
        only_stage.result.classification,
        only_stage.result.confidence,
        provenance_base,
        'single_valid_stage',
        `Only ${only_stage.stage_name} produced a non-unknown result`,
      );
    }

    const high_confidence_stages = valid_stages.filter((stage) => (
      stage.result.confidence >= this.high_confidence_threshold
    ));

    if (high_confidence_stages.length === 1) {
      const high_stage = high_confidence_stages[0];

      return this.create_verdict(
        high_stage.result.classification,
        high_stage.result.confidence,
        provenance_base,
        'single_high_confidence_stage',
        `${high_stage.stage_name} exceeded the high-confidence threshold`,
      );
    }

    const first_classification = valid_stages[0].result.classification;
    const unanimous = valid_stages.every((stage) => stage.result.classification === first_classification);

    if (unanimous) {
      const average_confidence = valid_stages.reduce((sum, stage) => sum + stage.result.confidence, 0) / valid_stages.length;

      return this.create_verdict(
        first_classification,
        Math.min(MAX_CONFIDENCE, average_confidence + UNANIMOUS_CONFIDENCE_BOOST),
        provenance_base,
        'unanimous_agreement',
        'All valid stages agreed',
      );
    }

    const puppeteer_stage = valid_stages.find((stage) => stage.stage_name === 'puppeteer');

    if (puppeteer_stage !== undefined && puppeteer_stage.result.confidence >= PUPPETEER_OVERRIDE_CONFIDENCE) {
      return this.create_verdict(
        puppeteer_stage.result.classification,
        puppeteer_stage.result.confidence,
        provenance_base,
        'puppeteer_override',
        'Puppeteer stage was confident enough to override disagreement',
      );
    }

    const url_stage = valid_stages.find((stage) => stage.stage_name === 'url');
    const content_stage = valid_stages.find((stage) => stage.stage_name === 'content');

    if (
      url_stage !== undefined
      && content_stage !== undefined
      && content_stage.result.confidence - url_stage.result.confidence >= this.content_override_margin
    ) {
      return this.create_verdict(
        content_stage.result.classification,
        content_stage.result.confidence,
        provenance_base,
        'content_override',
        'Content confidence exceeded URL confidence by the configured margin',
      );
    }

    const weighted_result = this.weighted_vote(valid_stages);

    return this.create_verdict(
      weighted_result.classification,
      weighted_result.confidence,
      provenance_base,
      'weighted_vote',
      'Disagreement resolved by weighted voting and priority tie-breaking',
    );
  }

  private collect_valid_stages(
    url_result: Stage_Result | null,
    content_result: Stage_Result | null,
    puppeteer_result: Stage_Result | null,
  ): Named_Stage[] {
    const stages: Named_Stage[] = [];

    if (this.is_valid_stage(url_result)) {
      stages.push({ stage_name: 'url', result: url_result });
    }

    if (this.is_valid_stage(content_result)) {
      stages.push({ stage_name: 'content', result: content_result });
    }

    if (this.is_valid_stage(puppeteer_result)) {
      stages.push({ stage_name: 'puppeteer', result: puppeteer_result });
    }

    return stages;
  }

  private is_valid_stage(result: Stage_Result | null): result is Stage_Result {
    return result !== null
      && result.classification !== 'unknown'
      && result.classification.trim() !== ''
      && Number.isFinite(result.confidence);
  }

  private weighted_vote(valid_stages: Named_Stage[]): { classification: string; confidence: number } {
    const scores = new Map<string, number>();
    const confidences = new Map<string, number[]>();

    for (const stage of valid_stages) {
      const classification = stage.result.classification;
      const weighted_score = stage.result.confidence * this.weights[stage.stage_name];
      scores.set(classification, (scores.get(classification) ?? 0) + weighted_score);
      confidences.set(classification, [...(confidences.get(classification) ?? []), stage.result.confidence]);
    }

    const sorted = [...scores.entries()].sort((left, right) => {
      const score_difference = right[1] - left[1];

      if (score_difference !== 0) {
        return score_difference;
      }

      return this.priority_for(right[0]) - this.priority_for(left[0]);
    });

    const classification = sorted[0][0];
    const confidence_values = confidences.get(classification) ?? [0.5];
    const confidence = confidence_values.reduce((sum, value) => sum + value, 0) / confidence_values.length;

    return {
      classification,
      confidence: Math.min(MAX_CONFIDENCE, Math.max(0.5, confidence)),
    };
  }

  private priority_for(classification: string): number {
    const priority = this.classification_priority.indexOf(classification);

    return priority === -1 ? 0 : priority;
  }

  private create_verdict(
    classification: string,
    confidence: number,
    provenance_base: Provenance,
    decision: string,
    reason: string,
  ): Classification_Verdict {
    return {
      classification: this.normalize_classification(classification),
      confidence,
      provenance: {
        ...provenance_base,
        aggregator: { decision, reason },
      },
    };
  }

  private normalize_classification(classification: string): Classification_Verdict['classification'] {
    if (
      classification === 'article'
      || classification === 'hub'
      || classification === 'nav'
      || classification === 'unknown'
    ) {
      return classification;
    }

    return 'unknown';
  }
}
