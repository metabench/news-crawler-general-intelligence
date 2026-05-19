import type { Document_Type_Result } from '../analyzers/document_type_signals.js';
import type { Co_Reference_Result } from '../analyzers/entity_co_reference.js';
import type { Place_Coherence_Result } from '../analyzers/place_coherence.js';
import type { Confirmation_Result } from '../analyzers/place_url_confirmation.js';
import type { Publisher_Prior_Result } from '../analyzers/publisher_prior.js';
import type { Agreement_Result } from '../analyzers/url_content_agreement.js';
import type { Classification_Verdict } from './classification_types.js';
import type { Fact_Result } from './fact_types.js';
import type { Intelligence_Result } from './intelligence_result.js';

/**
 * Nullable cross-cutting analyzer result slots for one page analysis.
 */
export interface Cross_Cutting_Analysis {
  place_coherence: Place_Coherence_Result | null;
  url_content_agreement: Agreement_Result | null;
  place_url_confirmation: Confirmation_Result | null;
  publisher_prior: Publisher_Prior_Result | null;
  document_type: Document_Type_Result | null;
  entity_co_reference: Co_Reference_Result | null;
}

/**
 * Optional seed data for an analysis context.
 */
export interface Analysis_Context_Options {
  title?: string | null;
  html?: string | null;
  text?: string | null;
  domain_results?: {
    places?: Intelligence_Result<unknown> | null;
    document?: Intelligence_Result<unknown> | null;
    url?: Intelligence_Result<unknown> | null;
  };
  notes?: string[];
}

/**
 * Mutable working state for a single page analysis.
 */
export interface Analysis_Context {
  url: string;
  title: string | null;
  html: string | null;
  text: string | null;
  facts: Map<string, Fact_Result>;
  domain_results: {
    places: Intelligence_Result<unknown> | null;
    document: Intelligence_Result<unknown> | null;
    url: Intelligence_Result<unknown> | null;
  };
  classification: Classification_Verdict | null;
  cross_cutting: Cross_Cutting_Analysis;
  timings: Record<string, number>;
  notes: string[];
}

/**
 * Create a mutable analysis context for one URL.
 *
 * @param url - URL being analyzed.
 * @param options - Optional initial page and domain data.
 * @returns Initialized analysis context.
 */
export function create_analysis_context(
  url: string,
  options: Analysis_Context_Options = {},
): Analysis_Context {
  return {
    url,
    title: options.title ?? null,
    html: options.html ?? null,
    text: options.text ?? null,
    facts: new Map<string, Fact_Result>(),
    domain_results: {
      places: options.domain_results?.places ?? null,
      document: options.domain_results?.document ?? null,
      url: options.domain_results?.url ?? null,
    },
    classification: null,
    cross_cutting: {
      place_coherence: null,
      url_content_agreement: null,
      place_url_confirmation: null,
      publisher_prior: null,
      document_type: null,
      entity_co_reference: null,
    },
    timings: {},
    notes: [...(options.notes ?? [])],
  };
}
