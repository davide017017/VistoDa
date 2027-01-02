import { openDialog, setupDialog } from "../../shared/dialog.js";
import { icon } from "../../shared/icon.js";
import { escapeHtml } from "../../shared/escapeHtml.js";

class VdTmdbReportModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <dialog class="vd-dialog vd-dialog--narrow" id="vdTmdbReport" aria-labelledby="vd-tr-header">
        <div class="vd-dialog__panel">
          <header class="vd-dialog__header">
            <h2 class="vd-dialog__title" id="vd-tr-header">TMDB Check</h2>
            <button type="button" class="vd-button vd-button--icon" data-dialog-close aria-label="Chiudi">
              ${icon("x-lg")}
            </button>
          </header>
          <div class="vd-dialog__body" id="vd-tr-body"></div>
          <footer class="vd-dialog__footer">
            <button type="button" class="vd-button vd-button--neutral" data-dialog-close>Chiudi</button>
          </footer>
        </div>
      </dialog>
    `;

    this._dialog = this.querySelector("#vdTmdbReport");
    setupDialog(this._dialog);
  }

  show({ found, notFound }) {
    const total = found + notFound.length;
    const pct = total > 0 ? Math.round((found / total) * 100) : 0;

    this.querySelector("#vd-tr-header").textContent =
      `TMDB Check — ${total} media`;

    const notFoundHtml =
      notFound.length === 0
        ? `<p class="vd-report__empty">Tutti i media sono stati trovati</p>`
        : `<ul class="vd-report__list">${notFound
            .map(
              (item) => `
              <li class="vd-report__item">
                <span class="vd-report__title">${escapeHtml(item.title)}</span>
                <span class="vd-badge">${escapeHtml(item.type)}</span>
              </li>`,
            )
            .join("")}</ul>`;

    this.querySelector("#vd-tr-body").innerHTML = `
      <h3 class="vd-report__label vd-report__label--found">${icon("check2")} Trovati</h3>
      <p class="vd-report__result">
        <span>${found} / ${total}</span>
        <span class="vd-report__percent">${pct}%</span>
      </p>
      <h3 class="vd-report__label vd-report__label--missing">
        ${icon("x")} Non trovati${notFound.length ? ` (${notFound.length})` : ""}
      </h3>
      ${notFoundHtml}
    `;

    openDialog(this._dialog);
  }
}

customElements.define("vd-tmdb-report-modal", VdTmdbReportModal);
