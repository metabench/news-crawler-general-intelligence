/**
 * Standard intelligence result wrapper.
 * ALL intelligence modules in the ecosystem return this shape.
 */
export interface Intelligence_Result<T> {
  /** Module identifier (e.g., 'places', 'document', 'url', 'general') */
  module: string;
  /** Processing time in ms */
  processing_time_ms: number;
  /** Module-specific results */
  results: T;
  /** Overall confidence (0-1) */
  confidence: number;
  /** Optional signal transparency */
  signals?: Signal_Contribution[];
}

/**
 * Weighted contribution from one named signal.
 */
export interface Signal_Contribution {
  name: string;
  value: number;
  weight: number;
  reason: string;
}
