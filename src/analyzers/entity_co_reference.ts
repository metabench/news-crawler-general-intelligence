/**
 * Entities extracted from one source.
 */
export interface Entity_Source {
  source: 'url' | 'title' | 'body';
  entities: Array<{ name: string; type: 'place' | 'organization' | 'person' | 'topic' }>;
}

/**
 * Entity co-reference analyzer result.
 */
export interface Co_Reference_Result {
  shared_entities: Array<{
    entity: string;
    entity_type: string;
    found_in: string[];
    confirmation_score: number;
  }>;
  density: number;
}

interface Entity_Record {
  display_name: string;
  entity_type: string;
  sources: Set<string>;
}

/**
 * Analyze entities shared across URL, title, and body sources.
 *
 * @param entities_by_source - Entities grouped by source.
 * @returns Co-reference result.
 */
export function analyze_entity_co_reference(entities_by_source: Entity_Source[]): Co_Reference_Result {
  const records = new Map<string, Entity_Record>();

  for (const source_group of entities_by_source) {
    for (const entity of source_group.entities) {
      const normalized_name = normalize_entity_name(entity.name);

      if (normalized_name === '') {
        continue;
      }

      const existing_record = records.get(normalized_name);

      if (existing_record === undefined) {
        records.set(normalized_name, {
          display_name: entity.name.trim(),
          entity_type: entity.type,
          sources: new Set([source_group.source]),
        });
      } else {
        existing_record.sources.add(source_group.source);
      }
    }
  }

  const shared_entities = [...records.values()]
    .filter((record) => record.sources.size >= 2)
    .map((record) => ({
      entity: record.display_name,
      entity_type: record.entity_type,
      found_in: [...record.sources].sort(),
      confirmation_score: record.sources.size >= 3 ? 1 : 0.6,
    }));
  const density = records.size === 0 ? 0 : shared_entities.length / records.size;

  return {
    shared_entities,
    density,
  };
}

function normalize_entity_name(name: string): string {
  return name.trim().toLocaleLowerCase().replace(/\s+/g, ' ');
}
