import { isPlainObject, resolveStrategy } from "./_utils";
import type {
  Merger,
  DefuFn as DefuFunction,
  DefuInstance,
  DefuOptions,
  MergeStrategyTable,
} from "./types";

// Base function to apply defaults
function _defu<T>(
  baseObject: T,
  defaults: any,
  namespace = ".",
  merger?: Merger,
  strategyTable?: MergeStrategyTable,
): T {
  if (!isPlainObject(defaults)) {
    return _defu(baseObject, {}, namespace, merger, strategyTable);
  }

  const object = { ...defaults };

  for (const key of Object.keys(baseObject as Record<string, any>)) {
    if (key === "__proto__" || key === "constructor") {
      continue;
    }

    const value = (baseObject as Record<string, any>)[key];

    if (value === null || value === undefined) {
      continue;
    }

    // Legacy custom merger keeps priority: a truthy return skips every
    // other merge step, including the strategy table.
    if (merger && merger(object, key, value, namespace)) {
      continue;
    }

    const path = (namespace ? `${namespace}.` : "") + key.toString();
    const strategy = resolveStrategy(strategyTable, path);

    if (strategy === "replace") {
      // Whole-value replacement: no array concat and no deep merge.
      object[key] = value;
      continue;
    }

    if (Array.isArray(value) && Array.isArray(object[key])) {
      object[key] =
        strategy === "unique"
          ? [...new Set([...value, ...object[key]])]
          : [...value, ...object[key]];
    } else if (isPlainObject(value) && isPlainObject(object[key])) {
      object[key] = _defu(value, object[key], path, merger, strategyTable);
    } else {
      object[key] = value;
    }
  }

  return object;
}

// Create defu wrapper with optional merger and multi arg support
export function createDefu(customizer?: Merger | DefuOptions): DefuFunction {
  const options: DefuOptions =
    typeof customizer === "function" ? { merger: customizer } : (customizer ?? {});

  return (...arguments_) =>
    // eslint-disable-next-line unicorn/no-array-reduce
    arguments_.reduce((p, c) => _defu(p, c, "", options.merger, options.strategyTable), {} as any);
}

// Standard version
export const defu = createDefu() as DefuInstance;
export default defu;

// Custom version with function merge support
export const defuFn = createDefu((object, key, currentValue) => {
  if (object[key] !== undefined && typeof currentValue === "function") {
    object[key] = currentValue(object[key]);
    return true;
  }
});

// Custom version with function merge support only for defined arrays
export const defuArrayFn = createDefu((object, key, currentValue) => {
  if (Array.isArray(object[key]) && typeof currentValue === "function") {
    object[key] = currentValue(object[key]);
    return true;
  }
});

export type {
  Defu,
  DefuFn,
  DefuInstance,
  DefuOptions,
  MergeStrategy,
  MergeStrategyTable,
} from "./types";
