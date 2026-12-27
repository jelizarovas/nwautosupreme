import { serviceOptions } from "./quote-details.js";
import { tintQuote } from "./pricing.js";

// Persist identifiers only. Labels, prices and eligible options always come from this build.
export function makeEstimate(catalogue) {
  const options = catalogue.categories.flatMap(serviceOptions);
  const byId = new Map(options.map(line => [line.id, line]));

  function lineFor({ id, frontShade, rearShade }) {
    const line = byId.get(id);
    if (!line || !["item-10", "item-11"].includes(id) || !(frontShade || rearShade)) return line;
    const { front, rear } = tintQuote(catalogue, { frontShade, rearShade });
    return {
      ...line, frontShade: front.id, rearShade: rear.id,
      label: `${line.label} (front sides ${front.label}, rear ${rear.label})`,
    };
  }

  function merge(lines, picks, replace = []) {
    const next = lines.filter(line => !replace.includes(line.item));
    for (const pick of picks) {
      const line = pick && lineFor(pick);
      if (!line) continue;
      const index = next.findIndex(other => other.id === line.id || (line.group && line.group === other.group));
      if (index === -1) next.push(line);
      else if (next[index].id !== line.id || pick.frontShade || pick.rearShade) next[index] = line;
    }
    return next;
  }

  function restore(value) {
    try {
      const picks = JSON.parse(value);
      return Array.isArray(picks) ? merge([], picks) : [];
    } catch {
      return [];
    }
  }

  function serialize(lines) {
    return JSON.stringify(lines.map(({ id, frontShade, rearShade }) => ({ id, frontShade, rearShade })));
  }

  return { options, merge, restore, serialize };
}
