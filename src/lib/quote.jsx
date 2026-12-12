import * as React from "react";

const QuoteContext = React.createContext({ request: null, openQuote: () => {}, closeQuote: () => {} });

export function QuoteProvider({ children }) {
  const [request, setRequest] = React.useState(null);
  const openQuote = React.useCallback(({ vehicle = "", service = "", notes = "", lines = [], total = null, from = false } = {}) => {
    setRequest({ vehicle, service, notes, lines, total, from });
  }, []);
  const closeQuote = React.useCallback(() => setRequest(null), []);
  const value = React.useMemo(() => ({ request, openQuote, closeQuote }), [request, openQuote, closeQuote]);
  return <QuoteContext.Provider value={value}>{children}</QuoteContext.Provider>;
}

export const useQuote = () => React.useContext(QuoteContext);
