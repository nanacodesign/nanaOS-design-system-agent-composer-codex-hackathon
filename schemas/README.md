# schemas/

JSON Schema definitions that specify the shape of files under `generated/contracts/`.

**Hand-written, versioned, authoritative.** If the schema says a token must have an `$extensions.nanaos.intent` field, every `generated/contracts/tokens.json` entry must comply.

## Files

- `schema.json` — Composite schema for the contract files (tokens, components, constraints, taxonomy).
- `text-composition.schema.json` — Authoring contract for address-backed Text Composition renderer inputs.

## Relationship to other folders

```
src/                    generates →   generated/contracts/
                                            ↓ validated against
                                      schemas/schema.json
```

- Edits to `src/` may require schema updates (new token categories, new component fields).
- Edits to `schemas/` require regenerating `generated/contracts/` so the data conforms (once `scripts/generate-contracts.ts` is implemented —).

Do **not** treat `schemas/` as generated. It is the law the generator must satisfy.
