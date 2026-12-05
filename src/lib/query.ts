export type SearchParams = Record<string, string | string[] | undefined>;

export function one(params: SearchParams, key: string) {
  const value = params[key];
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export function pageOf(params: SearchParams) {
  const page = Number(one(params, "page"));
  return Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
}
