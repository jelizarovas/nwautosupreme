// VenPro public storefront v1. Bundle this module locally, without an iframe,
// Firebase session, third-party script, persistent storage or customer data in URLs.
export function storefrontClient(siteKey, endpoint, embedOrigin) {
  if (!/^[a-f0-9]{48}$/.test(siteKey)) throw new Error("Invalid site key.");
  const context = { version: 1, siteKey, ...(embedOrigin ? { embedOrigin } : {}) };
  async function post(action, fields, timeout = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const response = await fetch(endpoint, {
        method: "POST", credentials: "omit", redirect: "error", cache: "no-store",
        headers: { "Content-Type": "application/json" }, signal: controller.signal,
        referrerPolicy: "strict-origin", body: JSON.stringify({ ...context, action, ...fields }),
      });
      const result = await response.json();
      if (!response.ok || result?.error) throw Object.assign(new Error("Request failed."), { code: result?.error });
      return result;
    } finally {
      clearTimeout(timer);
    }
  }
  return {
    catalogue: () => post("catalogue"),
    async submit(payload) {
      // An explicit retry uses a new ticket but the same request ID. A lost
      // response must never turn into a second request or notification.
      const { ticket } = await post("ticket", { requestId: payload.requestId });
      if (!/^[a-f0-9]{64}$/.test(ticket)) throw new Error("Invalid ticket.");
      const result = await post("request", { ticket, payload }, 35000);
      if (!/^WEB-[A-F0-9]{12}$/.test(result?.reference)) throw new Error("Unconfirmed request.");
      return { reference: result.reference };
    },
  };
}
