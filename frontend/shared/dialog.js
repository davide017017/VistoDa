import { moveToast } from "./toast.js";

// Finestre aperte, l'ultima è quella in primo piano
const openDialogs = [];
const root = document.documentElement;

// Collega chiusura, clic fuori e pulsanti [data-dialog-close].
// Esc e ritorno del focus li gestisce <dialog>.
export function setupDialog(dialog) {
  let pressedOutside = false;

  dialog.addEventListener("mousedown", (e) => {
    pressedOutside = e.target === dialog;
  });
  // Fuori conta solo se il clic inizia e finisce lì: selezionare un testo
  // trascinando oltre il bordo non chiude
  dialog.addEventListener("click", (e) => {
    const clickedOutside = pressedOutside && e.target === dialog;
    pressedOutside = false;
    if (clickedOutside || e.target.closest("[data-dialog-close]")) {
      dialog.close();
    }
  });
  dialog.addEventListener("close", () => {
    openDialogs.splice(openDialogs.indexOf(dialog), 1);
    update();
  });
}

export function openDialog(dialog) {
  if (dialog.open) return;
  if (!openDialogs.length) {
    const scrollbar = window.innerWidth - root.clientWidth;
    root.style.setProperty("--vd-scrollbar", `${scrollbar}px`);
  }
  dialog.showModal();
  openDialogs.push(dialog);
  update();
}

// Chiude la finestra in primo piano, se c'è
export function closeTopDialog() {
  const top = openDialogs.at(-1);
  top?.close();
  return Boolean(top);
}

function update() {
  root.classList.toggle("vd-scroll-locked", openDialogs.length > 0);
  moveToast(openDialogs.at(-1) ?? document.body);
}
