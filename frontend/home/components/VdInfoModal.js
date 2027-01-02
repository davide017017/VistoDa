import { openDialog, setupDialog } from "../../shared/dialog.js";
import { icon } from "../../shared/icon.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import { fetchTmdbInfo } from "../../shared/infoService.js";

class VdInfoModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <dialog class="vd-dialog" id="infoModal" aria-labelledby="vd-info-header-title">
        <div class="vd-dialog__panel">
          <header class="vd-dialog__header">
            <h2 class="vd-dialog__title" id="vd-info-header-title"></h2>
            <button type="button" class="vd-button vd-button--icon" data-dialog-close aria-label="Chiudi">
              ${icon("x-lg")}
            </button>
          </header>
          <div class="vd-dialog__body" id="vd-info-body" aria-live="polite"></div>
          <footer class="vd-dialog__footer">
            <button type="button" class="vd-button vd-button--outline vd-button--small vd-edit-only" id="vd-info-change">Non è questo? Cambia</button>
            <button type="button" class="vd-button vd-button--neutral" data-dialog-close>Chiudi</button>
          </footer>
        </div>
      </dialog>
    `;

    const dialog = this.querySelector("#infoModal");
    setupDialog(dialog);

    this._request = 0;
    document.addEventListener("open-info-modal", (e) => {
      openDialog(dialog);
      this._load(e.detail);
    });
    // Scelta un'altra scheda: la finestra, se è ancora aperta, si aggiorna
    document.addEventListener("media-relinked", (e) => {
      if (dialog.open && String(e.detail.id) === String(this._item.id)) {
        this._load({ ...this._item, ...e.detail });
      }
    });
    this.querySelector("#vd-info-change").addEventListener("click", () =>
      document.dispatchEvent(
        new CustomEvent("choose-tmdb", { detail: { id: this._item.id } }),
      ),
    );
  }

  async _load(item) {
    this._item = item;
    const request = ++this._request;
    this.querySelector("#vd-info-header-title").textContent = item.title;
    this._showStatus('<span class="vd-spinner"></span>', "Ricerca...");
    try {
      const info = await fetchTmdbInfo(item);
      if (request === this._request) this._showResult(info);
    } catch {
      if (request === this._request) {
        this._showStatus(icon("exclamation-triangle"), "TMDB non risponde");
      }
    }
  }

  _showStatus(symbol, text) {
    this.querySelector("#vd-info-body").innerHTML = `
      <div class="vd-media-info__status">${symbol}<span>${text}</span></div>
    `;
  }

  _showResult(info) {
    if (!info) {
      this._showStatus(icon("search"), "Nessuna info disponibile");
      return;
    }

    const metaParts = [
      info.year ? String(info.year) : null,
      info.rating != null ? `⭐ ${info.rating}` : null,
    ].filter(Boolean);

    const posterHtml = info.posterUrl
      ? `<img src="${escapeHtml(info.posterUrl)}" class="vd-media-info__poster" alt="">`
      : `<div class="vd-media-info__poster">${icon("film")}</div>`;

    this.querySelector("#vd-info-body").innerHTML = `
      <div class="vd-media-info">
        ${posterHtml}
        <div class="vd-media-info__text">
          <h3 class="vd-media-info__title">${escapeHtml(info.title)}</h3>
          ${metaParts.length ? `<p class="vd-media-info__meta">${escapeHtml(metaParts.join(" · "))}</p>` : ""}
          <p class="vd-media-info__overview">${escapeHtml(info.overview || "Nessuna descrizione")}</p>
        </div>
      </div>
    `;
  }
}

customElements.define("vd-info-modal", VdInfoModal);
