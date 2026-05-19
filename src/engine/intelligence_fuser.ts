import {
  analyze_document_type,
  analyze_entity_co_reference,
  analyze_place_coherence,
  analyze_place_url_confirmation,
  analyze_publisher_prior,
  analyze_url_content_agreement,
} from '../analyzers/index.js';
import type {
  Agreement_Signals,
  Document_Signals,
  Entity_Source,
  Place_Mention,
  Place_URL_Confirmation_Input,
} from '../analyzers/index.js';
import { Stage_Aggregator } from '../classifiers/index.js';
import { Fact_Registry, create_all_url_facts } from '../facts/index.js';
import {
  create_analysis_context,
} from '../types/index.js';
import type {
  Analysis_Context,
  Classification_Verdict,
  Cross_Cutting_Summary,
  Domain_Results,
  Fact_Result,
  Intelligence_Result,
  Page_Input,
  Page_Verdict,
  Place_Detection,
  Stage_Result,
} from '../types/index.js';

const DEFAULT_BUDGET_MS = 5000;
const DEFAULT_ANALYZERS = {
  place_coherence: true,
  url_content_agreement: true,
  place_url_confirmation: true,
  publisher_prior: true,
  document_type: true,
  entity_co_reference: true,
} as const;

/**
 * Analyzer enablement options.
 */
export interface Analyzer_Options {
  place_coherence?: boolean;
  url_content_agreement?: boolean;
  place_url_confirmation?: boolean;
  publisher_prior?: boolean;
  document_type?: boolean;
  entity_co_reference?: boolean;
}

/**
 * Options controlling the intelligence fuser engine.
 */
export interface Fuser_Options {
  analyzers?: Analyzer_Options;
  budget_ms?: number;
  stage_weights?: { url?: number; content?: number; puppeteer?: number };
}

/**
 * Cross-cutting page intelligence fuser.
 */
export class Intelligence_Fuser {
  private readonly analyzers: Required<Analyzer_Options>;
  private readonly budget_ms: number;
  private readonly stage_aggregator: Stage_Aggregator;

  /**
   * Create an intelligence fuser.
   *
   * @param options - Optional analyzer, budget, and stage weight settings.
   * @returns Configured intelligence fuser.
   */
  constructor(options: Fuser_Options = {}) {
    this.analyzers = {
      ...DEFAULT_ANALYZERS,
      ...(options.analyzers ?? {}),
    };
    this.budget_ms = options.budget_ms ?? DEFAULT_BUDGET_MS;
    this.stage_aggregator = new Stage_Aggregator({ weights: options.stage_weights });
    this.ensure_default_facts_registered();
  }

  /**
   * Analyze one page and produce a full page verdict.
   *
   * @param input - Page input data.
   * @param domain_results - Domain intelligence results to fuse.
   * @returns Page verdict with facts, analyzers, classification, and provenance.
   */
  analyze(input: Page_Input, domain_results: Domain_Results): Page_Verdict {
    const started_at = Date.now();
    const context = create_analysis_context(input.url, {
      title: input.title ?? null,
      html: input.html ?? null,
      text: input.text ?? null,
      domain_results,
    });

    context.timings.budget_ms = this.budget_ms;
    this.extract_facts(context);
    this.run_classification(context);
    this.run_cross_cutting_analyzers(context);

    if (context.classification === null) {
      context.classification = this.create_unknown_classification('No classification stages were available');
    }

    const processing_time_ms = Date.now() - started_at;
    context.timings.processing_time_ms = processing_time_ms;
    context.timings.remaining_budget_ms = this.budget_ms - processing_time_ms;

    if (processing_time_ms > this.budget_ms) {
      context.notes.push(`Budget exceeded by ${processing_time_ms - this.budget_ms}ms`);
    }

    return {
      module: 'general',
      url: context.url,
      title: context.title,
      classification: context.classification,
      confidence: context.classification.confidence,
      facts: facts_to_record(context.facts),
      cross_cutting: context.cross_cutting,
      places: this.build_consolidated_places(context),
      domain_results,
      timings: context.timings,
      notes: context.notes,
      processing_time_ms,
    };
  }

