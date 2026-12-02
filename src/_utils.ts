import type { MergeStrategy, MergeStrategyTable } from "./types";

// Forked from sindresorhus/is-plain-obj (MIT)
// Copyright (c) Sindre Sorhus <sindresorhus@gmail.com> (https://sindresorhus.com)
export function isPlainObject(value: unknown): boolean {
  if (value === null || typeof value !== "object") {
    return false;
  }
  const prototype = Object.getPrototypeOf(value);

  if (
    prototype !== null &&
    prototype !== Object.prototype &&
    Object.getPrototypeOf(prototype) !== null
  ) {
    return false;
  }

  if (Symbol.iterator in value) {
    return false;
  }

  if (Symbol.toStringTag in value) {
    return Object.prototype.toString.call(value) === "[object Module]";
  }

  return true;
}

/**
 * Match a dotted path against a dotted pattern.
 *
 * A `*` segment matches exactly one path level:
 * - `routes.*.rules` matches `routes.admin.rules`
 * - it does not match `routes.admin.deep.rules`
 */
export function matchPath(pattern: string, path: string): boolean {
  const patternSegments = pattern.split(".");
  const pathSegments = path.split(".");

  if (patternSegments.length !== pathSegments.length) {
    return false;
  }

  return patternSegments.every(
    (segment, index) => segment === "*" || segment === pathSegments[index],
  );
}

/**
 * Resolve the merge strategy registered for a dotted path.
 *
 * Exact matches take priority over wildcard matches. Returns `undefined` when
 * no entry matches, leaving the built-in merge behavior untouched.
 */
export function resolveStrategy(
  strategyTable: MergeStrategyTable | undefined,
  path: string,
): MergeStrategy | undefined {
  if (!strategyTable) {
    return undefined;
  }

  if (strategyTable[path] !== undefined) {
    return strategyTable[path];
  }

  for (const pattern of Object.keys(strategyTable)) {
    if (matchPath(pattern, path)) {
      return strategyTable[pattern];
    }
  }

  return undefined;
}
