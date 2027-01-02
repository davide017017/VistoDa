import { saveToken } from "../shared/auth.js";
import { API_BASE_URL } from "../shared/config.js";
import { timeoutSignal } from "../shared/api.js";
import { setIcon } from "../shared/icon.js";
import { showToast } from "../shared/toast.js";

const showError = (msg) => showToast(msg, { error: true });

const loginBtn = document.getElementById("loginBtn");
const demoBtn = document.getElementById("demoBtn");

function setPending(activeBtn) {
  loginBtn.disabled = demoBtn.disabled = Boolean(activeBtn);
  loginBtn.textContent = "Accedi";
  demoBtn.textContent = "Accedi come Demo";
  if (activeBtn) activeBtn.textContent = "Accesso in corso…";
}

// Tornando indietro il browser può ripristinare la pagina con i pulsanti disattivati
window.addEventListener("pageshow", (e) => {
  if (e.persisted) setPending(null);
});

const passwordInput = document.getElementById("password");
const passwordToggle = document.getElementById("passwordToggle");

passwordToggle.addEventListener("click", () => {
  const visible = passwordInput.type === "password";
  passwordInput.type = visible ? "text" : "password";
  passwordToggle.setAttribute("aria-pressed", visible);
  setIcon(passwordToggle.querySelector("svg"), visible ? "eye-slash" : "eye");
});

document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = passwordInput.value;

  setPending(loginBtn);
  const signal = timeoutSignal();
  try {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      signal,
    });

    if (!res.ok) {
      if (res.status === 429) {
        showError("Troppi tentativi. Riprova tra 5 minuti");
      } else if (res.status >= 500) {
        showError("Errore del server. Riprova tra poco");
      } else {
        showError("Email o password errati");
      }
      setPending(null);
      return;
    }

    const data = await res.json();
    saveToken(data.access_token);
    window.location.href = "../home/home.html";
  } catch {
    showError(
      signal.aborted
        ? "Il server non risponde. Riprova"
        : "Errore di connessione",
    );
    setPending(null);
  }
});

demoBtn.addEventListener("click", async () => {
  setPending(demoBtn);
  const signal = timeoutSignal();
  try {
    const res = await fetch(`${API_BASE_URL}/auth/demo`, {
      method: "POST",
      signal,
    });

    if (!res.ok) {
      showError("Demo momentaneamente non disponibile");
      setPending(null);
      return;
    }

    const data = await res.json();
    saveToken(data.access_token);
    window.location.href = "../home/home.html";
  } catch {
    showError(
      signal.aborted
        ? "Il server non risponde. Riprova"
        : "Errore di connessione",
    );
    setPending(null);
  }
});
