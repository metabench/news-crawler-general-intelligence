import { Fact_Base } from './fact_base.js';
import type { Fact_Metadata } from '../types/index.js';

/**
 * Singleton registry of fact extractors.
 */
export class Fact_Registry {
  private static instance: Fact_Registry | null = null;
  private readonly facts: Map<string, Fact_Base>;

  private constructor() {
    this.facts = new Map<string, Fact_Base>();
  }

  /**
   * Return the shared fact registry instance.
   *
   * @returns Singleton fact registry.
   */
  static get_instance(): Fact_Registry {
    if (Fact_Registry.instance === null) {
      Fact_Registry.instance = new Fact_Registry();
    }

    return Fact_Registry.instance;
  }

  /**
   * Reset the shared registry for tests.
   *
   * @returns Nothing.
   */
  static reset(): void {
    Fact_Registry.instance = new Fact_Registry();
  }

  /**
   * Register one fact extractor.
   *
   * @param fact - Fact extractor to register.
   * @returns Nothing.
   */
  register(fact: Fact_Base): void {
    const metadata = fact.get_metadata();

    if (this.facts.has(metadata.name)) {
      throw new Error(`Fact already registered: ${metadata.name}`);
    }

    this.facts.set(metadata.name, fact);
  }

  /**
   * Get a fact extractor by name.
   *
   * @param name - Fact name.
   * @returns Matching fact extractor or undefined.
   */
  get(name: string): Fact_Base | undefined {
    return this.facts.get(name);
  }

  /**
   * Check whether a fact exists.
   *
   * @param name - Fact name.
   * @returns True when registered.
   */
  has(name: string): boolean {
    return this.facts.has(name);
  }

  /**
   * Return all facts in a category.
   *
   * @param category - Category name to filter by.
   * @returns Matching facts.
   */
  get_by_category(category: string): Fact_Base[] {
    return [...this.facts.values()].filter((fact) => fact.get_metadata().category === category);
  }

  /**
   * Return all registered facts.
   *
   * @returns Registered facts.
   */
  get_all(): Fact_Base[] {
    return [...this.facts.values()];
  }

  /**
   * Return all facts whose requirements are satisfied.
   *
   * @param available_data - Data available to extractors.
   * @returns Runnable fact extractors.
   */
  get_runnable_facts(available_data: Record<string, unknown>): Fact_Base[] {
    return this.get_all().filter((fact) => fact.can_extract(available_data));
  }

  /**
   * Return metadata for all registered facts.
   *
   * @returns Fact metadata list.
   */
  get_all_metadata(): Fact_Metadata[] {
    return this.get_all().map((fact) => fact.get_metadata());
  }

  /**
   * Return the count of registered facts.
   *
   * @returns Registry size.
   */
  get size(): number {
    return this.facts.size;
  }
}
