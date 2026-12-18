/**
 * Contador de visitas del visor PARQUE (T-21).
 * Envía una visita a la app "Visitas PARQUE" con un identificador persistente por equipo.
 * Nunca lanza errores ni interfiere con el visor 3D.
 */

const VISIT_URL = "https://visitas-parque.apps.grok.bot/api/visit";
const DEVICE_KEY = "parque-device-id";
const DEVICE_ID_RE = /^[A-Za-z0-9._-]{8,128}$/;

function newDeviceId(): string {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
  } catch {
    /* fallback below */
  }
  return `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function getDeviceId(): string {
  let id = "";
  try {
    id = window.localStorage.getItem(DEVICE_KEY) || "";
  } catch {
    id = "";
  }
  if (DEVICE_ID_RE.test(id)) return id;
  id = newDeviceId();
  if (!DEVICE_ID_RE.test(id)) id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    window.localStorage.setItem(DEVICE_KEY, id);
  } catch {
    /* storage unavailable: the visit is still recorded with this session's id */
  }
  return id;
}

export function registrarVisita(): void {
  try {
    if (typeof window === "undefined") return;
    if (navigator.webdriver) return;

    const deviceId = getDeviceId();
    const params = new URLSearchParams(window.location.search);
    const payload = JSON.stringify({
      deviceId,
      ref: params.get("ref") || "",
      path: window.location.pathname + window.location.search,
      referrer: document.referrer || "",
      screen: `${window.screen.width}x${window.screen.height}`,
      language: navigator.language || "",
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    });

    let sent = false;
    try {
      if (typeof navigator.sendBeacon === "function") sent = navigator.sendBeacon(VISIT_URL, payload);
    } catch {
      sent = false;
    }
    if (!sent && typeof fetch === "function") {
      fetch(VISIT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    /* never interfere with the viewer */
  }
}
