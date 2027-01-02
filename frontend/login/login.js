import { saveToken } from "../shared/auth.js";
import { API_BASE_URL } from "../shared/config.js";
import { timeoutSignal } from "../shared/api.js";

function showToast(msg) {
  const toast = document.createElement("div");
  toast.textContent = msg;
  toast.className = "vd-toast vd-toast--center vd-toast--error";
  toast.setAttribute("role", "alert");
  document.body.appendChild(toast);
  requestAnimationFrame(() => toast.classList.add("vd-toast--visible"));
  setTimeout(() => {
    toast.classList.remove("vd-toast--visible");
    toast.addEventListener("transitionend", () => toast.remove());
  }, 3000);
}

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
  passwordToggle
    .querySelector("use")
    .setAttribute(
      "href",
      `../assets/icons/icons.svg#${visible ? "eye-slash" : "eye"}`,
    );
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
        showToast("Troppi tentativi. Riprova tra 5 minuti");
      } else if (res.status >= 500) {
        showToast("Errore del server. Riprova tra poco");
      } else {
        showToast("Email o password errati");
      }
      setPending(null);
      return;
    }

    const data = await res.json();
    saveToken(data.access_token);
    window.location.href = "../home/home.html";
  } catch {
    showToast(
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
      showToast("Demo momentaneamente non disponibile");
      setPending(null);
      return;
    }

    const data = await res.json();
    saveToken(data.access_token);
    window.location.href = "../home/home.html";
  } catch {
    showToast(
      signal.aborted
        ? "Il server non risponde. Riprova"
        : "Errore di connessione",
    );
    setPending(null);
  }
});
