import { icon } from "./icon.js";

const DURATION = 5000;

const toast = document.createElement("div");
toast.className = "vd-toast";
toast.popover = "manual";
toast.innerHTML = `
  <span class="vd-toast__message" role="alert"></span>
  <button type="button" class="vd-button vd-button--icon" aria-label="Chiudi avviso">
    ${icon("x-lg")}
  </button>
`;
toast.querySelector("button").addEventListener("click", hideToast);
document.body.append(toast);

let timer;

function hideToast() {
  clearTimeout(timer);
  if (toast.matches(":popover-open")) toast.hidePopover();
}

// Con sticky resta finché non la si chiude
export function showToast(message, { error = false, sticky = false } = {}) {
  hideToast();
  toast.classList.toggle("vd-toast--error", error);
  toast.showPopover();
  toast.querySelector(".vd-toast__message").textContent = message;
  if (!sticky) timer = setTimeout(hideToast, DURATION);
}

// Una finestra modale blocca tutto ciò che ha fuori: per restare
// cliccabile la notifica deve stare dentro quella aperta più in alto
export function moveToast(parent) {
  if (toast.parentElement === parent) return;
  const visible = toast.matches(":popover-open");
  parent.append(toast);
  if (visible) toast.showPopover();
}
