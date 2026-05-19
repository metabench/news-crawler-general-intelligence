# @metabench/news-crawler-general-intelligence

Cross-cutting intelligence fusion for the news crawler platform. This module combines domain intelligence signals from places, document, and URL analysis into page-level verdicts with confidence, provenance, facts, timings, and cross-cutting analyzer output.

```text
                 +----------------------------------+
                 | news-crawler-general-intelligence |
                 |  facts, analyzers, classification |
                 |  fusion, provenance, verdicts     |
                 +-----------------+----------------+
                                   |
        +--------------------------+--------------------------+
        |                          |                          |
+---------------+         +----------------+          +---------------+
| places        |         | document       |          | URL           |
| intelligence  |         | intelligence   |          | intelligence  |
+---------------+         +----------------+          +---------------+
```

## Installation

```bash
npm install
npm run build
npm test
```

## Usage

```typescript
import { Intelligence_Fuser } from '@metabench/news-crawler-general-intelligence';

const fuser = new Intelligence_Fuser();

const verdict = fuser.analyze(
  {
    url: 'https://example.com/news/2024/01/15/london-council-update',
    title: 'London council update',
    html: null,
    text: 'London councillors approved the plan today.',
  },
  {
    places: null,
    document: null,
    url: null,
  },
);
```

## API Overview

- `Intelligence_Fuser`: orchestrates fact extraction, classification aggregation, cross-cutting analyzers, and verdict assembly.
- `Stage_Aggregator`: fuses URL, content, and browser-stage classification outputs into one classification verdict.
- `Fact_Base` and `Fact_Registry`: define and register reusable fact extractors.
- URL facts: date segments, news keywords, pagination, slug patterns, and homepages.
- Analyzers: place coherence, place URL confirmation, URL/content agreement, publisher priors, document type signals, and entity co-reference.
