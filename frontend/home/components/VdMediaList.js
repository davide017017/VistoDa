import { icon, setIcon } from "../../shared/icon.js";
import { escapeHtml } from "../../shared/escapeHtml.js";
import { fetchTmdbInfo } from "../../shared/infoService.js";
import { STATUS_LABELS } from "../../shared/labels.js";
import { updateMedia } from "../services/mediaService.js";

// Cache in memoria: "title::type" → { posterUrl, year, rating } | null
const posterCache = new Map();

class VdMediaList extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <div class="vd-media-list" id="mediaContainer"></div>
    `;

    this._posterObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const img = entry.target;
          this._posterObserver.unobserve(img);
          this._loadPosterAndYear(img);
        });
      },
      { rootMargin: "100px" },
    );
    this._attachEvents();
  }

  async _loadPosterAndYear(img) {
    const { title, type } = img.dataset;
    const cacheKey = `${title}::${type}`;

    let info;
    if (posterCache.has(cacheKey)) {
      info = posterCache.get(cacheKey);
    } else {
      const result = await fetchTmdbInfo({ title, type });
      info = result
        ? {
            posterUrl: result.posterUrl || null,
            year: result.year || null,
            rating: result.rating || null,
          }
        : null;
      posterCache.set(cacheKey, info);
    }

    if (!info) return;

    if (info.posterUrl) this._showPoster(img, info.posterUrl);

    const row = img.closest(".vd-media-row");
    if (!row) return;

    if (info.year) {
      const dbYear = parseInt(row.dataset.year) || null;
      this._renderYearDiff(row, dbYear, info.year);
    }

    if (info.rating) {
      this._renderTmdbRating(row, info.rating);
      this.dispatchEvent(
        new CustomEvent("tmdb-rating-loaded", {
          detail: { id: row.dataset.id, tmdbRating: info.rating },
          bubbles: true,
        }),
      );
    }
  }

  async fetchAllTmdbInfo(items) {
    await Promise.all(
      items.map(async (item) => {
        const cacheKey = `${item.title}::${item.type}`;
        if (!posterCache.has(cacheKey)) {
          const result = await fetchTmdbInfo({
            title: item.title,
            type: item.type,
          });
          const info = result
            ? {
                posterUrl: result.posterUrl || null,
                year: result.year || null,
                rating: result.rating || null,
              }
            : null;
          posterCache.set(cacheKey, info);
        }
        const info = posterCache.get(cacheKey);
        if (info?.rating) {
          this.dispatchEvent(
            new CustomEvent("tmdb-rating-loaded", {
              detail: { id: item.id, tmdbRating: info.rating },
              bubbles: true,
            }),
          );
        }
      }),
    );
  }

  _showPoster(img, url) {
    const thumb = img.closest(".vd-media-row__poster");
    if (!thumb) return;
    const tempImg = new Image();
    tempImg.onload = () => {
      img.src = url;
      thumb.classList.add("vd-media-row__poster--loaded");
    };
    tempImg.src = url;
  }

  showLoadError(message, onRetry) {
    const container = this.querySelector("#mediaContainer");
    container.innerHTML = `
      <div class="vd-media-list__message" role="alert">
        <p id="loadErrorMsg"></p>
        <button type="button" class="vd-button vd-button--neutral">Riprova</button>
      </div>
    `;
    container.querySelector("#loadErrorMsg").textContent = message;
    const btn = container.querySelector("button");
    btn.addEventListener("click", () => {
      btn.disabled = true;
      btn.textContent = "Caricamento...";
      onRetry();
    });
  }

  _renderTmdbRating(row, tmdbRating) {
    row.querySelector(".vd-media-meta__tmdb").innerHTML =
      `${icon("camera-video")} ${escapeHtml(tmdbRating)}`;
  }

  _renderYearDiff(row, dbYear, tmdbYear) {
    const yearWrap = row.querySelector(".vd-media-meta__year-diff");

    if (dbYear === tmdbYear) {
      yearWrap.innerHTML = "";
      return;
    }

    if (dbYear) {
      this.dispatchEvent(
        new CustomEvent("year-mismatch-found", {
          detail: { id: row.dataset.id },
          bubbles: true,
        }),
      );
    }

    const mediaId = row.dataset.id;
    yearWrap.innerHTML = `
      ${dbYear ? `<s>${dbYear}</s>` : ""}
      <span class="vd-media-meta__year-tmdb">${tmdbYear}</span>
      <button type="button" class="vd-year-update-btn vd-media-meta__year-save"
        data-id="${mediaId}" data-year="${tmdbYear}"
        title="Salva anno ${tmdbYear}" aria-label="Salva anno ${tmdbYear}">
        ${icon("arrow-repeat")}
      </button>
    `;

    yearWrap
      .querySelector(".vd-year-update-btn")
      .addEventListener("click", async (e) => {
        e.stopPropagation();
        const btn = e.currentTarget;
        if (btn.ariaBusy === "true") return;
        btn.ariaBusy = "true";
        setIcon(btn.querySelector("svg"), "hourglass-split");

        try {
          await updateMedia(mediaId, { year: tmdbYear });
          row.dataset.year = tmdbYear;
          row.querySelector(".vd-media-meta__year").textContent = tmdbYear;
          yearWrap.innerHTML = "";
          this.dispatchEvent(
            new CustomEvent("year-mismatch-resolved", {
              detail: { id: mediaId, year: tmdbYear },
              bubbles: true,
            }),
          );
        } catch (err) {
          btn.ariaBusy = "false";
          setIcon(btn.querySelector("svg"), "arrow-repeat");
          this.dispatchEvent(
            new CustomEvent("save-error", {
              detail: { error: err },
              bubbles: true,
            }),
          );
        }
      });
  }

  // Formatta visto_il da YYYY-MM-DD → DD/MM/YYYY
  // oppure YYYY-MM → MM/YYYY, oppure YYYY → YYYY
  _formatVistoIl(visto_il) {
    if (!visto_il) return "";
    const parts = visto_il.split("-");
    if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
    if (parts.length === 2) return `${parts[1]}/${parts[0]}`;
    return parts[0];
  }

  render(items, sort = "default", tmdbRatings = new Map()) {
    // ── SORT ──────────────────────────────────────────────
    const sorted = [...items];

    if (sort === "rating_desc") {
      sorted.sort((a, b) => {
        if (b.rating == null && a.rating == null) return 0;
        if (b.rating == null) return -1;
        if (a.rating == null) return 1;
        return b.rating - a.rating;
      });
    } else if (sort === "rating_asc") {
      sorted.sort((a, b) => {
        if (a.rating == null && b.rating == null) return 0;
        if (a.rating == null) return 1;
        if (b.rating == null) return -1;
        return a.rating - b.rating;
      });
    } else if (sort === "year_desc") {
      sorted.sort((a, b) => {
        if (b.year == null && a.year == null) return 0;
        if (b.year == null) return -1;
        if (a.year == null) return 1;
        return b.year - a.year;
      });
    } else if (sort === "year_asc") {
      sorted.sort((a, b) => {
        if (a.year == null && b.year == null) return 0;
        if (a.year == null) return 1;
        if (b.year == null) return -1;
        return a.year - b.year;
      });
    } else if (sort === "tmdb_rating_desc") {
      sorted.sort((a, b) => {
        const ra = tmdbRatings.get(String(a.id)) ?? null;
        const rb = tmdbRatings.get(String(b.id)) ?? null;
        if (rb == null && ra == null) return 0;
        if (rb == null) return -1;
        if (ra == null) return 1;
        return rb - ra;
      });
    } else if (sort === "tmdb_rating_asc") {
      sorted.sort((a, b) => {
        const ra = tmdbRatings.get(String(a.id)) ?? null;
        const rb = tmdbRatings.get(String(b.id)) ?? null;
        if (ra == null && rb == null) return 0;
        if (ra == null) return 1;
        if (rb == null) return -1;
        return ra - rb;
      });
    } else if (sort === "visto_il_desc") {
      sorted.sort((a, b) => {
        const va = a.visto_il || null;
        const vb = b.visto_il || null;
        if (!vb && !va) return 0;
        if (!vb) return -1;
        if (!va) return 1;
        return vb < va ? -1 : vb > va ? 1 : 0;
      });
    } else if (sort === "visto_il_asc") {
      sorted.sort((a, b) => {
        const va = a.visto_il || null;
        const vb = b.visto_il || null;
        if (!va && !vb) return 0;
        if (!va) return 1;
        if (!vb) return -1;
        return va < vb ? -1 : va > vb ? 1 : 0;
      });
    }

    // ── RENDER ────────────────────────────────────────────
    const container = this.querySelector("#mediaContainer");
    container.innerHTML = "";
    this._posterObserver.disconnect();

    const typeIcon = {
      film: "film",
      serie: "tv",
      anime: "play-circle",
      standup: "mic",
    };

    const statusIcon = {
      completed: "check",
      watching: "eye",
      recommended: "star",
    };

    if (!sorted.length) {
      container.innerHTML = `
        <div class="vd-media-list__message">
          Nessun contenuto trovato
        </div>
      `;
      return;
    }

    const fragment = document.createDocumentFragment();

    sorted.forEach((item) => {
      const row = document.createElement("div");
      row.className = "vd-media-row";
      row.dataset.id = item.id;
      row.dataset.title = item.title || "";
      row.dataset.type = item.type || "";
      row.dataset.status = item.status || "";
      row.dataset.year = item.year || "";
      row.dataset.rating = item.rating || "";
      row.dataset.notes = item.notes || "";
      row.dataset.visto_il = item.visto_il || "";

      const title = escapeHtml(item.title);
      const typeSymbol = icon(typeIcon[item.type] || "grid");

      row.innerHTML = `
        <div class="vd-media-row__poster">
          ${typeSymbol}
          <img class="vd-poster-img" data-title="${title}" data-type="${escapeHtml(item.type)}" alt="" />
        </div>

        <div class="vd-media-row__info">
          <button type="button" class="vd-media-row__title" aria-label="Modifica ${title}">${title}</button>
          <!-- voto nostro, voto TMDB, tipo, anno, anno diverso su TMDB -->
          <div class="vd-media-meta">
            <span>${item.rating ? `⭐ ${escapeHtml(item.rating)}` : ""}</span>
            <span class="vd-media-meta__tmdb"></span>
            <span>${typeSymbol} ${escapeHtml(item.type)}</span>
            <span class="vd-media-meta__year">${item.year ? escapeHtml(item.year) : ""}</span>
            <span class="vd-media-meta__year-diff"></span>
          </div>
          <!-- stato, visto il -->
          <div class="vd-media-meta">
            <span class="${item.status === "completed" ? "vd-media-meta__seen" : ""}">${icon(statusIcon[item.status] || "circle")} ${escapeHtml(STATUS_LABELS[item.status] ?? item.status)}</span>
            <span class="vd-media-meta__seen">${item.visto_il ? `${icon("eye-fill")} ${escapeHtml(this._formatVistoIl(item.visto_il))}` : ""}</span>
          </div>
        </div>

        <div class="vd-media-row__actions">
          <button type="button" class="info-btn vd-media-row__action" aria-label="Informazioni su ${title}"
            data-id="${item.id}" data-title="${title}">
            ${icon("info-circle")}
          </button>
          <button type="button" class="delete-btn vd-media-row__action vd-media-row__action--danger" aria-label="Elimina ${title}"
            data-id="${item.id}" data-title="${title}"
            data-type="${escapeHtml(item.type)}" data-year="${escapeHtml(item.year)}" data-status="${escapeHtml(item.status)}">
            ${icon("trash")}
          </button>
        </div>
      `;

      fragment.appendChild(row);
    });

    container.appendChild(fragment);

    container.querySelectorAll(".vd-poster-img").forEach((img) => {
      this._posterObserver.observe(img);
    });
  }

  // Un solo ascoltatore sull'elenco, anche se le righe vengono ricreate
  _attachEvents() {
    const emit = (name, detail) =>
      this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));

    this.querySelector("#mediaContainer").addEventListener("click", (e) => {
      const row = e.target.closest(".vd-media-row");
      if (!row || e.target.closest(".vd-year-update-btn")) return;

      const del = e.target.closest(".delete-btn");
      if (del) {
        const { id, title, type, year, status } = del.dataset;
        emit("delete-media-request", { id, title, type, year, status });
        return;
      }

      const info = e.target.closest(".info-btn");
      if (info) {
        const { id, title } = info.dataset;
        emit("open-info-modal", { id, title, type: row.dataset.type });
        return;
      }

      const { id, title, type, status, year, rating, notes, visto_il } =
        row.dataset;
      emit("open-edit-modal", {
        id,
        title,
        type,
        status,
        year: year || null,
        rating: rating || null,
        notes: notes || null,
        visto_il: visto_il || null,
      });
    });
  }
}

customElements.define("vd-media-list", VdMediaList);
