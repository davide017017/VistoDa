import { openDialog, setupDialog } from "../../shared/dialog.js";
import { icon } from "../../shared/icon.js";

class VdNickNameModal extends HTMLElement {
  connectedCallback() {
    this._user = null;

    this.innerHTML = `
      <dialog class="vd-dialog vd-dialog--narrow" id="nickNameModal" aria-labelledby="vnm-title">
        <div class="vd-dialog__panel">
          <header class="vd-dialog__header">
            <h2 class="vd-dialog__title vd-dialog__title--main" id="vnm-title">Profilo</h2>
            <button type="button" class="vd-button vd-button--icon" data-dialog-close aria-label="Chiudi">
              ${icon("x-lg")}
            </button>
          </header>

          <div class="vd-dialog__body">
            <div class="vd-profile__nick">
              <span id="vnm-nickname" class="vd-profile__name"></span>
              <span id="vnm-badge" class="vd-badge" hidden>demo</span>
              <div class="vd-profile__actions" id="vnm-actions"></div>
            </div>

            <h3 class="vd-profile__heading">Statistiche</h3>
            <box-statistiche id="vnm-stats"></box-statistiche>
          </div>

          <footer class="vd-dialog__footer">
            <button type="button" class="vd-button vd-button--neutral" data-dialog-close>Chiudi</button>
          </footer>
        </div>
      </dialog>
    `;

    this._dialog = this.querySelector("#nickNameModal");
    setupDialog(this._dialog);
    this._showEditButton();
  }

  // ── Pulsante di modifica (assente nella demo) ───────────────────
  _showEditButton() {
    const actionsEl = this.querySelector("#vnm-actions");
    actionsEl.innerHTML = this._user?.is_demo
      ? ""
      : `<button type="button" class="vd-button vd-button--icon" id="vnm-edit-btn" title="Modifica nickname" aria-label="Modifica nickname">
          ${icon("pencil")}
        </button>`;
    this.querySelector("#vnm-edit-btn")?.addEventListener("click", () =>
      this._enterEditMode(),
    );
  }

  // ── Entra in modalità modifica ──────────────────────────────────
  _enterEditMode() {
    const nickEl = this.querySelector("#vnm-nickname");
    const badgeEl = this.querySelector("#vnm-badge");
    const actionsEl = this.querySelector("#vnm-actions");

    nickEl.hidden = true;
    badgeEl.hidden = true;

    const input = document.createElement("input");
    input.type = "text";
    input.className = "vd-profile__input";
    input.setAttribute("aria-label", "Nickname");
    input.id = "vnm-edit-input";
    input.value = this._user?.nickname ?? "";
    input.maxLength = 30;
    nickEl.parentNode.insertBefore(input, nickEl);
    input.focus();
    input.select();

    actionsEl.innerHTML = `
      <button type="button" class="vd-button vd-button--icon" id="vnm-confirm-btn" title="Conferma" aria-label="Conferma">
        ${icon("check2")}
      </button>
      <button type="button" class="vd-button vd-button--icon" id="vnm-cancel-btn" title="Annulla" aria-label="Annulla">
        ${icon("x-lg")}
      </button>
    `;

    this.querySelector("#vnm-confirm-btn").addEventListener("click", () =>
      this._submitEdit(),
    );
    this.querySelector("#vnm-cancel-btn").addEventListener("click", () =>
      this._exitEditMode(),
    );
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") this._submitEdit();
      if (e.key === "Escape") {
        e.preventDefault(); // Esc annulla la modifica, non chiude la finestra
        this._exitEditMode();
      }
    });
  }

  // ── Esce dalla modalità modifica, ripristina view ───────────────
  _exitEditMode() {
    const input = this.querySelector("#vnm-edit-input");
    if (input) input.remove();

    const nickEl = this.querySelector("#vnm-nickname");
    nickEl.textContent = this._user?.nickname ?? "";
    nickEl.hidden = false;
    this.querySelector("#vnm-badge").hidden = !this._user?.is_demo;

    this._showEditButton();
    this.querySelector("#vnm-edit-btn")?.focus();
  }

  // ── Valida e dispatcha l'evento ─────────────────────────────────
  _submitEdit() {
    const input = this.querySelector("#vnm-edit-input");
    const nickname = (input?.value ?? "").trim();
    if (nickname.length < 2) return;

    const confirmBtn = this.querySelector("#vnm-confirm-btn");
    if (confirmBtn) {
      confirmBtn.disabled = true;
      confirmBtn.innerHTML =
        '<span class="vd-spinner" role="status" aria-label="Salvataggio"></span>';
    }

    this.dispatchEvent(
      new CustomEvent("update-nickname", {
        bubbles: true,
        detail: { nickname },
      }),
    );
  }

  // ── API pubblica: apertura modale ───────────────────────────────
  open(user) {
    this._user = user;

    this._exitEditMode();
    openDialog(this._dialog);
  }

  // ── API pubblica: risposta dal controller ───────────────────────
  confirmSuccess(nickname) {
    this._user = { ...this._user, nickname };
    this._exitEditMode();
  }

  confirmError() {
    const confirmBtn = this.querySelector("#vnm-confirm-btn");
    if (confirmBtn) {
      confirmBtn.disabled = false;
      confirmBtn.innerHTML = icon("check2");
    }
  }
}

customElements.define("vd-nick-name-modal", VdNickNameModal);
