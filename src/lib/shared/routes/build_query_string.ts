export type QueryValue = string | number | boolean | null | undefined;

export type QueryParams = Record<string, QueryValue | QueryValue[]>;

/**
 * Serialize a record into a URL query string.
 *
 * Rules:
 *  - Returns `""` if `query` is `undefined`, `null`, or contains no usable entries.
 *  - Skips entries whose value is `null` or `undefined`.
 *  - For arrays, each non-null/non-undefined element is appended under the same key.
 *  - `number` and `boolean` values are coerced via `String()`.
 *  - Encoding is delegated to `URLSearchParams`.
 *  - Key order matches insertion order of the input object.
 *  - When the result is non-empty, it is prefixed with `"?"`.
 */
export function buildQueryString(query?: QueryParams): string {
  if (!query) return "";

  const params = new URLSearchParams();

  for (const key of Object.keys(query)) {
    const value = query[key];
    if (value === null || value === undefined) continue;

    if (Array.isArray(value)) {
      for (const item of value) {
        if (item === null || item === undefined) continue;
        params.append(key, String(item));
      }
      continue;
    }

    params.append(key, String(value));
  }

  const serialized = params.toString();
  return serialized ? `?${serialized}` : "";
}
