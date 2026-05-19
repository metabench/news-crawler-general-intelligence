/**
 * Integration example: Places Intelligence -> General Intelligence
 *
 * This shows the intended composition pattern. To run this, install
 * @metabench/news-crawler-places-intelligence and replace the commented
 * placeholders with your crawler, database, and places engine setup.
 */

import {
  Contains_Place_Name,
  Intelligence_Fuser,
  analyze_place_coherence,
} from '../src/index.js';

// 1. Create the domain engine from places-intelligence.
//
// const places_engine = await create_places_engine(db.gazetteer, { tier: 'tier1' });

// 2. Create the general intelligence fuser.
//
// const fuser = new Intelligence_Fuser({ budget_ms: 3000 });

// 3. For each crawled page, run domain analysis first.
//
// const text_result = places_engine.find_in_text(article_text);
// const url_result = places_engine.find_in_url(page_url);

// 4. Fuse domain results into a holistic verdict.
//
// const verdict = fuser.analyze(
//   { url: page_url, title: page_title, text: article_text },
//   { places: text_result, url: url_result, document: null },
// );

// 5. Use the fused verdict.
//
// console.log(verdict.classification);
// console.log(verdict.places);
// console.log(verdict.cross_cutting.place_coherence);
// console.log(verdict.cross_cutting.place_url_confirmation);

/**
 * Standalone analyzer example.
 *
 * Use analyzers directly when another package already has normalized
 * domain output and only needs one cross-cutting calculation.
 */
//
// const coherence_result = analyze_place_coherence([
//   { name: 'London', latitude: 51.5074, longitude: -0.1278 },
//   { name: 'Birmingham', latitude: 52.4862, longitude: -1.8904 },
// ]);
//
// console.log(coherence_result.average_coherence);

/**
 * URL-informed fact extraction example.
 *
 * This fact is not registered by default because it needs a caller-provided
 * place list. It bridges URL structure with external place knowledge.
 */
//
// const contains_place_name = new Contains_Place_Name(['London', 'New York', 'Paris']);
// const place_fact = contains_place_name.extract({
//   url: 'https://example.com/news/new-york/mayor-announces-plan',
// });
//
// console.log(place_fact.value);
// console.log(place_fact.evidence.matches);

void Intelligence_Fuser;
void Contains_Place_Name;
void analyze_place_coherence;
