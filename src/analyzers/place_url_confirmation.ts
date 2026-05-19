const CONFIRMED_PLACE_BOOST = 0.2;
const MAX_CONFIRMATION_SCORE = 1;

/**
 * Place extracted from either URL or body text.
 */
export interface Place_URL_Confirmation_Input {
  name: string;
  place_id?: number;
}

/**
 * URL/body place confirmation result.
 */
export interface Confirmation_Result {
  confirmed_places: Array<{
    name: string;
    place_id?: number;
    boost: number;
  }>;
  url_only: string[];
  body_only: string[];
  confirmation_score: number;
}

type Place_Input_Item = Place_URL_Confirmation_Input | string;

interface Normalized_Place {
  name: string;
  normalized_name: string;
  place_id?: number;
}

/**
 * Analyze whether URL place mentions are confirmed in body text.
 *
 * @param url_places - Place names found in URL analysis.
 * @param text_places - Place names found in body text analysis.
 * @returns URL/body confirmation result.
 */
export function analyze_place_url_confirmation(
  url_places: Place_Input_Item[],
  text_places: Place_Input_Item[],
): Confirmation_Result {
  const normalized_url_places = url_places.map(normalize_place);
  const normalized_text_places = text_places.map(normalize_place);
  const confirmed_places: Confirmation_Result['confirmed_places'] = [];
  const confirmed_url_names = new Set<string>();
  const confirmed_body_names = new Set<string>();

  for (const url_place of normalized_url_places) {
    const text_place = normalized_text_places.find((candidate) => places_match(url_place, candidate));

    if (text_place !== undefined) {
      confirmed_places.push({
        name: text_place.name,
        place_id: url_place.place_id ?? text_place.place_id,
        boost: CONFIRMED_PLACE_BOOST,
      });
      confirmed_url_names.add(url_place.name);
      confirmed_body_names.add(text_place.name);
    }
  }

  const url_only = normalized_url_places
    .filter((place) => !confirmed_url_names.has(place.name))
    .map((place) => place.name);
  const body_only = normalized_text_places
    .filter((place) => !confirmed_body_names.has(place.name))
    .map((place) => place.name);
  const confirmation_score = Math.min(MAX_CONFIRMATION_SCORE, confirmed_places.length * CONFIRMED_PLACE_BOOST);

  return {
    confirmed_places,
    url_only,
    body_only,
    confirmation_score,
  };
}

function normalize_place(place: Place_Input_Item): Normalized_Place {
  if (typeof place === 'string') {
    return {
      name: place,
      normalized_name: normalize_name(place),
    };
  }

  return {
    name: place.name,
    normalized_name: normalize_name(place.name),
    place_id: place.place_id,
  };
}

function normalize_name(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');
}

function places_match(left: Normalized_Place, right: Normalized_Place): boolean {
  if (left.normalized_name === right.normalized_name) {
    return true;
  }

  const left_parts = new Set(left.normalized_name.split(' '));
  const right_parts = right.normalized_name.split(' ');

  return right_parts.some((part) => left_parts.has(part));
}