  /**
   * Run only cross-cutting fusion analyzers without fact extraction or classification cascade.
   *
   * @param domain_results - Domain intelligence results to fuse.
   * @returns Cross-cutting analyzer summary.
   */
  fuse(domain_results: Domain_Results): Cross_Cutting_Summary {
    const context = create_analysis_context(extract_url_from_domain_results(domain_results), {
      domain_results,
    });

    context.timings.budget_ms = this.budget_ms;
    this.run_cross_cutting_analyzers(context);

    return {
      ...context.cross_cutting,
      timings: context.timings,
      notes: context.notes,
    };
  }

  private ensure_default_facts_registered(): void {
    const registry = Fact_Registry.get_instance();

    for (const fact of create_all_url_facts()) {
      const metadata = fact.get_metadata();

      if (!registry.has(metadata.name)) {
        registry.register(fact);
      }
    }
  }

  private extract_facts(context: Analysis_Context): void {
    const started_at = Date.now();
    const registry = Fact_Registry.get_instance();
    const available_data = { url: context.url, title: context.title, html: context.html, text: context.text };

    for (const fact of registry.get_runnable_facts(available_data)) {
      const result = fact.extract(available_data);
      context.facts.set(result.name, result);
    }

    context.timings.fact_extraction_ms = Date.now() - started_at;
    context.notes.push(`Extracted ${context.facts.size} facts`);
  }

  private run_classification(context: Analysis_Context): void {
    const started_at = Date.now();
    const url_stage = extract_stage_result(context.domain_results.url, 'url');
    const content_stage = extract_stage_result(context.domain_results.document, 'content');
    const puppeteer_stage = extract_puppeteer_stage_result(context.domain_results.document);

    if (url_stage === null && content_stage === null && puppeteer_stage === null) {
      context.classification = this.create_unknown_classification('No classification stages were available');
      context.timings.classification_ms = Date.now() - started_at;
      context.notes.push('Classification cascade used unknown fallback');
      return;
    }

    context.classification = this.stage_aggregator.aggregate(url_stage, content_stage, puppeteer_stage);
    context.timings.classification_ms = Date.now() - started_at;
    context.notes.push(`Classification decided by ${context.classification.provenance.aggregator.decision}`);
  }

  private run_cross_cutting_analyzers(context: Analysis_Context): void {
    if (this.analyzers.place_coherence) {
      this.run_place_coherence(context);
    } else {
      context.notes.push('Skipped place_coherence analyzer');
    }

    if (this.analyzers.place_url_confirmation) {
      this.run_place_url_confirmation(context);
    } else {
      context.notes.push('Skipped place_url_confirmation analyzer');
    }

    if (this.analyzers.url_content_agreement) {
      this.run_url_content_agreement(context);
    } else {
      context.notes.push('Skipped url_content_agreement analyzer');
    }

    if (this.analyzers.publisher_prior) {
      this.run_publisher_prior(context);
    } else {
      context.notes.push('Skipped publisher_prior analyzer');
    }

    if (this.analyzers.document_type) {
      this.run_document_type(context);
    } else {
      context.notes.push('Skipped document_type analyzer');
    }

    if (this.analyzers.entity_co_reference) {
      this.run_entity_co_reference(context);
    } else {
      context.notes.push('Skipped entity_co_reference analyzer');
    }
  }

  private run_place_coherence(context: Analysis_Context): void {
    const started_at = Date.now();
    const mentions = extract_place_mentions(context.domain_results.places);
    const result = analyze_place_coherence(mentions);

    context.cross_cutting.place_coherence = result;
    context.timings.place_coherence_ms = Date.now() - started_at;
    context.notes.push(result.applied ? 'Applied place_coherence analyzer' : 'Place coherence had too few mentions');
  }

  private run_place_url_confirmation(context: Analysis_Context): void {
    const started_at = Date.now();
    const url_places = extract_place_inputs(context.domain_results.url, ['url_places', 'places', 'place_names']);
    const text_places = extract_place_inputs(context.domain_results.places, ['text_places', 'places', 'mentions']);
    const result = analyze_place_url_confirmation(url_places, text_places);

    context.cross_cutting.place_url_confirmation = result;
    context.timings.place_url_confirmation_ms = Date.now() - started_at;
    context.notes.push(`Confirmed ${result.confirmed_places.length} URL/body places`);
  }

