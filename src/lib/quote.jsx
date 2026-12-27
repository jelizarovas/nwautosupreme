import * as React from "react";
import { catalogue } from "./catalogue.js";
import { makeEstimate } from "./estimate.js";
import { quoteSummary } from "./quote-details.js";
import { SMS, smsWith } from "./contact.js";

const QuoteContext = React.createContext(null);
const estimate = makeEstimate(catalogue);
const STORAGE = "nwautosupreme.estimate.v1";

function initialLines() {
  try { return estimate.restore(sessionStorage.getItem(STORAGE)); }
  catch { return []; }
}

const emptyDraft = { channel: "text", vehicle: "", name: "", phone: "", notes: "" };

export function QuoteProvider({ children }) {
  const [request, setRequest] = React.useState(null);
  const [lines, setLines] = React.useState(initialLines);
  // Personal details stay in memory only, even when resuming a selection after refresh.
  const [draft, setDraft] = React.useState(emptyDraft);

  React.useEffect(() => {
    try {
      if (lines.length) sessionStorage.setItem(STORAGE, estimate.serialize(lines));
      else sessionStorage.removeItem(STORAGE);
    } catch { /* The in-memory estimate still works in restricted browsers. */ }
  }, [lines]);

  const add = (picks, replace) => setLines(current => estimate.merge(current, picks, replace));
  const remove = id => setLines(current => current.filter(line => line.id !== id));
  function clear() {
    setLines([]);
    setDraft(emptyDraft);
  }
  function openQuote({ category, picks, replace } = {}) {
    if (picks) add(picks, replace);
    setRequest({ category });
  }
  return (
    <QuoteContext.Provider value={{
      request, openQuote, closeQuote: () => setRequest(null), lines, add, remove, clear,
      options: estimate.options, draft, setDraft,
    }}>
      {children}
    </QuoteContext.Provider>
  );
}

export const useQuote = () => React.useContext(QuoteContext);

// Both service-page actions should prepare the same estimate. Only a single-service
// category has an unambiguous item. For other categories, let the customer choose.
export function useServiceRequest(category) {
  const { lines, draft, openQuote } = useQuote();
  const picks = category?.items.length === 1 ? category.items : [];
  const proposed = picks.length ? estimate.merge(lines, picks) : lines;
  const vehicle = draft.vehicle.trim();
  const message = proposed.length
    ? quoteSummary({ lines: proposed, vehicle }, catalogue)
    : `Hi Carlos, I'd like a quote${category ? " for " + category.label.toLowerCase() : ""}.${vehicle ? " I drive a " + vehicle + "." : ""}`;
  return {
    startRequest: () => openQuote({ category: category?.id, picks: picks.length ? picks : undefined }),
    adding: proposed.length > lines.length,
    photoLink: proposed.length || category || vehicle ? smsWith(message) : SMS,
  };
}
