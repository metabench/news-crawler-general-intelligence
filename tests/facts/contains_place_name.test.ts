import { Contains_Place_Name } from '../../src/facts/index.js';

describe('Contains_Place_Name', () => {
  it('matches a simple place name in the URL path', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'https://example.com/news/london/story' });

    expect(result.value).toBe(true);
  });

  it('matches case-insensitively', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'https://example.com/news/LONDON/' });

    expect(result.value).toBe(true);
  });

  it('matches hyphenated place names', () => {
    const fact = new Contains_Place_Name(['New York']);
    const result = fact.extract({ url: 'https://example.com/news/new-york/story' });
    const matches = result.evidence.matches as Array<{ segment: string; place_name: string }>;

    expect(result.value).toBe(true);
    expect(matches[0].place_name).toBe('New York');
  });

  it('does not match when the place is not in the list', () => {
    const fact = new Contains_Place_Name(['Paris']);
    const result = fact.extract({ url: 'https://example.com/news/london/' });

    expect(result.value).toBe(false);
  });

  it('does not match URL encoded segments that are not places', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'https://example.com/news/2024/01/' });

    expect(result.value).toBe(false);
  });

  it('returns multiple matches for multiple place segments', () => {
    const fact = new Contains_Place_Name(['UK', 'London']);
    const result = fact.extract({ url: 'https://example.com/uk/london/story' });
    const matches = result.evidence.matches as Array<{ segment: string; place_name: string }>;

    expect(result.value).toBe(true);
    expect(matches.map((match) => match.place_name)).toEqual(['UK', 'London']);
  });

  it('handles invalid URLs gracefully', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'not a url' });

    expect(result.value).toBe(false);
    expect(result.evidence.invalid_url).toBe(true);
  });

  it('empty place list is always false', () => {
    const fact = new Contains_Place_Name([]);
    const result = fact.extract({ url: 'https://example.com/news/london/story' });

    expect(result.value).toBe(false);
  });

  it('evidence includes matched place names and segments', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'https://example.com/news/london/story' });
    const matches = result.evidence.matches as Array<{ segment: string; place_name: string }>;

    expect(matches).toEqual([{ segment: 'london', place_name: 'London' }]);
  });

  it('evidence includes segment_count', () => {
    const fact = new Contains_Place_Name(['London']);
    const result = fact.extract({ url: 'https://example.com/news/london/story' });

    expect(result.evidence.segment_count).toBe(3);
  });

  it('has correct metadata', () => {
    const fact = new Contains_Place_Name(['London']);

    expect(fact.get_metadata()).toMatchObject({
      name: 'url.contains_place_name',
      category: 'url',
      requires: ['url'],
    });
  });

  it('can_extract returns true when url is present and false otherwise', () => {
    const fact = new Contains_Place_Name(['London']);

    expect(fact.can_extract({ url: 'https://example.com' })).toBe(true);
    expect(fact.can_extract({ text: 'London' })).toBe(false);
  });
});
