// Preloaded into the E2E app server (playwright.config.ts): it may only talk to this machine. Any other connection
// stops the server, so a lost or wrong PAP_API_BASE_URL fails the run instead of reading a real backend.
import net from "node:net";

const LOCAL = new Set(["localhost", "127.0.0.1", "::1"]);
const connect = net.Socket.prototype.connect;

net.Socket.prototype.connect = function (...args) {
  // net.connect() passes its already normalized [options, callback] as one array.
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const host = typeof first === "object" ? first.host : typeof args[1] === "string" ? args[1] : undefined;
  if (host && !LOCAL.has(host)) {
    console.error(`E2E: the app server tried to reach ${host}. Only the mock API is allowed.`);
    process.exit(1);
  }
  return connect.apply(this, args);
};
