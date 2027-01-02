import { requireAuth } from "../shared/auth.js";
import {
  fetchMedia,
  createMedia,
  updateMedia,
  deleteMedia,
} from "./services/mediaService.js";
import { closeTopDialog, openDialog, setupDialog } from "../shared/dialog.js";
import { STATUS_LABELS } from "../shared/labels.js";
import { showToast } from "../shared/toast.js";
import { fetchCurrentUser, updateNickname } from "./services/userService.js";

requireAuth();

// Se l'esito è incerto l'avviso resta finché non lo si chiude
function showSaveError(err, prefix = "") {
  showToast(err.uncertain ? err.message : prefix + err.message, {
    error: true,
    sticky: err.uncertain,
  });
}

let allMedia = [];
let currentUser = null;
let loaded = false;

let currentFilters = {
  type: "all",
  status: "all",
  search: "",
  sort: "default",
};

// IDs con discrepanza anno DB vs TMDB
let mismatchIds = new Set();

// Map id → tmdbRating (popolata lazy o via batch fetch)
let tmdbRatings = new Map();

function refreshStats() {
  document.querySelector("#vnm-stats")?.computeFromMedia(allMedia);
}

function applyFilters() {
  if (!loaded) return;

  const { type, status, search, sort } = currentFilters;

  let filtered = allMedia.filter((item) => {
    const matchType = type === "all" || item.type === type;
    const matchStatus = status === "all" || item.status === status;
    const matchSearch = !search || item.title.toLowerCase().includes(search);
    return matchType && matchStatus && matchSearch;
  });

  if (sort === "year_mismatch") {
    filtered = filtered.filter((item) => mismatchIds.has(String(item.id)));
  }

  const mediaList = document.querySelector("vd-media-list");
  mediaList.render(filtered, sort, tmdbRatings);
}

// ── "Indietro" chiude la finestra aperta e non torna alla splash ──
history.pushState(null, "", window.location.href);
let _backGuard = false;
window.addEventListener("popstate", () => {
  if (_backGuard) return;
  _backGuard = true;
  history.pushState(null, "", location.href);
  closeTopDialog();
  setTimeout(() => (_backGuard = false), 100);
});

const _overlay = document.getElementById("vd-loading-overlay");
function hideOverlay() {
  if (!_overlay) return;
  _overlay.classList.add("vd-loader--leaving");
  setTimeout(() => {
    _overlay.hidden = true;
    clearInterval(window._vdMsgInterval);
  }, 500);
}

async function loadMedia() {
  allMedia = await fetchMedia();
  loaded = true;

  // I voti già in cache sono disponibili subito, gli altri arrivano dopo
  const ratings = currentFilters.sort.startsWith("tmdb_rating")
    ? document.querySelector("vd-media-list").fetchAllTmdbInfo(allMedia)
    : null;
  applyFilters();
  refreshStats();
  ratings?.then(applyFilters);
}

async function loadPage() {
  try {
    currentUser = await fetchCurrentUser();
    document.querySelector("vd-header").setUser(currentUser);
    document.body.toggleAttribute("data-demo", currentUser.is_demo);
    await loadMedia();
  } catch (err) {
    document
      .querySelector("vd-media-list")
      .showLoadError(err.message, loadPage);
  } finally {
    hideOverlay();
  }
}

// Il salvataggio è già riuscito: un errore qui riguarda solo l'elenco
async function reloadAfterSave(message) {
  mismatchIds = new Set();
  tmdbRatings = new Map();
  try {
    await loadMedia();
    showToast(message);
  } catch {
    showToast(`${message}, ma l'elenco non è aggiornato. Ricarica la pagina`);
  }
}

