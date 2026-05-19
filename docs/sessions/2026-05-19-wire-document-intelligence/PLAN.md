# Plan: Wire Document Intelligence into General Fuser

Objective: Integrate `@metabench/news-crawler-document-intelligence` as a native dependency inside `@metabench/news-crawler-general-intelligence` to merge namespace boolean facts and route them cleanly into cross-cutting analyzers.

## Done when:
- [ ] `@metabench/news-crawler-document-intelligence` is successfully declared as a path dependency in `@metabench/news-crawler-general-intelligence/package.json`.
- [ ] The fuser's fact-extraction step seamlessly imports all `document.*`, `meta.*`, and `schema.*` facts from the document result via `extract_document_namespace_facts()`.
- [ ] `extract_stage_result()` parses the nested `classification` or `stage` output from the document results.
- [ ] `extract_document_signals()` is adapted to read word counts, link density ratios, and schema booleans from both the nested document facts and general merged facts.
- [ ] Jest E2E tests are written and all 136+ test cases compile and run successfully.

## Change set:

### `package.json`
* Add dependency: `"@metabench/news-crawler-document-intelligence": "file:../news-crawler-document-intelligence"`

### `src/engine/intelligence_fuser.ts`
* Import `extract_document_namespace_facts` from `@metabench/news-crawler-document-intelligence`.
* Integrate namespace facts ingestion in `extract_facts()`.
* Support nested `classification` extraction in `extract_stage_result()`.
* Update `extract_document_signals()` to read properties from document facts and context.

### `tests/engine/intelligence_fuser.test.ts`
* Add focused Jest tests using full realistic `Document_Classification` structures.

## Verification Plan

### Automated Tests
* Run `npm install` inside the general-intelligence repository directory to link the workspace.
* Run `npm run build` to verify type compilation.
* Run `npm test` to confirm all test suites pass.
