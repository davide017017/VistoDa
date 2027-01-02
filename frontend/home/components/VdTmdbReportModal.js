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

    this.querySelector("#vd-tr-body").addEventListener("click", (e) => {
      const id = e.target.closest("[data-choose]")?.dataset.choose;
      if (!id) return;
      document.dispatchEvent(new CustomEvent("choose-tmdb", { detail: { id } }));
    });
    document.addEventListener("media-relinked", (e) => {
      if (this._dialog.open) this._resolve(String(e.detail.id));
    });
  }

  // toCheck: trovati, ma l'abbinamento è dubbio. errors: non controllati
  show({ found, notFound, toCheck, errors }) {
    this._counts = { found, notFound: notFound.length, toCheck: toCheck.length };
    this._total = found + notFound.length;

    this.querySelector("#vd-tr-header").textContent =
      `TMDB Check — ${this._total + errors} media`;

    this.querySelector("#vd-tr-body").innerHTML = `
      <h3 class="vd-report__label vd-report__label--found">${icon("check2")} Trovati</h3>
      <p class="vd-report__result">
        <span id="vd-tr-found"></span>
        <span class="vd-report__percent" id="vd-tr-percent"></span>
      </p>
      ${errors ? `<p class="vd-report__empty">${errors} non controllati: TMDB non ha risposto</p>` : ""}
      ${this._section("notFound", `${icon("x")} Non trovati`, notFound)}
      ${this._section("toCheck", `${icon("exclamation-triangle")} Da verificare`, toCheck)}
    `;
    this._updateCounts();
    openDialog(this._dialog);
  }

  _section(name, heading, items) {
    return `
      <section data-section="${name}">
        <h3 class="vd-report__label vd-report__label--missing">${heading} (<span data-count></span>)</h3>
        <ul class="vd-report__list">${items
          .map(
            ({ id, title, type, year, doubts = [] }) => `
            <li class="vd-report__item">
              <span class="vd-report__text">
                <span class="vd-report__title">${escapeHtml(title)}</span>
                <span class="vd-report__reason">${escapeHtml([type, year, ...doubts].filter(Boolean).join(" · "))}</span>
              </span>
              <button type="button" class="vd-button vd-button--outline vd-button--small vd-edit-only" data-choose="${id}" aria-label="Scegli la scheda di ${escapeHtml(title)}">Scegli</button>
            </li>`,
          )
          .join("")}</ul>
      </section>`;
  }

  _updateCounts() {
    const { found } = this._counts;
    const percent = this._total ? Math.round((found / this._total) * 100) : 0;
    this.querySelector("#vd-tr-found").textContent = `${found} / ${this._total}`;
    this.querySelector("#vd-tr-percent").textContent = `${percent}%`;
    this.querySelectorAll("[data-section]").forEach((section) => {
      section.querySelector("[data-count]").textContent =
        this._counts[section.dataset.section];
    });
  }

  // Scheda scelta: la voce esce dall'elenco e il focus passa alla successiva
  _resolve(id) {
    const button = this.querySelector(`[data-choose="${id}"]`);
    if (!button) return;
    const item = button.closest("li");
    const { section } = item.closest("[data-section]").dataset;
    const next = item.nextElementSibling ?? item.previousElementSibling;
    item.remove();
    this._counts[section]--;
    if (section === "notFound") this._counts.found++;
    this._updateCounts();
    (
      next?.querySelector("button") ??
      this.querySelector(".vd-dialog__footer button")
    ).focus();
  }
}

customElements.define("vd-tmdb-report-modal", VdTmdbReportModal);
