// Explain network failures of the server itself. The typical case: after a
// reboot Docker's network for this app can lose its route to the internet
// while the browser is fine — every outgoing request then times out.
const CODES = new Set(["ETIMEDOUT", "ECONNREFUSED", "ECONNRESET", "ENOTFOUND", "EAI_AGAIN", "ENETUNREACH", "EHOSTUNREACH", "UND_ERR_CONNECT_TIMEOUT", "UND_ERR_SOCKET"]);

export function netError(e, host) {
  const code = e?.cause?.code || e?.code || (e?.name === "TimeoutError" ? "timeout" : "");
  if (!CODES.has(code) && code !== "timeout" && !/fetch failed/i.test(e?.message || "")) return e;
  const err = new Error(
    `The server can't reach ${host} (${code || "network error"}). If your browser is online, Docker's network for this app is stuck — restart it with: docker compose down && docker compose up -d`,
  );
  err.status = 0;
  err.network = true;
  return err;
}
