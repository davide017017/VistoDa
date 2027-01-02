import { icon, setIcon } from "../../shared/icon.js";

// Attesa dopo l'ultimo tasto prima di aggiornare l'elenco
const SEARCH_DELAY = 180;

const TYPES = [
  ["all", "", "grid", "Tutti i tipi"],
  ["film", "Film", "film"],
  ["serie", "Serie", "tv"],
  ["anime", "Anime", "play-circle"],
  ["standup", "Stand-up", "mic"],
];

const STATUSES = [
  ["all", "", "grid", "Tutti gli stati"],
  ["completed", "Visti", "check"],
  ["watching", "In corso", "eye"],
  ["recommended", "Consigliati", "star"],
];

// Gruppi di ordinamenti: [valore, colore, icone, nome]
const SORTS = [
  [["default", "highlight", ["clock"], "Ordine predefinito"]],
  [
    ["rating_desc", "rating", ["star", "arrow-down"], "Voto, dal più alto"],
    ["rating_asc", "rating", ["star", "arrow-up"], "Voto, dal più basso"],
    [
      "tmdb_rating_desc",
      "tmdb",
      ["camera-video", "arrow-down"],
      "Voto TMDB, dal più alto",
    ],
    [
      "tmdb_rating_asc",
      "tmdb",
      ["camera-video", "arrow-up"],
      "Voto TMDB, dal più basso",
    ],
  ],
  [
    [
      "visto_il_desc",
      "seen",
      ["eye-fill", "arrow-down"],
      "Visto il, dal più recente",
    ],
    [
      "visto_il_asc",
      "seen",
      ["eye-fill", "arrow-up"],
      "Visto il, dal meno recente",
    ],
  ],
  [
    ["year_desc", "year", ["calendar", "arrow-down"], "Anno, dal più recente"],
    ["year_asc", "year", ["calendar", "arrow-up"], "Anno, dal meno recente"],
  ],
  [
    [
      "year_mismatch",
      "mismatch",
      ["exclamation-triangle"],
      "Solo con anno diverso da TMDB",
    ],
  ],
];

class VdFilters extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="vd-filters">
        <div id="typeFilters" class="vd-filters__row" role="group" aria-label="Tipo">
          ${TYPES.map(this.renderPill).join("")}
        </div>

        <div id="statusFilters" class="vd-filters__row" role="group" aria-label="Stato">
          ${STATUSES.map(this.renderPill).join("")}
        </div>

        <div class="vd-search">
          <span class="vd-search__icon">${icon("search")}</span>
          <input id="searchInput" type="text" class="vd-search__input" placeholder="Cerca..." aria-label="Cerca per titolo" />
          <button type="button" id="searchClear" class="vd-button vd-button--icon vd-search__clear" aria-label="Cancella ricerca" hidden>
            ${icon("x-lg")}
          </button>
        </div>

        <div id="sortFilters" class="vd-filters__sorts" role="group" aria-label="Ordinamento">
          ${SORTS.map((group) => `<div class="vd-filters__sort-group">${group.map(this.renderSort).join("")}</div>`).join("")}
        </div>
      </div>
    `;

    let selectedType = "all";
    let selectedStatus = "all";
    let selectedSort = "default";
    let searchQuery = "";
    let searchTimer;

    const emit = () => {
      clearTimeout(searchTimer);
      this.dispatchEvent(
        new CustomEvent("filters-change", {
          detail: {
            type: selectedType,
            status: selectedStatus,
            search: searchQuery,
            sort: selectedSort,
          },
          bubbles: true,
        }),
      );
    };

    const handleGroup = (groupId, setter) => {
      const buttons = this.querySelectorAll(`#${groupId} button`);
      buttons.forEach((btn) => {
        btn.addEventListener("click", () => {
          buttons.forEach((b) => b.setAttribute("aria-pressed", b === btn));
          setter(btn);
          emit();
        });
      });
      buttons[0].setAttribute("aria-pressed", true);
    };

    handleGroup("typeFilters", (btn) => (selectedType = btn.dataset.value));
    handleGroup("statusFilters", (btn) => (selectedStatus = btn.dataset.value));
    handleGroup("sortFilters", (btn) => (selectedSort = btn.dataset.sort));

    const searchInput = this.querySelector("#searchInput");
    const clearBtn = this.querySelector("#searchClear");

    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      clearBtn.hidden = !searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(emit, SEARCH_DELAY);
    });

    clearBtn.addEventListener("click", () => {
      searchInput.value = "";
      searchQuery = "";
      clearBtn.hidden = true;
      searchInput.focus();
      emit();
    });
  }

  renderPill([value, label, iconName, ariaLabel]) {
    return `
      <button type="button" class="vd-pill${label ? "" : " vd-pill--icon"}" aria-pressed="false" data-value="${value}"
              ${ariaLabel ? `aria-label="${ariaLabel}"` : ""}>
        ${icon(iconName)}
        ${label ? `<span class="vd-pill__label">${label}</span>` : ""}
      </button>
    `;
  }

  renderSort([value, color, icons, label]) {
    return `
      <button type="button" class="vd-sort vd-sort--${color}" aria-pressed="false" data-sort="${value}"
              aria-label="${label}" title="${label}">
        ${icons.map((name) => icon(name)).join("")}
      </button>
    `;
  }

  setTmdbSortLoading(loading) {
    this.querySelectorAll(".vd-sort--tmdb").forEach((btn) => {
      btn.setAttribute("aria-busy", loading);
      setIcon(
        btn.querySelector("svg"),
        loading ? "hourglass-split" : "camera-video",
      );
    });
  }
}

customElements.define("vd-filters", VdFilters);
