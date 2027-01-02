import { icon, setIcon } from "../../shared/icon.js";
import { fetchMedia } from "../services/mediaService.js";
import { fetchTmdbInfo } from "../../shared/infoService.js";

const LABEL = "TMDB Check";

class VdTmdbCheckButton extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="vd-tool">
        <button type="button" id="tmdbCheckBtn" class="vd-tool__button">
          ${icon("search")}
          <span class="vd-tool__label">${LABEL}</span>
          <span class="vd-tool__percent"></span>
        </button>
        <button type="button" id="tmdbAbortBtn" class="vd-tool__abort" title="Interrompi" aria-label="Interrompi" hidden>
          ${icon("x")}
        </button>
        <div class="vd-tool__bar"></div>
      </div>
      <vd-tmdb-report-modal></vd-tmdb-report-modal>
    `;

    this._aborted = false;
    this.querySelector("#tmdbAbortBtn").addEventListener("click", () => {
      this._aborted = true;
      this.querySelector("#tmdbCheckBtn").focus();
    });
    this.querySelector("#tmdbCheckBtn").addEventListener("click", () =>
      this._check(),
    );
  }

  // state: "loading", "success", "error" oppure "" a riposo
  _setState(state, iconName, text) {
    const btn = this.querySelector("#tmdbCheckBtn");
    const tool = this.querySelector(".vd-tool");
    if (state) tool.dataset.state = state;
    else delete tool.dataset.state;
    btn.ariaDisabled = String(Boolean(state));
    this.querySelector("#tmdbAbortBtn").hidden = state !== "loading";
    setIcon(btn.querySelector(".vd-icon"), iconName);
    this._setLabel(text);
    this._setProgress(0);
  }

  _setLabel(text) {
    this.querySelector(".vd-tool__label").textContent = text;
  }

  _setProgress(percent) {
    this.querySelector(".vd-tool__percent").textContent = percent
      ? `${percent}%`
      : "";
    this.querySelector(".vd-tool__bar").style.setProperty(
      "--vd-tool-progress",
      `${percent}%`,
    );
  }

  async _check() {
    if (this.querySelector(".vd-tool").dataset.state) return;

    // Mostra l'esito, poi torna a riposo
    const finish = (state, iconName, text, delay) => {
      this._setState(state, iconName, text);
      setTimeout(() => this._setState("", "search", LABEL), delay);
    };

    this._aborted = false;
    this._setState("loading", "search", "Caricamento media...");

    try {
      const media = await fetchMedia();
      if (!media.length) {
        finish("error", "x", "Nessun media trovato", 3000);
        return;
      }

      const notFound = [];
      const toCheck = [];
      let errors = 0;
      for (const [i, item] of media.entries()) {
        if (this._aborted) {
          const text = `Interrotto — ${i} / ${media.length}`;
          finish("error", "slash-circle", text, 3000);
          return;
        }

        this._setProgress(Math.round(((i + 1) / media.length) * 100));
        this._setLabel(`Controllo ${i + 1} / ${media.length}...`);
        try {
          const info = await fetchTmdbInfo(item);
          if (!info) notFound.push(item);
          else if (info.doubts.length) {
            toCheck.push({ ...item, doubts: info.doubts });
          }
        } catch {
          errors++;
        }
      }

      const found = media.length - notFound.length - errors;
      const report = { found, notFound, toCheck, errors };
      this.querySelector("vd-tmdb-report-modal").show(report);
      if (errors) {
        finish("error", "x", `TMDB non ha risposto per ${errors} titoli`, 4000);
      } else {
        const text = `Check OK — ${found} / ${media.length}`;
        finish("success", "check2", text, 4000);
      }
    } catch (err) {
      finish("error", "x", "Errore: " + err.message, 3000);
    }
  }
}

customElements.define("vd-tmdb-check-button", VdTmdbCheckButton);
