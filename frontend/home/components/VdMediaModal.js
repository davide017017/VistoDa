import { openDialog, setupDialog } from "../../shared/dialog.js";
import { icon } from "../../shared/icon.js";
import { fetchTmdbInfo } from "../../shared/infoService.js";
import { STATUS_LABELS, TMDB_TYPE_LABELS } from "../../shared/labels.js";

class VdMediaModal extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <dialog class="vd-dialog" id="mediaModal" aria-labelledby="mediaModalTitle">
        <div class="vd-dialog__panel">
          <header class="vd-dialog__header">
            <h2 class="vd-dialog__title vd-dialog__title--main" id="mediaModalTitle"></h2>
            <button type="button" class="vd-button vd-button--icon" data-dialog-close aria-label="Chiudi">
              ${icon("x-lg")}
            </button>
          </header>

          <div class="vd-dialog__body vd-media-form">
            <section class="vd-media-form__required">
              <h3 class="vd-media-form__section vd-media-form__section--required">Obbligatori</h3>

              <div>
                <label for="mediaTitle" class="vd-field__label vd-field__label--caps">Titolo</label>
                <input id="mediaTitle" class="vd-field__control vd-field__control--outlined" placeholder="Es. Inception" aria-describedby="mediaTitleError" />
                <p class="vd-field__error" id="mediaTitleError" hidden></p>
                <div class="vd-picker__link vd-edit-only">
                  <span class="vd-picker__linked" id="tmdbLinked" hidden></span>
                  <button type="button" class="vd-button vd-button--outline vd-button--small" id="tmdbSearch"></button>
                  <button type="button" class="vd-button vd-button--neutral" id="tmdbUnlink" hidden>Scollega</button>
                </div>
              </div>

              <div role="group" aria-labelledby="mediaTypeLabel" aria-describedby="mediaTypeError">
                <span id="mediaTypeLabel" class="vd-field__label vd-field__label--caps">Tipo</span>
                <div id="mediaTypePills" class="vd-pills">
                  ${this.renderPill("film", "Film", "film")}
                  ${this.renderPill("serie", "Serie", "tv")}
                  ${this.renderPill("anime", "Anime", "play-circle")}
                  ${this.renderPill("standup", "Stand-up", "mic")}
                </div>
                <p class="vd-field__error" id="mediaTypeError" hidden></p>
              </div>

              <div role="group" aria-labelledby="mediaStatusLabel" aria-describedby="mediaStatusError">
                <span id="mediaStatusLabel" class="vd-field__label vd-field__label--caps">Stato</span>
                <div id="mediaStatusPills" class="vd-pills">
                  ${this.renderPill("completed", STATUS_LABELS.completed, "check")}
                  ${this.renderPill("watching", STATUS_LABELS.watching, "eye")}
                  ${this.renderPill("recommended", STATUS_LABELS.recommended, "star")}
                </div>
                <p class="vd-field__error" id="mediaStatusError" hidden></p>
              </div>
            </section>

            <h3 class="vd-media-form__section">Facoltativi</h3>

            <div>
              <label for="mediaRating" class="vd-field__label vd-field__label--caps">
                <span class="vd-media-form__rating-icon">${icon("star-fill")}</span>
                Rating (1–10)
              </label>
              <div class="vd-counter">
                <button type="button" id="mediaRatingMinus" class="vd-counter__button" aria-label="Diminuisci voto">−</button>
                <input id="mediaRating" type="number" inputmode="decimal" step="0.1" min="1" max="10" class="vd-field__control vd-field__control--outlined vd-counter__input" placeholder="–" />
                <button type="button" id="mediaRatingPlus" class="vd-counter__button" aria-label="Aumenta voto">+</button>
              </div>
            </div>

            <div role="group" aria-labelledby="vistoLabel">
              <span id="vistoLabel" class="vd-field__label vd-field__label--caps">
                <span class="vd-media-form__seen-icon">${icon("eye-fill")}</span>
                Visto il
              </span>
              <div class="vd-media-form__date">
                  <div class="vd-media-form__date-part">
                    <label for="vistoGiorno" class="vd-media-form__hint">Giorno</label>
                    <div class="vd-counter vd-counter--compact">
                      <button type="button" id="vistoGiornoMinus" class="vd-counter__button" aria-label="Diminuisci giorno">−</button>
                      <input id="vistoGiorno" type="number" inputmode="numeric" min="1" max="31" class="vd-field__control vd-field__control--outlined vd-counter__input" placeholder="–" aria-describedby="vistoError" />
                      <button type="button" id="vistoGiornoPlus" class="vd-counter__button" aria-label="Aumenta giorno">+</button>
                    </div>
                  </div>
                  <div class="vd-media-form__date-part">
                    <label for="vistoMese" class="vd-media-form__hint">Mese</label>
                    <div class="vd-counter vd-counter--compact">
                      <button type="button" id="vistoMeseMinus" class="vd-counter__button" aria-label="Diminuisci mese">−</button>
                      <input id="vistoMese" type="number" inputmode="numeric" min="1" max="12" class="vd-field__control vd-field__control--outlined vd-counter__input" placeholder="–" aria-describedby="vistoError" />
                      <button type="button" id="vistoMesePlus" class="vd-counter__button" aria-label="Aumenta mese">+</button>
                    </div>
                  </div>
                  <div class="vd-media-form__date-part">
                    <label for="vistoAnno" class="vd-media-form__hint">Anno</label>
                    <div class="vd-counter vd-counter--compact">
                      <button type="button" id="vistoAnnoMinus" class="vd-counter__button" aria-label="Diminuisci anno">−</button>
                      <input id="vistoAnno" type="number" inputmode="numeric" min="1900" max="2100" class="vd-field__control vd-field__control--outlined vd-counter__input" placeholder="–" aria-describedby="vistoError" />
                      <button type="button" id="vistoAnnoPlus" class="vd-counter__button" aria-label="Aumenta anno">+</button>
                    </div>
                  </div>
              </div>
              <p class="vd-field__error" id="vistoError" hidden></p>
            </div>

            <div>
              <label for="mediaNotes" class="vd-field__label vd-field__label--caps">Note</label>
              <textarea id="mediaNotes" class="vd-field__control vd-field__control--outlined vd-media-form__notes" rows="2" placeholder="Scrivi qualcosa..."></textarea>
            </div>

            <details class="vd-media-form__advanced" id="advanced">
              <summary class="vd-media-form__toggle" id="advancedToggle">Dati manuali</summary>
              <p class="vd-media-form__hint">Compila solo se il titolo non è presente su TMDB</p>
              <label for="mediaYear" class="vd-field__label vd-field__label--caps">Anno uscita</label>
              <div class="vd-counter">
                <button type="button" id="mediaYearMinus" class="vd-counter__button" aria-label="Diminuisci anno di uscita">−</button>
                <input id="mediaYear" type="number" inputmode="numeric" min="1900" max="2100" class="vd-field__control vd-field__control--outlined vd-counter__input" placeholder="–" />
                <button type="button" id="mediaYearPlus" class="vd-counter__button" aria-label="Aumenta anno di uscita">+</button>
              </div>
            </details>
          </div>

          <footer class="vd-dialog__footer">
            <button type="button" class="vd-button vd-button--neutral" data-dialog-close>Annulla</button>
            <button type="button" class="vd-button vd-button--save" id="mediaSave"></button>
          </footer>
        </div>
      </dialog>
    `;
    this.initLogic();
  }

  renderPill(value, label, iconName) {
    return `<button type="button" class="vd-pill" aria-pressed="false" data-value="${value}">${icon(iconName)}<span>${label}</span></button>`;
  }

  initLogic() {
    this._dialog = this.querySelector("#mediaModal");
    setupDialog(this._dialog);
    this._currentId = null;
    this._selectedType = null;
    this._selectedStatus = null;
    this._saving = false;
    this._setLink(null);
    this.querySelector("#tmdbSearch").addEventListener("click", () =>
      this._searchTmdb(),
    );
    this.querySelector("#tmdbUnlink").addEventListener("click", () => {
      this._setLink(null);
      this.querySelector("#tmdbSearch").focus();
    });

    const handlePills = (containerId, errorId, setter) => {
      this.querySelectorAll(`#${containerId} .vd-pill`).forEach((btn) => {
        btn.addEventListener("click", () => {
          this._selectPill(containerId, btn);
          this._setError(errorId, "");
          setter(btn.dataset.value);
        });
      });
    };
    handlePills(
      "mediaTypePills",
      "mediaTypeError",
      (val) => (this._selectedType = val),
    );
    handlePills(
      "mediaStatusPills",
      "mediaStatusError",
      (val) => (this._selectedStatus = val),
    );

    this.querySelector("#mediaTitle").addEventListener("input", () =>
      this._setError("mediaTitleError", ""),
    );
    this.querySelector(".vd-media-form__date").addEventListener("input", () =>
      this._setError("vistoError", ""),
    );

    const setupCounter = (
      inputId,
      minusId,
      plusId,
      min,
      max,
      step,
      startVal,
    ) => {
      const input = this.querySelector(inputId);
      const minus = this.querySelector(minusId);
      const plus = this.querySelector(plusId);

      // aria-disabled e non disabled: da tastiera il focus resta sul pulsante
      const updateLimits = () => {
        const val = parseFloat(input.value);
        plus.setAttribute("aria-disabled", val >= max);
        minus.setAttribute("aria-disabled", val <= min);
      };

      const change = (delta) => {
        const v = parseFloat(input.value);
        input.value = isNaN(v)
          ? startVal
          : Math.min(max, Math.max(min, parseFloat((v + delta).toFixed(2))));
        input.dispatchEvent(new Event("input", { bubbles: true }));
      };

      minus.addEventListener("click", () => change(-step));
      plus.addEventListener("click", () => change(step));
      input.addEventListener("input", updateLimits);
    };

    const currentYear = new Date().getFullYear();
    setupCounter(
      "#mediaRating",
      "#mediaRatingMinus",
      "#mediaRatingPlus",
      1,
      10,
      0.1,
      6,
    );
    setupCounter(
      "#mediaYear",
      "#mediaYearMinus",
      "#mediaYearPlus",
      1900,
      currentYear,
      1,
      currentYear,
    );
    setupCounter(
      "#vistoAnno",
      "#vistoAnnoMinus",
      "#vistoAnnoPlus",
      1900,
      currentYear,
      1,
      currentYear,
    );
    setupCounter("#vistoMese", "#vistoMeseMinus", "#vistoMesePlus", 1, 12, 1, 1);
    setupCounter(
      "#vistoGiorno",
      "#vistoGiornoMinus",
      "#vistoGiornoPlus",
      1,
      31,
      1,
      1,
    );

    this.querySelector("#mediaSave").addEventListener("click", () => {
      if (this._saving) return;
      const title = this.querySelector("#mediaTitle").value.trim();
      const rating = this.querySelector("#mediaRating").value || null;
      const year = this.querySelector("#mediaYear").value || null;
      const notes = this.querySelector("#mediaNotes").value || null;

      const vistoAnno = this.querySelector("#vistoAnno").value.trim();
      const vistoMese = this.querySelector("#vistoMese").value.trim();
      const vistoGiorno = this.querySelector("#vistoGiorno").value.trim();
      let visto_il = null;
      if (vistoAnno) {
        visto_il = vistoAnno;
        if (vistoMese) {
          visto_il += "-" + vistoMese.padStart(2, "0");
          if (vistoGiorno) visto_il += "-" + vistoGiorno.padStart(2, "0");
        }
      }

      this._setError("mediaTitleError", title ? "" : "Inserisci il titolo");
      this._setError(
        "mediaTypeError",
        this._selectedType ? "" : "Scegli il tipo",
      );
      this._setError(
        "mediaStatusError",
        this._selectedStatus ? "" : "Scegli lo stato",
      );
      const incompleteDate =
        (vistoGiorno && !vistoMese) || (vistoMese && !vistoAnno);
      this._setError(
        "vistoError",
        incompleteDate
          ? "Data incompleta. Inserisci solo l'anno, mese e anno, oppure la data intera."
          : "",
      );
      if (this._focusFirstError()) return;

      const detail = {
        title,
        type: this._selectedType,
        status: this._selectedStatus,
        year: year ? parseInt(year) : null,
        rating: rating ? parseFloat(rating) : null,
        notes,
        visto_il,
        tmdb_id: this._link?.tmdb_id ?? null,
        tmdb_type: this._link?.tmdb_type ?? null,
      };

      this._setSaving(true);

      if (this._currentId) {
        detail.id = this._currentId;
        document.dispatchEvent(
          new CustomEvent("edit-media", { detail, bubbles: true }),
        );
      } else {
        document.dispatchEvent(
          new CustomEvent("create-media", { detail, bubbles: true }),
        );
      }
    });
  }

  // Collegamento a TMDB: { tmdb_id, tmdb_type }, oppure null
  _setLink(link, title = "", year = null) {
    this._link = link;
    const linked = this.querySelector("#tmdbLinked");
    linked.hidden = !link;
    linked.textContent = link
      ? "Collegato a: " +
        [title, year, TMDB_TYPE_LABELS[link.tmdb_type]].filter(Boolean).join(" · ")
      : "";
    this.querySelector("#tmdbUnlink").hidden = !link;
    this.querySelector("#tmdbSearch").textContent = link
      ? "Cambia"
      : "Cerca su TMDB";
  }

  // Il nome della scheda collegata non è nel database: lo dà TMDB
  async _loadLink({ tmdb_id, tmdb_type }) {
    if (!tmdb_id) return;
    const link = { tmdb_id, tmdb_type };
    this._setLink(link, "scheda TMDB");
    const info = await fetchTmdbInfo(link).catch(() => null);
    if (info && this._link === link) this._setLink(link, info.title, info.year);
  }

  _searchTmdb() {
    const title = this.querySelector("#mediaTitle");
    const year = this.querySelector("#mediaYear");
    document.querySelector("vd-tmdb-picker").open(
      {
        title: title.value.trim(),
        type: this._selectedType,
        year: parseInt(year.value) || null,
      },
      {
        onPick: (choice) => {
          title.value = choice.title;
          year.value = choice.year ?? "";
          this._setError("mediaTitleError", "");
          this._refreshCounters();
          this.querySelector("#advanced").open = Boolean(choice.year);
          const { tmdb_id, tmdb_type } = choice;
          this._setLink({ tmdb_id, tmdb_type }, choice.title, choice.year);
        },
      },
    );
  }

  _setSaving(saving) {
    this._saving = saving;
    const btn = this.querySelector("#mediaSave");
    btn.setAttribute("aria-disabled", saving);
    btn.textContent = saving
      ? "Salvataggio…"
      : this._currentId
        ? "Salva modifiche"
        : "Crea";
  }

  // Messaggio accanto al campo; vuoto per toglierlo
  _setError(errorId, message) {
    const error = this.querySelector(`#${errorId}`);
    error.textContent = message;
    error.hidden = !message;
    this.querySelectorAll(`input[aria-describedby="${errorId}"]`).forEach((i) =>
      i.setAttribute("aria-invalid", Boolean(message)),
    );
  }

  _focusFirstError() {
    const error = this.querySelector(".vd-field__error:not([hidden])");
    // Per la data, la parte che manca
    error?.parentElement
      .querySelector(
        ".vd-pill, #mediaTitle, #vistoMese:placeholder-shown, #vistoAnno:placeholder-shown",
      )
      .focus();
    return Boolean(error);
  }

  // Esito del salvataggio: la finestra si chiude solo se è riuscito
  confirmSuccess() {
    if (!this._saving) return;
    this._setSaving(false);
    this._dialog.close();
  }

  confirmError() {
    this._setSaving(false);
  }

  _selectPill(containerId, activeBtn) {
    this.querySelectorAll(`#${containerId} .vd-pill`).forEach((b) =>
      b.setAttribute("aria-pressed", b === activeBtn),
    );
  }

  _resetFields() {
    this._setSaving(false);
    [
      "#mediaTitle",
      "#mediaRating",
      "#mediaYear",
      "#mediaNotes",
      "#vistoAnno",
      "#vistoMese",
      "#vistoGiorno",
    ].forEach((id) => {
      this.querySelector(id).value = "";
    });
    this._setLink(null);
    this._selectedType = null;
    this._selectedStatus = null;
    this._selectPill("mediaTypePills", null);
    this._selectPill("mediaStatusPills", null);
    ["mediaTitleError", "mediaTypeError", "mediaStatusError", "vistoError"]
      .forEach((id) => this._setError(id, ""));
    this.querySelector("#advanced").open = false;
  }

  // Riallinea i pulsanti +/− ai valori appena caricati
  _refreshCounters() {
    this.querySelectorAll(".vd-counter__input").forEach((input) =>
      input.dispatchEvent(new Event("input")),
    );
  }

  openCreate() {
    this._currentId = null;
    this._resetFields();
    this._refreshCounters();
    this.querySelector("#mediaModalTitle").textContent = "Nuovo";
    this._open();
  }

  openEdit(item) {
    this._currentId = item.id;
    this._resetFields();
    this.querySelector("#mediaModalTitle").textContent = "Modifica";
    this.querySelector("#mediaTitle").value = item.title || "";
    this.querySelector("#mediaRating").value = item.rating || "";
    this.querySelector("#mediaYear").value = item.year || "";
    this.querySelector("#mediaNotes").value = item.notes || "";

    const vistoParts = (item.visto_il || "").split("-");
    this.querySelector("#vistoAnno").value = vistoParts[0] || "";
    this.querySelector("#vistoMese").value = vistoParts[1]
      ? parseInt(vistoParts[1])
      : "";
    this.querySelector("#vistoGiorno").value = vistoParts[2]
      ? parseInt(vistoParts[2])
      : "";
    this._refreshCounters();

    this.querySelector("#advanced").open = Boolean(item.year);

    this._selectedType = item.type || null;
    this._selectedStatus = item.status || null;
    const typeBtn = this.querySelector(
      `#mediaTypePills   [data-value="${item.type}"]`,
    );
    const statusBtn = this.querySelector(
      `#mediaStatusPills [data-value="${item.status}"]`,
    );
    if (typeBtn) this._selectPill("mediaTypePills", typeBtn);
    if (statusBtn) this._selectPill("mediaStatusPills", statusBtn);
    this._loadLink(item);
    this._open();
  }

  _open() {
    openDialog(this._dialog);
    this.querySelector(".vd-media-form").scrollTop = 0;
  }
}

customElements.define("vd-media-modal", VdMediaModal);
