import { openDialog, setupDialog } from "../../shared/dialog.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import { icon } from "../../shared/icon.js";
import { keepSeason, searchTmdb } from "../../shared/infoService.js";
import { TMDB_TYPE_LABELS } from "../../shared/labels.js";

const withYear = (title, year) => (year ? `${title} (${year})` : title);

// Finestra di ricerca su TMDB, unica per modulo, Info e report
class VdTmdbPicker extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <dialog class="vd-dialog" id="tmdbPicker" aria-labelledby="tmdbPickerTitle">
        <div class="vd-dialog__panel">
          <header class="vd-dialog__header">
            <h2 class="vd-dialog__title" id="tmdbPickerTitle">Cerca su TMDB</h2>
            <button type="button" class="vd-button vd-button--icon" data-dialog-close aria-label="Chiudi">
              ${icon("x-lg")}
            </button>
          </header>
          <div class="vd-dialog__body">
            <form class="vd-picker__form" id="tmdbPickerForm">
              <input id="tmdbPickerQuery" class="vd-field__control vd-field__control--outlined" aria-label="Titolo da cercare" placeholder="Es. X-Men (2000)" />
              <button type="submit" class="vd-button vd-button--outline vd-button--small">Cerca</button>
            </form>
            <div id="tmdbPickerResults" aria-live="polite"></div>
            <div class="vd-picker__confirm" id="tmdbPickerConfirm" hidden></div>
          </div>
          <footer class="vd-dialog__footer">
            <button type="button" class="vd-button vd-button--neutral" data-dialog-close>Annulla</button>
            <button type="button" class="vd-button vd-button--neutral" id="tmdbPickerBack" hidden>Indietro</button>
            <button type="button" class="vd-button vd-button--save" id="tmdbPickerSave" hidden>Salva</button>
          </footer>
        </div>
      </dialog>
    `;

    this._dialog = this.querySelector("#tmdbPicker");
    this._results = this.querySelector("#tmdbPickerResults");
    this._query = this.querySelector("#tmdbPickerQuery");
    this._request = 0;
    setupDialog(this._dialog);
    this._dialog.addEventListener("close", () => this._request++);

    this.querySelector("#tmdbPickerForm").addEventListener("submit", (e) => {
      e.preventDefault();
      this._search();
    });
    this._results.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-index]");
      if (btn) this._pick(this._found[btn.dataset.index]);
      if (e.target.closest("[data-retry]")) this._search();
    });
    this.querySelector("#tmdbPickerBack").addEventListener("click", () => {
      if (!this._saving) this._showConfirm(null);
    });
    this.querySelector("#tmdbPickerSave").addEventListener("click", () =>
      this._save(),
    );
  }

  // item: { title, type, year } di partenza.
  // onPick riceve { title, year, tmdb_id, tmdb_type }. Con save, prima di
  // onPick si mostrano i valori vecchi e nuovi e si aspetta il salvataggio.
  open(item, { onPick, save = null }) {
    this._item = item;
    this._onPick = onPick;
    this._saveChoice = save;
    this._setSaving(false);
    this._showConfirm(null);
    this._results.innerHTML = "";
    this._query.value = item.title;
    openDialog(this._dialog);
    if (item.title) this._search();
    else this._query.focus();
  }

  async _search() {
    const title = this._query.value.trim();
    if (!title) return;
    const request = ++this._request;
    this._showStatus('<span class="vd-spinner"></span> Ricerca...');
    try {
      const { type, year } = this._item;
      const found = await searchTmdb({ title, type, year });
      if (request !== this._request) return;
      this._found = found;
      if (found.length) this._showResults();
      else this._showStatus("Nessun risultato. Prova con un altro titolo.");
    } catch {
      if (request !== this._request) return;
      this._showStatus(
        `TMDB non risponde.
         <button type="button" class="vd-button vd-button--neutral" data-retry>Riprova</button>`,
      );
    }
  }

  _showStatus(html) {
    this._results.innerHTML = `<div class="vd-picker__status">${html}</div>`;
  }

  _showResults() {
    this._results.innerHTML = `<ul class="vd-picker__list">${this._found
      .map(({ title, originalTitle, year, mediaType, thumbUrl }, i) => {
        const meta = [
          originalTitle !== title && originalTitle,
          year,
          TMDB_TYPE_LABELS[mediaType],
        ].filter(Boolean);
        return `
          <li>
            <button type="button" class="vd-picker__item" data-index="${i}">
              <span class="vd-picker__poster">
                ${thumbUrl ? `<img src="${escapeHtml(thumbUrl)}" alt="" loading="lazy">` : icon("film")}
              </span>
              <span>
                <span class="vd-picker__title">${escapeHtml(title)}</span>
                <span class="vd-picker__meta">${escapeHtml(meta.join(" · "))}</span>
              </span>
            </button>
          </li>`;
      })
      .join("")}</ul>`;
  }

  _pick(result) {
    const choice = {
      title: keepSeason(this._item.title, result.title),
      year: result.year ?? this._item.year ?? null,
      tmdb_id: result.id,
      tmdb_type: result.mediaType,
    };
    if (this._saveChoice) this._showConfirm(choice);
    else this._finish(choice);
  }

  // Valori vecchi e nuovi; null per tornare ai risultati
  _showConfirm(choice) {
    this._choice = choice;
    const box = this.querySelector("#tmdbPickerConfirm");
    box.hidden = !choice;
    this._results.hidden = Boolean(choice);
    this.querySelector("#tmdbPickerForm").hidden = Boolean(choice);
    this.querySelector("#tmdbPickerBack").hidden = !choice;
    this.querySelector("#tmdbPickerSave").hidden = !choice;
    if (!choice) return;

    const { title, year } = this._item;
    box.innerHTML = `
      <dl class="vd-picker__changes">
        <dt>Prima</dt>
        <dd>${escapeHtml(withYear(title, year))}</dd>
        <dt>Dopo</dt>
        <dd class="vd-picker__new">${escapeHtml(withYear(choice.title, choice.year))}</dd>
      </dl>
      <p class="vd-picker__meta">Voto, note e data restano come sono.</p>
    `;
    this.querySelector("#tmdbPickerSave").focus();
  }

  _setSaving(saving) {
    this._saving = saving;
    const btn = this.querySelector("#tmdbPickerSave");
    btn.setAttribute("aria-disabled", saving);
    btn.textContent = saving ? "Salvataggio…" : "Salva";
  }

  async _save() {
    if (this._saving) return;
    const choice = this._choice;
    this._setSaving(true);
    const saved = await this._saveChoice(choice);
    this._setSaving(false);
    if (saved) this._finish(choice);
  }

  _finish(choice) {
    this._dialog.close();
    this._onPick(choice);
  }
}

customElements.define("vd-tmdb-picker", VdTmdbPicker);
