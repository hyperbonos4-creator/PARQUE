import { readFileSync } from "node:fs";

export async function resolve(specifier, context, nextResolve) {
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && !/\.(ts|js|mjs|json|css)$/.test(specifier)) {
    return nextResolve(specifier + ".ts", context);
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (url.endsWith(".json")) {
    return { format: "json", source: readFileSync(new URL(url)), shortCircuit: true };
  }
  return nextLoad(url, context);
}
