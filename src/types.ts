export type Input = Record<string | number | symbol, any>;
export type IgnoredInput = boolean | number | null | any[] | Record<never, any> | undefined;

export type Merger = <T extends Input, K extends keyof T>(
  object: T,
  key: keyof T,
  value: T[K],
  namespace: string,
) => any;

/**
 * Per-key merge strategy selected through a dotted path strategy table.
 *
 * - `replace`: override the default value instead of deep merging/concatenating.
 * - `concat`: concatenate arrays (the built-in default behavior).
 * - `unique`: concatenate arrays and drop duplicate entries.
 */
export type MergeStrategy = "replace" | "concat" | "unique";

/**
 * Strategy table keyed by dotted path.
 *
 * A single `*` segment matches exactly one path level, e.g.
 * `routes.*.rules` matches `routes.admin.rules` but not
 * `routes.admin.deep.rules`.
 */
export type MergeStrategyTable = Record<string, MergeStrategy>;

/**
 * Options accepted by `createDefu`.
 */
export interface DefuOptions {
  /**
   * Custom merger. When provided, it runs before the strategy table and keeps
   * full priority: returning `true` skips every other merge step.
   */
  merger?: Merger;
  /**
   * Dotted-path strategy table describing how individual keys are merged.
   */
  strategyTable?: MergeStrategyTable;
}

type nullish = null | undefined | void;

export type MergeObjects<
  Destination extends Input,
  Defaults extends Input,
> = Destination extends Defaults
  ? Destination
  : Omit<Destination, keyof Destination & keyof Defaults> &
      Omit<Defaults, keyof Destination & keyof Defaults> & {
        -readonly [Key in keyof Destination & keyof Defaults]: Destination[Key] extends nullish
          ? Defaults[Key] extends nullish
            ? nullish
            : Defaults[Key]
          : Defaults[Key] extends nullish
            ? Destination[Key]
            : Merge<Destination[Key], Defaults[Key]>; // eslint-disable-line no-use-before-define
      };

export type Defu<S extends Input, D extends Array<Input | IgnoredInput>> = D extends [
  infer F,
  ...infer Rest,
]
  ? F extends Input
    ? Rest extends Array<Input | IgnoredInput>
      ? Defu<MergeObjects<S, F>, Rest>
      : MergeObjects<S, F>
    : F extends IgnoredInput
      ? Rest extends Array<Input | IgnoredInput>
        ? Defu<S, Rest>
        : S
      : S
  : S;

export type DefuFn = <Source extends Input, Defaults extends Array<Input | IgnoredInput>>(
  source: Source,
  ...defaults: Defaults
) => Defu<Source, Defaults>;

export interface DefuInstance {
  <Source extends Input, Defaults extends Array<Input | IgnoredInput>>(
    source: Source | IgnoredInput,
    ...defaults: Defaults
  ): Defu<Source, Defaults>;
  fn: DefuFn;
  arrayFn: DefuFn;
  extend(customizer?: Merger | DefuOptions): DefuFn;
}

export type MergeArrays<Destination, Source> =
  Destination extends Array<infer DestinationType>
    ? Source extends Array<infer SourceType>
      ? Array<DestinationType | SourceType>
      : Source | Array<DestinationType>
    : Source | Destination;

export type Merge<Destination extends Input, Defaults extends Input> =
  // Remove explicitly null types
  Destination extends nullish
    ? Defaults extends nullish
      ? nullish
      : Defaults
    : Defaults extends nullish
      ? Destination
      : // Handle arrays
        Destination extends Array<any>
        ? Defaults extends Array<any>
          ? MergeArrays<Destination, Defaults>
          : Destination | Defaults
        : // Don't attempt to merge Functions, RegExps, Promises
          // eslint-disable-next-line @typescript-eslint/ban-types
          Destination extends Function
          ? Destination | Defaults
          : Destination extends RegExp
            ? Destination | Defaults
            : Destination extends Promise<any>
              ? Destination | Defaults
              : // Don't attempt to merge Functions, RegExps, Promises
                // eslint-disable-next-line @typescript-eslint/ban-types
                Defaults extends Function
                ? Destination | Defaults
                : Defaults extends RegExp
                  ? Destination | Defaults
                  : Defaults extends Promise<any>
                    ? Destination | Defaults
                    : // Ensure we only merge Records
                      Destination extends Input
                      ? Defaults extends Input
                        ? MergeObjects<Destination, Defaults>
                        : Destination | Defaults
                      : Destination | Defaults;
