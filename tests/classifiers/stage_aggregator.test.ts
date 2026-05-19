import { Stage_Aggregator } from '../../src/classifiers/index.js';
import type { Stage_Result } from '../../src/types/index.js';

function stage(classification: string, confidence: number, reason = 'test'): Stage_Result {
  return { classification, confidence, reason };
}

describe('Stage_Aggregator', () => {
  it('returns unknown when no valid stages exist', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('unknown', 0.9));

    expect(verdict.classification).toBe('unknown');
    expect(verdict.confidence).toBe(0.5);
    expect(verdict.provenance.aggregator.decision).toBe('no_valid_stages');
  });

  it('single URL stage returns directly', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('article', 0.77));

    expect(verdict.classification).toBe('article');
    expect(verdict.confidence).toBe(0.77);
    expect(verdict.provenance.aggregator.decision).toBe('single_valid_stage');
  });

  it('single content stage returns directly', () => {
    const verdict = new Stage_Aggregator().aggregate(null, stage('hub', 0.72));

    expect(verdict.classification).toBe('hub');
    expect(verdict.confidence).toBe(0.72);
  });

  it('two agreeing stages use unanimous confidence boost', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('article', 0.7), stage('article', 0.8));

    expect(verdict.classification).toBe('article');
    expect(verdict.confidence).toBeCloseTo(0.8);
    expect(verdict.provenance.aggregator.decision).toBe('unanimous_agreement');
  });

  it('URL and content disagreement can use content override', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('hub', 0.68), stage('article', 0.84));

    expect(verdict.classification).toBe('article');
    expect(verdict.provenance.aggregator.decision).toBe('content_override');
  });

  it('uses puppeteer override when confident', () => {
    const verdict = new Stage_Aggregator().aggregate(
      stage('hub', 0.68),
      stage('article', 0.69),
      stage('nav', 0.75),
    );

    expect(verdict.classification).toBe('nav');
    expect(verdict.provenance.aggregator.decision).toBe('puppeteer_override');
  });

  it('uses weighted voting when no override applies', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('article', 0.7), stage('hub', 0.7));

    expect(verdict.classification).toBe('hub');
    expect(verdict.provenance.aggregator.decision).toBe('weighted_vote');
  });

  it('tie-breaking uses classification priority', () => {
    const aggregator = new Stage_Aggregator({
      weights: { url: 0.5, content: 0.5 },
      classification_priority: ['unknown', 'article', 'hub', 'nav'],
    });
    const verdict = aggregator.aggregate(stage('article', 0.8), stage('hub', 0.8));

    expect(verdict.classification).toBe('hub');
  });

  it('provenance tracks all stages', () => {
    const url_stage = stage('article', 0.7);
    const content_stage = stage('hub', 0.7);
    const puppeteer_stage = stage('unknown', 0.5);
    const verdict = new Stage_Aggregator().aggregate(url_stage, content_stage, puppeteer_stage);

    expect(verdict.provenance.url).toBe(url_stage);
    expect(verdict.provenance.content).toBe(content_stage);
    expect(verdict.provenance.puppeteer).toBe(puppeteer_stage);
    expect(verdict.provenance.aggregator.reason).toContain('weighted');
  });

  it('custom weights change outcome', () => {
    const aggregator = new Stage_Aggregator({ weights: { url: 0.9, content: 0.1 } });
    const verdict = aggregator.aggregate(stage('article', 0.8), stage('hub', 0.8));

    expect(verdict.classification).toBe('article');
  });

  it('custom high threshold changes behavior', () => {
    const aggregator = new Stage_Aggregator({ high_confidence_threshold: 0.95 });
    const verdict = aggregator.aggregate(stage('article', 0.91), stage('hub', 0.6));

    expect(verdict.classification).toBe('hub');
    expect(verdict.provenance.aggregator.decision).toBe('weighted_vote');
  });

  it('custom content override margin changes behavior', () => {
    const aggregator = new Stage_Aggregator({ content_override_margin: 0.3 });
    const verdict = aggregator.aggregate(stage('article', 0.7), stage('hub', 0.86));

    expect(verdict.classification).toBe('hub');
    expect(verdict.provenance.aggregator.decision).toBe('weighted_vote');
  });

  it('all null inputs return unknown', () => {
    const verdict = new Stage_Aggregator().aggregate(null, null, null);

    expect(verdict.classification).toBe('unknown');
    expect(verdict.confidence).toBe(0.5);
  });

  it('single high-confidence stage wins disagreement', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('article', 0.91), stage('hub', 0.7));

    expect(verdict.classification).toBe('article');
    expect(verdict.provenance.aggregator.decision).toBe('single_high_confidence_stage');
  });

  it('multiple high-confidence stages do not use single high-confidence rule', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('article', 0.91), stage('hub', 0.92));

    expect(verdict.provenance.aggregator.decision).not.toBe('single_high_confidence_stage');
  });

  it('unknown stages are ignored when another stage is valid', () => {
    const verdict = new Stage_Aggregator().aggregate(stage('unknown', 0.99), stage('article', 0.66));

    expect(verdict.classification).toBe('article');
    expect(verdict.provenance.aggregator.decision).toBe('single_valid_stage');
  });
});
