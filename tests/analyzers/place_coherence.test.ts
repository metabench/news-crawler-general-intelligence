import {
  analyze_place_coherence,
  distance_to_coherence,
  haversine_distance,
} from '../../src/analyzers/index.js';

const london = { name: 'London', latitude: 51.5074, longitude: -0.1278 };
const birmingham = { name: 'Birmingham', latitude: 52.4862, longitude: -1.8904 };
const manchester = { name: 'Manchester', latitude: 53.4808, longitude: -2.2426 };
const tokyo = { name: 'Tokyo', latitude: 35.6762, longitude: 139.6503 };
const sydney = { name: 'Sydney', latitude: -33.8688, longitude: 151.2093 };

describe('place_coherence', () => {
  it('two nearby places have high coherence', () => {
    const result = analyze_place_coherence([london, birmingham]);

    expect(result.applied).toBe(true);
    expect(result.average_coherence).toBeGreaterThanOrEqual(0.8);
  });

  it('two distant places have low coherence', () => {
    const result = analyze_place_coherence([london, tokyo]);

    expect(result.average_coherence).toBe(0);
  });

  it('single mention is not applied', () => {
    const result = analyze_place_coherence([london]);

    expect(result.applied).toBe(false);
    expect(result.pairs).toHaveLength(0);
  });

  it('three UK cities have a high average coherence', () => {
    const result = analyze_place_coherence([london, birmingham, manchester]);

    expect(result.pairs).toHaveLength(3);
    expect(result.average_coherence).toBeGreaterThan(0.6);
  });

  it('mixed continents have low coherence', () => {
    const result = analyze_place_coherence([london, tokyo, sydney]);

    expect(result.average_coherence).toBeLessThan(0.2);
  });

  it('haversine_distance is accurate for London to Birmingham', () => {
    const distance = haversine_distance(51.5074, -0.1278, 52.4862, -1.8904);

    expect(distance).toBeGreaterThan(150);
    expect(distance).toBeLessThan(180);
  });

  it('distance_to_coherence handles same city threshold', () => {
    expect(distance_to_coherence(50)).toBe(1);
  });

  it('distance_to_coherence handles same region threshold', () => {
    expect(distance_to_coherence(200)).toBe(0.8);
  });

  it('distance_to_coherence handles same country threshold', () => {
    expect(distance_to_coherence(1000)).toBe(0.5);
  });

  it('empty input is not applied', () => {
    const result = analyze_place_coherence([]);

    expect(result.applied).toBe(false);
    expect(result.mention_count).toBe(0);
  });
});
