import * as React from "react";
import { catalogue } from "./catalogue.js";
import { makeEstimate } from "./estimate.js";
import { isBuildingFilmOnly, photoMessage } from "./quote-details.js";
import { smsWith } from "./contact.js";

const QuoteContext = React.createContext(null);
const STORAGE = "nwautosupreme.estimate.v1";

function initialLines(estimate) {
  try { return estimate.restore(sessionStorage.getItem(STORAGE)); }
  catch { return []; }
}

const emptyDraft = { channel: "text", vehicle: "", name: "", phone: "", notes: "", windowNotes: "", requestAppointment: false };

export function QuoteProvider({ children, catalogue }) {
  const estimate = React.useMemo(() => makeEstimate(catalogue), [catalogue]);
  const [request, setRequest] = React.useState(null);
  const [selections, setLines] = React.useState(() => initialLines(estimate));
  const lines = React.useMemo(() => estimate.merge([], selections), [estimate, selections]);
  // Personal details stay in memory only, even when resuming a selection after refresh.
  const [draft, setDraft] = React.useState(emptyDraft);

  React.useEffect(() => {
    try {
      if (lines.length) sessionStorage.setItem(STORAGE, estimate.serialize(lines));
      else sessionStorage.removeItem(STORAGE);
    } catch { /* The in-memory estimate still works in restricted browsers. */ }
  }, [estimate, lines]);

  const add = (picks, replace) => setLines(current => estimate.merge(current, picks, replace));
  const remove = id => setLines(current => current.filter(line => line.id !== id));
  function clear() {
    setLines([]);
    setDraft(emptyDraft);
  }
  function openQuote({ category, picks, replace, returnFocus } = {}) {
    if (picks) add(picks, replace);
    setRequest({ category, returnFocus });
  }
  return (
    <QuoteContext.Provider value={{
      request, openQuote, closeQuote: () => setRequest(null), lines, add, remove, clear,
      options: estimate.options, estimate, draft, setDraft,
    }}>
      {children}
    </QuoteContext.Provider>
  );
}

export const useQuote = () => React.useContext(QuoteContext);

// Only preselect an item when the category offers a single service.
export function useServiceRequest(category) {
  const { lines, draft, openQuote, estimate } = useQuote();
  const picks = category?.items.length === 1 ? category.items : [];
  const proposed = picks.length ? estimate.merge(lines, picks) : lines;
  const message = photoMessage({ lines: proposed, vehicle: draft.vehicle, category }, catalogue);
  return {
    startRequest: () => openQuote({ category: category?.id, picks: picks.length ? picks : undefined }),
    adding: proposed.length > lines.length,
    building: isBuildingFilmOnly(proposed) && (!category || category.id === "window-tint"),
    photoLink: smsWith(message),
  };
}