  private run_url_content_agreement(context: Analysis_Context): void {
    const started_at = Date.now();
    const url_signals = extract_agreement_signals(context.domain_results.url);
    const content_signals = extract_agreement_signals(context.domain_results.document);
    const result = analyze_url_content_agreement(url_signals, content_signals);

    context.cross_cutting.url_content_agreement = result;
    context.timings.url_content_agreement_ms = Date.now() - started_at;
    context.notes.push(`URL/content agreement score ${result.agreement_score}`);
  }

  private run_publisher_prior(context: Analysis_Context): void {
    const started_at = Date.now();
    const domain = extract_domain_from_url(context.url);
    const result = analyze_publisher_prior(domain);

    context.cross_cutting.publisher_prior = result;
    context.timings.publisher_prior_ms = Date.now() - started_at;
    context.notes.push(result.is_known ? `Known publisher prior for ${result.domain}` : `Unknown publisher prior for ${result.domain}`);
  }

  private run_document_type(context: Analysis_Context): void {
    const started_at = Date.now();
    const result = analyze_document_type(extract_document_signals(context));

    context.cross_cutting.document_type = result;
    context.timings.document_type_ms = Date.now() - started_at;
    context.notes.push(`Document type analyzer returned ${result.type}`);

    if (context.classification?.classification === 'unknown' && result.type !== 'unknown') {
      context.classification = {
        classification: result.type,
        confidence: result.confidence,
        provenance: {
          url: null,
          content: {
            classification: result.type,
            confidence: result.confidence,
            reason: result.reasoning,
            signals: { signals_used: result.signals_used },
          },
          puppeteer: null,
          aggregator: {
            decision: 'document_type_fallback',
            reason: 'Document type analyzer supplied classification fallback',
          },
        },
      };
    }
  }

  private run_entity_co_reference(context: Analysis_Context): void {
    const started_at = Date.now();
    const entities_by_source = extract_entities_by_source(context);
    const result = analyze_entity_co_reference(entities_by_source);

    context.cross_cutting.entity_co_reference = result;
    context.timings.entity_co_reference_ms = Date.now() - started_at;
    context.notes.push(`Entity co-reference found ${result.shared_entities.length} shared entities`);
  }

  private build_consolidated_places(context: Analysis_Context): Place_Detection[] {
    const detections = new Map<string, Place_Detection>();
    const body_places = extract_place_inputs(context.domain_results.places, ['text_places', 'places', 'mentions', 'place_mentions']);
    const url_places = extract_place_inputs(context.domain_results.url, ['url_places', 'places', 'place_names']);
    const confirmation_result = context.cross_cutting.place_url_confirmation;

    for (const place of body_places) {
      add_place_detection(detections, place, 'body', false);
    }

    for (const place of url_places) {
      add_place_detection(detections, place, 'url', false);
    }

    if (confirmation_result !== null) {
      for (const confirmed_place of confirmation_result.confirmed_places) {
        add_place_detection(detections, confirmed_place, 'url', true);
        add_place_detection(detections, confirmed_place, 'body', true);
      }
    }

    return [...detections.values()].map((detection) => ({
      ...detection,
      sources: sort_place_sources(detection.sources),
    }));
  }

  private create_unknown_classification(reason: string): Classification_Verdict {
    return {
      classification: 'unknown',
      confidence: 0.5,
      provenance: {
        url: null,
        content: null,
        puppeteer: null,
        aggregator: {
          decision: 'unknown_fallback',
          reason,
        },
      },
    };
  }
}

function facts_to_record(facts: Map<string, Fact_Result>): Record<string, Fact_Result> {
  return Object.fromEntries(facts.entries());
}

function add_place_detection(
  detections: Map<string, Place_Detection>,
  place: Place_URL_Confirmation_Input,
  source: Place_Detection['sources'][number],
  confirmed: boolean,
): void {
  const normalized_name = normalize_place_detection_name(place.name);

  if (normalized_name === '') {
    return;
  }

  const existing_detection = detections.get(normalized_name);

  if (existing_detection === undefined) {
    detections.set(normalized_name, {
      name: place.name,
      sources: [source],
      place_id: place.place_id,
      confirmed,
    });
    return;
  }

  if (!existing_detection.sources.includes(source)) {
    existing_detection.sources.push(source);
  }

  if (existing_detection.place_id === undefined && place.place_id !== undefined) {
    existing_detection.place_id = place.place_id;
  }

  existing_detection.confirmed = existing_detection.confirmed || confirmed;
}

