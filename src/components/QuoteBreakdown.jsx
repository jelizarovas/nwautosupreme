import * as React from "react";
import { linePrice } from "../lib/quote-details.js";
import { Price } from "./ui.jsx";

export function QuoteBreakdown({ details, rolling = false }) {
  const { priced, custom, total, from, totalLabel } = details;
  const row = line => (
    <div key={line.id || line.label}>
      <dt>{line.label}</dt>
      <dd>{linePrice(line)}</dd>
    </div>
  );
  return (
    <div className="quote-breakdown">
      {total != null && (
        <dl>
          {priced.map(row)}
          <div className="quote-total">
            <dt>{totalLabel}</dt>
            <dd>{rolling ? <Price amount={total} from={from} live /> : linePrice({ price: total, from })}</dd>
          </div>
        </dl>
      )}
      {custom.length > 0 && (
        <>
          <strong>Quoted separately</strong>
          <dl>{custom.map(row)}</dl>
        </>
      )}
    </div>
  );
}
