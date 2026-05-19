# Working Notes - Document Intelligence Fuser Integration

## Context & Objectives
Now that the pure HTML Document Intelligence module `@metabench/news-crawler-document-intelligence` is 100% complete and fully verified, we need to wire its facts, classifications, and indicators into the cross-cutting general fuser.

This allows the general intelligence layer to ingest:
1. `document.*`, `meta.*`, and `schema.*` boolean facts (which contain things like paywall markers, subscription forms, JSON-LD top-level article type counts, opinion section labels).
2. The fuser-compatible `Stage_Result` nested classification output (`classification`, `confidence`, `reason`, `signals`).
3. Evidence records detailing structural metrics such as word counts, link density ratios, and schema authors.

## Key Decisions
*   **Workspaces Integration**: We will link the two packages locally via path references (`file:../news-crawler-document-intelligence`).
*   **Bridge Facts**: We will run the namespace bridge (`extract_document_namespace_facts`) during fuser fact-extraction and inject results seamlessly.
*   **Analyzers Refactoring**: We will update the document type analyzer and signal extractors to leverage these robust parameters.

## Current Progress
*   [x] Implementation Plan authored.
*   [ ] Dependency wiring.
*   [ ] Code modifications in `intelligence_fuser.ts`.
*   [ ] Test validation.
