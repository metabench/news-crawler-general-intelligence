/**
 * Extracted boolean fact with evidence and provenance.
 */
export interface Fact_Result {
  name: string;
  value: boolean;
  evidence: Record<string, unknown>;
  extracted_at: string;
  version: number;
}

/**
 * Static metadata for a fact extractor.
 */
export interface Fact_Metadata {
  name: string;
  description: string;
  category: 'url' | 'document' | 'schema' | 'meta' | 'response' | 'page';
  requires: string[];
  version: number;
}