function normalize_place_detection_name(name: string): string {
  return name.trim().toLocaleLowerCase().replace(/[-_]+/g, ' ').replace(/\s+/g, ' ');
}

function sort_place_sources(sources: Place_Detection['sources']): Place_Detection['sources'] {
  const source_priority: Record<Place_Detection['sources'][number], number> = {
    url: 0,
    title: 1,
    body: 2,
  };

  return [...sources].sort((left, right) => source_priority[left] - source_priority[right]);
}

function extract_stage_result(
  intelligence_result: Intelligence_Result<unknown> | null,
  default_reason: string,
): Stage_Result | null {
  if (intelligence_result === null) {
    return null;
  }

  const result_record = as_record(intelligence_result.results);

  if (result_record === null) {
    return null;
  }

  const stage_candidate = as_record(result_record.stage)
    ?? as_record(result_record.classification_stage)
    ?? result_record;

  return stage_from_record(stage_candidate, intelligence_result.confidence, default_reason);
}

function extract_puppeteer_stage_result(
  intelligence_result: Intelligence_Result<unknown> | null,
): Stage_Result | null {
  if (intelligence_result === null) {
    return null;
  }

  const result_record = as_record(intelligence_result.results);

  if (result_record === null) {
    return null;
  }

  const puppeteer_record = as_record(result_record.puppeteer)
    ?? as_record(result_record.puppeteer_stage)
    ?? as_record(result_record.browser_stage);

  if (puppeteer_record === null) {
    return null;
  }

  return stage_from_record(puppeteer_record, intelligence_result.confidence, 'puppeteer');
}

function stage_from_record(
  record: Record<string, unknown>,
  fallback_confidence: number,
  default_reason: string,
): Stage_Result | null {
  const classification = read_string(record, ['classification', 'type', 'verdict']);

  if (classification === null) {
    return null;
  }

  return {
    classification,
    confidence: read_number(record, ['confidence', 'score']) ?? fallback_confidence,
    reason: read_string(record, ['reason', 'reasoning']) ?? default_reason,
    signals: as_record(record.signals) ?? undefined,
  };
}

function extract_place_mentions(
  intelligence_result: Intelligence_Result<unknown> | null,
): Place_Mention[] {
  const records = extract_array_records(intelligence_result, ['mentions', 'places', 'place_mentions']);
  const mentions: Place_Mention[] = [];

  for (const record of records) {
    const name = read_string(record, ['name', 'place_name']);
    const latitude = read_number(record, ['latitude', 'lat']);
    const longitude = read_number(record, ['longitude', 'lon', 'lng']);

    if (name !== null && latitude !== null && longitude !== null) {
      mentions.push({
        name,
        place_id: read_number(record, ['place_id']) ?? undefined,
        latitude,
        longitude,
      });
    }
  }

  return mentions;
}

function extract_place_inputs(
  intelligence_result: Intelligence_Result<unknown> | null,
  keys: string[],
): Place_URL_Confirmation_Input[] {
  const result_record = as_record(intelligence_result?.results);

  if (result_record === null) {
    return [];
  }

  for (const key of keys) {
    const value = result_record[key];

    if (Array.isArray(value)) {
      return value
        .map((item) => place_input_from_unknown(item))
        .filter((item): item is Place_URL_Confirmation_Input => item !== null);
    }
  }

  return [];
}

function place_input_from_unknown(value: unknown): Place_URL_Confirmation_Input | null {
  if (typeof value === 'string') {
    return { name: value };
  }

  const record = as_record(value);

  if (record === null) {
    return null;
  }

  const name = read_string(record, ['name', 'place_name']);

  if (name === null) {
    return null;
  }

  return {
    name,
    place_id: read_number(record, ['place_id']) ?? undefined,
  };
}

function extract_agreement_signals(
  intelligence_result: Intelligence_Result<unknown> | null,
): Agreement_Signals {
  const result_record = as_record(intelligence_result?.results);

  if (result_record === null) {
    return {};
  }

  return {
    classification: read_string(result_record, ['classification', 'type', 'verdict']) ?? undefined,
    topics: read_string_array(result_record, ['topics', 'keywords', 'tags']),
    places: read_string_array(result_record, ['places', 'place_names', 'url_places', 'text_places']),
  };
}

