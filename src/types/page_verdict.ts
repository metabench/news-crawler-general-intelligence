import type { Classification_Verdict } from './classification_types.js';
import type { Cross_Cutting_Analysis } from './analysis_context.js';
import type { Fact_Result } from './fact_types.js';
import type { Intelligence_Result } from './intelligence_result.js';

/**
 * Input page data available to the general intelligence layer.
 */
export interface Page_Input {
  url: string;
  title?: string | null;
  html?: string | null;
  text?: string | null;
}

/**
 * Domain intelligence results consumed by the fuser.
 */
export interface Domain_Results {
  places: Intelligence_Result<unknown> | null;
  document: Intelligence_Result<unknown> | null;
  url: Intelligence_Result<unknown> | null;
}

/**
 * Cross-cutting analyzer output bundle.
 */
export interface Cross_Cutting_Summary extends Cross_Cutting_Analysis {
  timings: Record<string, number>;
  notes: string[];
}

/**
 * A consolidated place detection from any source.
 */
export interface Place_Detection {
  /** Place name */
  name: string;
  /** Where this place was detected */
  sources: ('url' | 'title' | 'body')[];
  /** Place ID from gazetteer (if available) */
  place_id?: number;
  /** Whether this place was confirmed across URL and body */
  confirmed: boolean;
}

/**
 * Full page verdict produced by the general intelligence layer.
 */
export interface Page_Verdict {
  module: 'general';
  url: string;
  title: string | null;
  classification: Classification_Verdict;
  confidence: number;
  facts: Record<string, Fact_Result>;
  cross_cutting: Cross_Cutting_Analysis;
  places: Place_Detection[];
  domain_results: Domain_Results;
  timings: Record<string, number>;
  notes: string[];
  processing_time_ms: number;
}
