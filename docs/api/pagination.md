# API Pagination Contract

**Status:** Mandatory

Every paginated endpoint must follow this contract. Pull requests that introduce
a paginated endpoint without following it are not ready to merge.

## Choosing a style

| Style  | Use when                                                            | Avoid when                                      |
| :----- | :------------------------------------------------------------------ | :---------------------------------------------- |
| Offset | Admin tables, filtered lists, page jumps, total counts are useful   | Deep offsets on very large, frequently changing |
| Cursor | Large or append-only datasets, stable infinite scroll, no page jump | Users need page numbers or arbitrary ordering   |

An endpoint declares exactly one style. Extend exactly one base schema with the
endpoint's filters.

## Query parameters

### Offset

| Parameter | Type    | Default | Limits                 |
| :-------- | :------ | :------ | :--------------------- |
| `page`    | integer | `1`     | Minimum `1`            |
| `limit`   | integer | `20`    | Minimum `1`, max `100` |

```ts
import { z } from 'zod';

export const offsetPaginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
```

### Cursor

| Parameter | Type   | Default | Limits                 |
| :-------- | :----- | :------ | :--------------------- |
| `cursor`  | string | none    | Opaque, URL-safe       |
| `limit`   | number | `20`    | Minimum `1`, max `100` |

```ts
export const cursorPaginationQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
```

If a request supplies both `page` and `cursor`, return `VALIDATION_ERROR`. Module
authors enforce this when composing query schemas, for example with
`.superRefine()`.

## Response shape

Every paginated response uses the standard envelope and includes
`meta.pagination`:

### Offset response

```json
{
  "data": [],
  "meta": {
    "pagination": {
      "type": "offset",
      "page": 2,
      "limit": 20,
      "total": 120,
      "totalPages": 6
    }
  }
}
```

### Cursor response

```json
{
  "data": [],
  "meta": {
    "pagination": {
      "type": "cursor",
      "limit": 20,
      "nextCursor": "eyJpZCI6MTAwfQ",
      "hasNext": true
    }
  }
}
```

Clients must switch on `meta.pagination.type`.

## Helpers

Use the shared helpers instead of building metadata by hand:

```ts
import {
  buildCursorPaginationMeta,
  buildOffsetPaginationMeta,
} from '@shared/pagination/pagination.helpers.js';

const meta = buildOffsetPaginationMeta(total, { page, limit });
// { type: 'offset', page, limit, total, totalPages }

const cursorMeta = buildCursorPaginationMeta({ nextCursor, limit });
// { type: 'cursor', limit, nextCursor, hasNext }
```

Return an envelope from the controller:

```ts
import { envelope } from '@shared/dto/api-response.js';

return envelope(items, { pagination: meta });
```

## Edge cases

- `totalPages` is `0` when `total` is `0`; otherwise
  `Math.ceil(total / limit)`.
- `nextCursor` is `null` and `hasNext` is `false` on the last page.
- Cursor mode must not expose `total` or `totalPages`.
- Non-paginated responses omit `meta`.
- Invalid `page`, `limit`, or `cursor` values produce `VALIDATION_ERROR`.
- The contract is additive-only. Renaming fields or changing semantics is a
  breaking change and requires a new API version.

## Cursor rules

- Cursor values are opaque and URL-safe.
- Each module documents its cursor key and payload.
- Cursor mode requires a deterministic sort with a unique tie-breaker, for
  example `created_at DESC, id DESC`.
- Never build a cursor from user-controlled values without validation.
- Do not return a cursor when there is no next page.

## Module checklist

- [ ] The endpoint uses exactly one pagination style.
- [ ] The query schema is extended from the shared base schema.
- [ ] `limit` is capped at `100`.
- [ ] The response uses `envelope(data, { pagination })`.
- [ ] Cursor mode uses a stable sort with a unique tie-breaker.
- [ ] Cursor mode omits `total` and `totalPages`.
- [ ] Validation errors use `VALIDATION_ERROR`.
- [ ] Contract tests cover first, middle, last, and empty pages.

## Reviewer checklist

- [ ] The endpoint does not mix `page` and `cursor`.
- [ ] The pagination style matches the dataset and access pattern.
- [ ] The metadata type is correct for the selected style.
- [ ] Empty and last-page behavior is tested.
- [ ] No raw cursor payload or internal identifier is exposed unintentionally.
