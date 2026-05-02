export type UndefinedToOptional<T> = T extends (...args: unknown[]) => unknown
  ? T
  : T extends readonly (infer U)[]
    ? readonly UndefinedToOptional<U>[]
    : T extends object
      ? Omit<
          { [K in keyof T]: UndefinedToOptional<T[K]> },
          {
            [K in keyof T]: undefined extends T[K] ? K : never;
          }[keyof T]
        > & {
          [K in keyof T as undefined extends T[K] ? K : never]?: UndefinedToOptional<T[K]>;
        }
      : T;
