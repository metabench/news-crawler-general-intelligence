# AGENTS.md

This repository is the cross-cutting intelligence fusion layer for the news crawler platform.

It composes results from the places, document, and URL intelligence modules. It should not duplicate their domain work; it combines their outputs, checks cross-domain consistency, and produces holistic page verdicts with provenance.

Conventions:

- Use strict TypeScript with ES module `import` and `export`.
- Use `snake_case` for variables, functions, properties, and file names.
- Use `Camel_Case` for classes and interfaces.
- Keep analyzer logic pure: no side effects, no database calls, no filesystem reads, and no network requests in core analyzers.
- Test with `npm test`.

Before editing, identify whether a change belongs here or in a domain intelligence module.
