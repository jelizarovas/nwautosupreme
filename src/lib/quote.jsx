import * as React from "react";

// openQuote({ service, notes }): opens the one quote dialog with the service picked and notes prefilled.
const QuoteContext = React.createContext({ request: null, openQuote: () => {}, closeQuote: () => {} });

export function QuoteProvider({ children }) {
  const [request, setRequest] = React.useState(null);
  const openQuote = React.useCallback((next = {}) => setRequest({ service: "", notes: "", ...next, at: Date.now() }), []);
  const closeQuote = React.useCallback(() => setRequest(null), []);
  const value = React.useMemo(() => ({ request, openQuote, closeQuote }), [request, openQuote, closeQuote]);
  return <QuoteContext.Provider value={value}>{children}</QuoteContext.Provider>;
}

export const useQuote = () => React.useContext(QuoteContext);
