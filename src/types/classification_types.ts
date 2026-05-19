/**
 * Final page classification verdict.
 */
export interface Classification_Verdict {
  classification: 'article' | 'hub' | 'nav' | 'unknown';
  confidence: number;
  provenance: Provenance;
}

/**
 * Provenance for all classification stages and the aggregate decision.
 */
export interface Provenance {
  url: Stage_Result | null;
  content: Stage_Result | null;
  puppeteer: Stage_Result | null;
  aggregator: { decision: string; reason: string };
}

/**
 * Classification result from one stage.
 */
export interface Stage_Result {
  classification: string;
  confidence: number;
  reason: string;
  signals?: Record<string, unknown>;
}
