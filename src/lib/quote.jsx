import * as React from "react";
import { catalogue } from "./catalogue.js";
import { makeEstimate } from "./estimate.js";
import { blankRequest, inquiryCategory, inquiryLine, isBuildingFilmOnly, photoMessage, requestReducer } from "./quote-details.js";
import { smsWith } from "./contact.js";

const QuoteContext = React.createContext(null);
const STORAGE = "nwautosupreme.estimate.v1";
const ASKED = "nwautosupreme.asked.v1";

// Only identifiers are kept between page loads, and only for this tab.
function stored(key) {
  try { return sessionStorage.getItem(key); }
  catch { return null; }
}

function store(key, value) {
  try {
    if (value) sessionStorage.setItem(key, value);
    else sessionStorage.removeItem(key);
  } catch { /* The in-memory estimate still works in restricted browsers. */ }
}

function restoredRequest(estimate, catalogue) {
  const picks = estimate.restore(stored(STORAGE));
  let ids = [];
  try { ids = JSON.parse(stored(ASKED)); }
  catch { /* Start without questions. */ }
  const asked = catalogue.categories.map(category => category.id)
    .filter(id => Array.isArray(ids) && ids.includes(id) && !picks.some(line => line.category === id));
  return { picks, asked };
}

export function QuoteProvider({ children, catalogue }) {
  const estimate = React.useMemo(() => makeEstimate(catalogue), [catalogue]);
  const [request, setRequest] = React.useState(null);
  // The whole request has one owner, so the form can close without losing a draft and either
  // "Clear all" empties it completely. Personal details and photos stay in memory only.
  const [state, dispatch] = React.useReducer(requestReducer, null, () => blankRequest(restoredRequest(estimate, catalogue)));
  const lines = React.useMemo(() => estimate.merge([], state.picks), [estimate, state.picks]);
  const inquiryLines = React.useMemo(
    () => catalogue.categories.filter(category => state.asked.includes(category.id)).map(inquiryLine),
    [catalogue, state.asked],
  );
  // Counted outside React state, so photo work that finishes late can tell the request was cleared.
  const clears = React.useRef(0);

  React.useEffect(() => {
    store(STORAGE, lines.length ? estimate.serialize(lines) : null);
  }, [estimate, lines]);
  React.useEffect(() => {
    store(ASKED, state.asked.length ? JSON.stringify(state.asked) : null);
  }, [state.asked]);

  const add = (picks, replace) => dispatch({ type: "services", update: current => estimate.merge(current, picks, replace) });
  const remove = id => {
    const category = inquiryCategory(id);
    dispatch(category ? { type: "unask", category } : { type: "services", update: current => current.filter(line => line.id !== id) });
  };
  const ask = category => dispatch({ type: "ask", category });
  function clear() {
    clears.current += 1;
    dispatch({ type: "clear" });
  }
  function openQuote({ category, picks, replace, returnFocus } = {}) {
    if (picks) add(picks, replace);
    setRequest({ category, returnFocus });
  }
  return (
    <QuoteContext.Provider value={{
      request, openQuote, closeQuote: () => setRequest(null), lines, inquiryLines, add, remove, ask, clear,
      options: estimate.options, estimate,
      draft: state.draft, setDraft: update => dispatch({ type: "draft", update }),
      photos: state.photos, setPhotos: update => dispatch({ type: "photos", update }),
      clearCount: state.cleared, clearMark: () => clears.current,
    }}>
      {children}
    </QuoteContext.Provider>
  );
}

export const useQuote = () => React.useContext(QuoteContext);

// Only preselect an item when the category offers a single service.
export function useServiceRequest(category) {
  const { lines, inquiryLines, draft, openQuote, estimate } = useQuote();
  const picks = category?.items.length === 1 ? category.items : [];
  const proposed = picks.length ? estimate.merge(lines, picks) : lines;
  const message = photoMessage({
    lines: [...proposed, ...inquiryLines], vehicle: draft.vehicle, windowNotes: draft.windowNotes, category,
  }, catalogue);
  const started = lines.length > 0 || inquiryLines.length > 0;
  const open = preselect => openQuote({ category: category?.id, picks: preselect && picks.length ? picks : undefined });
  return {
    // The page's own button says "Add to estimate" once services are chosen, so it may add its one service.
    startRequest: () => open(lines.length > 0 || !started),
    // A plain "Get a quote" never changes a request that is under way. The form offers this page's service instead.
    offerRequest: () => open(!started),
    adding: proposed.length > lines.length,
    building: isBuildingFilmOnly([...proposed, ...inquiryLines]) && (!category || category.id === "window-tint"),
    photoLink: smsWith(message),
  };
}