function init() {
  const header = document.querySelector("vd-header");
  const mediaList = document.querySelector("vd-media-list");
  const filters = document.querySelector("vd-filters");

  document.addEventListener("filters-change", async (e) => {
    const newSort = e.detail.sort;
    currentFilters = { ...currentFilters, ...e.detail };

    // Sort TMDB: batch fetch tutti i rating non in cache
    if (newSort === "tmdb_rating_desc" || newSort === "tmdb_rating_asc") {
      filters?.setTmdbSortLoading(true);
      await mediaList.fetchAllTmdbInfo(allMedia);
      filters?.setTmdbSortLoading(false);
    }

    applyFilters();
  });

  document.addEventListener("tmdb-rating-loaded", (e) => {
    tmdbRatings.set(String(e.detail.id), e.detail.tmdbRating);
  });

  document.addEventListener("year-mismatch-found", (e) => {
    mismatchIds.add(String(e.detail.id));
  });

  document.addEventListener("year-mismatch-resolved", (e) => {
    mismatchIds.delete(String(e.detail.id));
    const item = allMedia.find((m) => String(m.id) === String(e.detail.id));
    if (item) item.year = e.detail.year;
    if (currentFilters.sort === "year_mismatch") applyFilters();
  });

  document.addEventListener("save-error", (e) =>
    showSaveError(e.detail.error),
  );

  const mediaModal = document.querySelector("vd-media-modal");

  async function saveMedia(save, message) {
    try {
      await save();
    } catch (err) {
      mediaModal.confirmError();
      showSaveError(err, "Non salvato. ");
      return;
    }
    mediaModal.confirmSuccess();
    await reloadAfterSave(message);
  }

  document.addEventListener("create-media", (e) =>
    saveMedia(() => createMedia(e.detail), "Aggiunto con successo"),
  );

  document.addEventListener("edit-media", (e) =>
    saveMedia(
      () => updateMedia(e.detail.id, e.detail),
      "Modificato con successo",
    ),
  );

  document.addEventListener("open-create-modal", () => {
    mediaModal.openCreate();
  });

  document.addEventListener("open-edit-modal", (e) => {
    mediaModal.openEdit(e.detail);
  });

  // Da Info o dal report: cambia la scheda TMDB di un titolo già inserito
  document.addEventListener("choose-tmdb", (e) => {
    const item = allMedia.find((m) => String(m.id) === String(e.detail.id));
    if (!item) return;
    document.querySelector("vd-tmdb-picker").open(item, {
      save: async (choice) => {
        try {
          await updateMedia(item.id, choice);
          return true;
        } catch (err) {
          showSaveError(err, "Non salvato. ");
          return false;
        }
      },
      onPick: (choice) => {
        document.dispatchEvent(
          new CustomEvent("media-relinked", {
            detail: { id: item.id, ...choice },
          }),
        );
        reloadAfterSave("Scheda TMDB aggiornata");
      },
    });
  });

  const nickModal = document.querySelector("vd-nick-name-modal");

  document.addEventListener("update-nickname", async (e) => {
    try {
      const updated = await updateNickname(e.detail.nickname);
      currentUser = { ...currentUser, nickname: updated.nickname };
      header.setUser(currentUser);
      nickModal.confirmSuccess(updated.nickname);
      showToast("Nickname aggiornato");
    } catch (err) {
      nickModal.confirmError();
      showSaveError(err);
    }
  });

  const deleteModal = document.getElementById("deleteModal");
  setupDialog(deleteModal);
  let pendingDeleteId = null;

  document.addEventListener("delete-media-request", (e) => {
    pendingDeleteId = e.detail.id;
    const { title, type, year, status } = e.detail;
    const statusLabel = STATUS_LABELS[status] ?? status;
    const parts = [title, type, year, statusLabel].filter(Boolean);
    document.getElementById("deleteModalTitle").textContent = parts.join(" · ");
    openDialog(deleteModal);
  });

  document
    .getElementById("deleteConfirmBtn")
    .addEventListener("click", async () => {
      deleteModal.close();
      try {
        await deleteMedia(pendingDeleteId);
      } catch (err) {
        showSaveError(err, "Non eliminato. ");
        return;
      }
      await reloadAfterSave("Eliminato con successo");
    });

  loadPage();
}

init();
