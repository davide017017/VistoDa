import { icon } from "../../../shared/icon.js";

class BoxStatistiche extends HTMLElement {
  connectedCallback() {
    this.render();
  }

  render(stats = {}) {
    const {
      totale = 0,
      completati = 0,
      in_corso = 0,
      consigliati = 0,
      film = 0,
      serie = 0,
      anime = 0,
      standup = 0,
      visto7 = 0,
      visto30 = 0,
      visto365 = 0,
    } = stats;

    const pct = (n, tot) => (tot > 0 ? Math.round((n / tot) * 100) : 0);

    this.innerHTML = `
      <!-- STATO -->
      <h4 class="vd-stats__heading">Stato</h4>
      <ul class="vd-stats__rows">
        ${this._row("collection", "Totale", totale, 100, true)}
        ${this._row("check2", "Visti", completati, pct(completati, totale))}
        ${this._row("eye", "In corso", in_corso, pct(in_corso, totale))}
        ${this._row("star", "Consigliati", consigliati, pct(consigliati, totale))}
      </ul>

      <!-- CATEGORIA -->
      <h4 class="vd-stats__heading">Categoria</h4>
      <ul class="vd-stats__rows">
        ${this._row("film", "Film", film, pct(film, totale))}
        ${this._row("tv", "Serie", serie, pct(serie, totale))}
        ${this._row("play-circle", "Anime", anime, pct(anime, totale))}
        ${this._row("mic", "Stand-up", standup, pct(standup, totale))}
      </ul>

      <!-- VISTO IL -->
      <h4 class="vd-stats__heading">Visto il</h4>
      <ul class="vd-stats__rows">
        ${this._row("eye", "7 giorni", visto7, pct(visto7, totale))}
        ${this._row("eye", "30 giorni", visto30, pct(visto30, totale))}
        ${this._row("eye", "365 giorni", visto365, pct(visto365, totale))}
      </ul>
    `;
  }

  _row(iconName, label, value, barPct, isTotal = false) {
    return `
      <li class="vd-stats__row${isTotal ? " vd-stats__row--total" : ""}">
        ${icon(iconName)}
        <span class="vd-stats__label">${label}</span>
        <span class="vd-stats__bar" style="--vd-stats-share:${barPct}%"></span>
        <span class="vd-stats__value">${value}</span>
      </li>
    `;
  }

  computeFromMedia(mediaArray = []) {
    const now = new Date();
    const cutoff = (days) => {
      const d = new Date(now);
      d.setDate(d.getDate() - days);
      return d;
    };
    const c7 = cutoff(7);
    const c30 = cutoff(30);
    const c365 = cutoff(365);

    const parseVisto = (v) => {
      if (!v) return null;
      const [yyyy, mm = "1", dd = "1"] = v.split("-");
      return new Date(parseInt(yyyy), parseInt(mm) - 1, parseInt(dd));
    };

    const stats = {
      totale: mediaArray.length,
      completati: mediaArray.filter((m) => m.status === "completed").length,
      in_corso: mediaArray.filter((m) => m.status === "watching").length,
      consigliati: mediaArray.filter((m) => m.status === "recommended").length,
      film: mediaArray.filter((m) => m.type === "film").length,
      serie: mediaArray.filter((m) => m.type === "serie").length,
      anime: mediaArray.filter((m) => m.type === "anime").length,
      standup: mediaArray.filter((m) => m.type === "standup").length,
      visto7: mediaArray.filter((m) => { const d = parseVisto(m.visto_il); return d && d >= c7; }).length,
      visto30: mediaArray.filter((m) => { const d = parseVisto(m.visto_il); return d && d >= c30; }).length,
      visto365: mediaArray.filter((m) => { const d = parseVisto(m.visto_il); return d && d >= c365; }).length,
    };
    this.render(stats);
  }
}

customElements.define("box-statistiche", BoxStatistiche);
