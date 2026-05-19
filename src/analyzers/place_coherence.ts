const EARTH_RADIUS_KM = 6371;
const SAME_CITY_KM = 50;
const SAME_REGION_KM = 200;
const SAME_COUNTRY_KM = 1000;
const NEARBY_KM = 3000;

/**
 * Place mention with coordinates.
 */
export interface Place_Mention {
  name: string;
  place_id?: number;
  latitude: number;
  longitude: number;
}

/**
 * Options for place coherence analysis.
 */
export interface Place_Coherence_Options {
  coherence_weight?: number;
  min_mentions?: number;
}

/**
 * Place coherence analysis result.
 */
export interface Place_Coherence_Result {
  applied: boolean;
  mention_count: number;
  average_coherence: number;
  pairs: Array<{
    place_a: string;
    place_b: string;
    distance_km: number;
    coherence: number;
  }>;
}

const DEFAULT_PLACE_COHERENCE_OPTIONS = {
  coherence_weight: 0.15,
  min_mentions: 2,
} as const;

/**
 * Calculate haversine distance between two coordinate pairs.
 *
 * @param lat_1 - First latitude in degrees.
 * @param lon_1 - First longitude in degrees.
 * @param lat_2 - Second latitude in degrees.
 * @param lon_2 - Second longitude in degrees.
 * @returns Distance in kilometers.
 */
export function haversine_distance(
  lat_1: number,
  lon_1: number,
  lat_2: number,
  lon_2: number,
): number {
  const delta_lat = degrees_to_radians(lat_2 - lat_1);
  const delta_lon = degrees_to_radians(lon_2 - lon_1);
  const rad_lat_1 = degrees_to_radians(lat_1);
  const rad_lat_2 = degrees_to_radians(lat_2);
  const a = Math.sin(delta_lat / 2) ** 2
    + Math.cos(rad_lat_1) * Math.cos(rad_lat_2) * Math.sin(delta_lon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_KM * c;
}

/**
 * Convert a distance to a geographic coherence score.
 *
 * @param distance_km - Distance in kilometers.
 * @returns Coherence score from 0 to 1.
 */
export function distance_to_coherence(distance_km: number): number {
  if (distance_km <= SAME_CITY_KM) {
    return 1;
  }

  if (distance_km <= SAME_REGION_KM) {
    return 0.8;
  }

  if (distance_km <= SAME_COUNTRY_KM) {
    return 0.5;
  }

  if (distance_km <= NEARBY_KM) {
    return 0.2;
  }

  return 0;
}

/**
 * Analyze geographic coherence among place mentions.
 *
 * @param mentions - Place mentions with coordinates.
 * @param options - Optional coherence settings.
 * @returns Place coherence result.
 */
export function analyze_place_coherence(
  mentions: Place_Mention[],
  options: Place_Coherence_Options = {},
): Place_Coherence_Result {
  const merged_options = {
    ...DEFAULT_PLACE_COHERENCE_OPTIONS,
    ...options,
  };

  if (mentions.length < merged_options.min_mentions) {
    return {
      applied: false,
      mention_count: mentions.length,
      average_coherence: 0,
      pairs: [],
    };
  }

  const pairs: Place_Coherence_Result['pairs'] = [];

  for (let left_index = 0; left_index < mentions.length; left_index += 1) {
    for (let right_index = left_index + 1; right_index < mentions.length; right_index += 1) {
      const left = mentions[left_index];
      const right = mentions[right_index];
      const distance_km = haversine_distance(left.latitude, left.longitude, right.latitude, right.longitude);

      pairs.push({
        place_a: left.name,
        place_b: right.name,
        distance_km,
        coherence: distance_to_coherence(distance_km),
      });
    }
  }

  const average_coherence = pairs.length === 0
    ? 0
    : pairs.reduce((sum, pair) => sum + pair.coherence, 0) / pairs.length;

  return {
    applied: true,
    mention_count: mentions.length,
    average_coherence,
    pairs,
  };
}

function degrees_to_radians(degrees: number): number {
  return degrees * (Math.PI / 180);
}
