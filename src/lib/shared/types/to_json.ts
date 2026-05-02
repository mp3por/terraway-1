export type JSONPrimitive = string | number | boolean | null;

export type TO_JSON<T> = unknown extends T
  ? unknown
  : T extends Date
    ? string
    : T extends Set<infer U>
      ? TO_JSON<U>[]
      : T extends Map<infer K, infer V>
        ? [TO_JSON<K>, TO_JSON<V>][]
        : T extends ReadonlyArray<infer U>
          ? TO_JSON<U>[]
          : T extends JSONPrimitive
            ? T
            : T extends string
              ? string
              : T extends number
                ? number
                : T extends boolean
                  ? boolean
                  : T extends (...args: unknown[]) => unknown
                    ? never
                    : T extends object
                      ? { [K in keyof T]: TO_JSON<T[K]> }
                      : never;
