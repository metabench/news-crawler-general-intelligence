import type { Fact_Metadata, Fact_Result } from '../types/index.js';

/**
 * Options required to construct a fact extractor.
 */
export interface Fact_Base_Options {
  name: string;
  description: string;
  category: Fact_Metadata['category'];
  requires: string[];
  version: number;
}

const REQUIRED_FACT_FIELDS = ['name', 'description', 'category', 'requires', 'version'] as const;

/**
 * Abstract base class for boolean fact extractors.
 */
export abstract class Fact_Base {
  protected readonly name: string;
  protected readonly description: string;
  protected readonly category: Fact_Metadata['category'];
  protected readonly requires: string[];
  protected readonly version: number;

  /**
   * Create a fact extractor with validated metadata.
   *
   * @param options - Fact extractor metadata.
   * @returns A configured fact extractor instance.
   */
  constructor(options: Fact_Base_Options) {
    if (new.target === Fact_Base) {
      throw new Error('Fact_Base is abstract and cannot be instantiated directly');
    }

    for (const field of REQUIRED_FACT_FIELDS) {
      if (options[field] === undefined || options[field] === null) {
        throw new Error(`Missing required fact metadata field: ${field}`);
      }
    }

    if (options.name.trim() === '') {
      throw new Error('Fact name is required');
    }

    if (options.description.trim() === '') {
      throw new Error('Fact description is required');
    }

    if (options.category.trim() === '') {
      throw new Error('Fact category is required');
    }

    if (!Array.isArray(options.requires)) {
      throw new Error('Fact requires must be an array');
    }

    if (!Number.isInteger(options.version) || options.version < 1) {
      throw new Error('Fact version must be a positive integer');
    }

    this.name = options.name;
    this.description = options.description;
    this.category = options.category;
    this.requires = [...options.requires];
    this.version = options.version;
  }

  /**
   * Extract a fact from input data.
   *
   * @param input - Available page or domain data.
   * @returns Extracted fact result.
   */
  abstract extract(input: Record<string, unknown>): Fact_Result;

  /**
   * Create a normalized fact result for this extractor.
   *
   * @param value - Boolean fact value.
   * @param evidence - Evidence details supporting the value.
   * @returns Standard fact result.
   */
  create_fact(value: boolean, evidence: Record<string, unknown> = {}): Fact_Result {
    return {
      name: this.name,
      value,
      evidence,
      extracted_at: new Date().toISOString(),
      version: this.version,
    };
  }

  /**
   * Return static metadata for this extractor.
   *
   * @returns Fact metadata.
   */
  get_metadata(): Fact_Metadata {
    return {
      name: this.name,
      description: this.description,
      category: this.category,
      requires: [...this.requires],
      version: this.version,
    };
  }

  /**
   * Check whether all required input keys are available.
   *
   * @param available_data - Data keys available for extraction.
   * @returns True when this fact can run.
   */
  can_extract(available_data: Record<string, unknown>): boolean {
    return this.requires.every((required_key) => available_data[required_key] !== undefined);
  }
}