function extract_document_signals(context: Analysis_Context): Document_Signals {
  const document_record = as_record(context.domain_results.document?.results);

  return {
    word_count: read_number(document_record, ['word_count', 'words']) ?? undefined,
    link_count: read_number(document_record, ['link_count', 'links']) ?? undefined,
    nav_link_count: read_number(document_record, ['nav_link_count', 'navigation_link_count']) ?? undefined,
    has_article_schema: read_boolean(document_record, ['has_article_schema', 'article_schema']),
    has_date_in_url: context.facts.get('has_date_segment')?.value,
    has_slug_in_url: context.facts.get('has_slug_pattern')?.value,
    is_homepage: context.facts.get('is_homepage')?.value,
  };
}

function extract_entities_by_source(context: Analysis_Context): Entity_Source[] {
  const entities_by_source: Entity_Source[] = [];
  const url_entities = extract_entity_records(context.domain_results.url, ['entities', 'url_entities']);
  const document_entities = extract_entity_records(context.domain_results.document, ['entities', 'body_entities']);
  const title_entities = extract_entity_records(context.domain_results.document, ['title_entities']);

  if (url_entities.length > 0) {
    entities_by_source.push({ source: 'url', entities: url_entities });
  }

  if (title_entities.length > 0) {
    entities_by_source.push({ source: 'title', entities: title_entities });
  }

  if (document_entities.length > 0) {
    entities_by_source.push({ source: 'body', entities: document_entities });
  }

  return entities_by_source;
}

function extract_entity_records(
  intelligence_result: Intelligence_Result<unknown> | null,
  keys: string[],
): Entity_Source['entities'] {
  const records = extract_array_records(intelligence_result, keys);

  return records
    .map((record) => {
      const name = read_string(record, ['name', 'entity']);
      const type = read_string(record, ['type', 'entity_type']);

      if (name === null || !is_entity_type(type)) {
        return null;
      }

      return { name, type };
    })
    .filter((entity): entity is Entity_Source['entities'][number] => entity !== null);
}

function extract_array_records(
  intelligence_result: Intelligence_Result<unknown> | null,
  keys: string[],
): Record<string, unknown>[] {
  const result_record = as_record(intelligence_result?.results);

  if (result_record === null) {
    return [];
  }

  for (const key of keys) {
    const value = result_record[key];

    if (Array.isArray(value)) {
      return value
        .map(as_record)
        .filter((record): record is Record<string, unknown> => record !== null);
    }
  }

  return [];
}

function extract_url_from_domain_results(domain_results: Domain_Results): string {
  const url_record = as_record(domain_results.url?.results);
  const document_record = as_record(domain_results.document?.results);

  return read_string(url_record, ['url'])
    ?? read_string(document_record, ['url'])
    ?? '';
}

function extract_domain_from_url(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

function as_record(value: unknown): Record<string, unknown> | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return null;
}

function read_string(record: Record<string, unknown> | null, keys: string[]): string | null {
  if (record === null) {
    return null;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'string' && value.trim() !== '') {
      return value;
    }
  }

  return null;
}

function read_number(record: Record<string, unknown> | null, keys: string[]): number | null {
  if (record === null) {
    return null;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'number' && Number.isFinite(value)) {
      return value;
    }
  }

  return null;
}

function read_boolean(record: Record<string, unknown> | null, keys: string[]): boolean | undefined {
  if (record === null) {
    return undefined;
  }

  for (const key of keys) {
    const value = record[key];

    if (typeof value === 'boolean') {
      return value;
    }
  }

  return undefined;
}

function read_string_array(record: Record<string, unknown> | null, keys: string[]): string[] | undefined {
  if (record === null) {
    return undefined;
  }

  for (const key of keys) {
    const value = record[key];

    if (Array.isArray(value)) {
      const strings = value.filter((item): item is string => typeof item === 'string');

      if (strings.length > 0) {
        return strings;
      }
    }
  }

  return undefined;
}

function is_entity_type(value: string | null): value is Entity_Source['entities'][number]['type'] {
  return value === 'place' || value === 'organization' || value === 'person' || value === 'topic';
}
