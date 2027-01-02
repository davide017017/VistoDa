import { getToken } from "./auth.js";
import { API_BASE_URL } from "./config.js";

const TIMEOUT_MS = 90_000;

export function timeoutSignal() {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), TIMEOUT_MS);
  return controller.signal;
}

// Una scrittura senza risposta può essere comunque riuscita: non va ripetuta
function timeoutError(method) {
  if (method === "GET") {
    return new Error("Il server non ha risposto entro 90 secondi");
  }
  const err = new Error(
    "Il server non ha risposto entro 90 secondi: l'operazione potrebbe essere riuscita. Ricarica la pagina e controlla prima di riprovare",
  );
  err.uncertain = true;
  return err;
}

async function errorMessage(res) {
  if (res.status === 403) return "Account demo: sola lettura";
  if (res.status === 404) return "Elemento non trovato";
  if (res.status === 422) return "Dati non validi: controlla i campi";
  if (res.status >= 500) return "Errore del server. Riprova tra poco";
  const err = await res.json().catch(() => ({}));
  return typeof err.detail === "string" ? err.detail : `Errore ${res.status}`;
}

export async function apiFetch(path, { method = "GET", body } = {}) {
  const headers = { Authorization: "Bearer " + getToken() };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const signal = timeoutSignal();
  let res;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch {
    if (signal.aborted) throw timeoutError(method);
    throw new Error("Server non raggiungibile. Controlla la connessione");
  }

  if (res.status === 401) {
    // Durante un salvataggio si resta sulla pagina per non perdere i dati
    if (method !== "GET") {
      throw new Error("Sessione scaduta. Accedi in un'altra scheda e riprova");
    }
    localStorage.removeItem("token");
    window.location.href = "../login/login.html";
    throw new Error("Sessione scaduta");
  }

  if (!res.ok) throw new Error(await errorMessage(res));

  try {
    return await res.json();
  } catch (err) {
    throw signal.aborted ? timeoutError(method) : err;
  }
}
