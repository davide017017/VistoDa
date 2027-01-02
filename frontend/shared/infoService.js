import { getToken } from "./auth.js";
import { API_BASE_URL } from "./config.js";

const TMDB_BASE = "https://api.themoviedb.org/3";
const TMDB_IMG = "https://image.tmdb.org/t/p";

const TYPE_TO_ENDPOINT = {
  film: "movie",
  serie: "tv",
  anime: "tv",
  standup: "multi",
};

const MAX_RESULTS = 10;
const TIMEOUT = 10000;

let _tmdbToken = null;

async function getTmdbToken() {
  if (_tmdbToken) return _tmdbToken;
  const res = await fetch(`${API_BASE_URL}/auth/config`, {
    headers: { Authorization: "Bearer " + getToken() },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  const data = res.ok ? await res.json() : {};
  if (!data.tmdb_token) throw new Error("Token TMDB non disponibile");
  _tmdbToken = data.tmdb_token;
  return _tmdbToken;
}

// null se TMDB non ha la scheda; errore se non risponde
async function request(path, params = {}) {
  const token = await getTmdbToken();
  const query = new URLSearchParams({ language: "it-IT", ...params });
  const res = await fetch(`${TMDB_BASE}/${path}?${query}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`TMDB: errore ${res.status}`);
  return res.json();
}

function cleanTitle(title) {
  return title
    .replace(/\s*[-–—:]\s*stagion[ei]\s*\d+/i, "")
    .replace(/\s*[-–—:]\s*season\s*\d+/i, "")
    .replace(/\s*[-–—:]\s*s\d{1,2}\b/i, "")
    .replace(/\s*[-–—:]\s*part[e]?\s*\d+/i, "")
    .replace(/\s*[-–—:]\s*ch(?:apter|ap\.?)\s*\d+/i, "")
    .replace(/\s*[-–—:]\s*capitolo\s*\d+/i, "")
    .replace(/\s*\(\s*\d{4}\s*\)$/, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

const SEASON = /\s*[-–—:]\s*(?:stagion[ei]|season|s)\s*\d+/i;

// "Dark - Stagione 2" resta tale anche quando il titolo arriva da TMDB
export const keepSeason = (oldTitle, newTitle) =>
  newTitle + (oldTitle.match(SEASON)?.[0] ?? "");

// "X-Men (2000)" → { query: "X-Men", titleYear: 2000 }
function parseTitle(title) {
  const match = title.trim().match(/\((\d{4})\)$/);
  return {
    query: cleanTitle(title) || title.trim(),
    titleYear: match ? Number(match[1]) : null,
  };
}

// Confronto senza maiuscole, accenti e punteggiatura
const normalize = (text) =>
  (text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

function toInfo(result, mediaType) {
  const title = result.title ?? result.name ?? "";
  const date = result.release_date || result.first_air_date || "";
  const image = (size) =>
    result.poster_path ? `${TMDB_IMG}/${size}${result.poster_path}` : null;
  return {
    id: result.id,
    mediaType: mediaType ?? result.media_type,
    title,
    originalTitle: result.original_title ?? result.original_name ?? title,
    overview: result.overview || null,
    year: parseInt(date, 10) || null,
    rating:
      result.vote_average > 0 ? Math.round(result.vote_average * 10) / 10 : null,
    posterUrl: image("w342"),
    thumbUrl: image("w92"),
  };
}

async function search(endpoint, query, year) {
  const yearParam = { movie: "year", tv: "first_air_date_year" }[endpoint];
  const data = await request(`search/${endpoint}`, {
    query,
    ...(year && yearParam ? { [yearParam]: year } : {}),
  });
  return (data?.results ?? [])
    .filter((r) => r.media_type !== "person")
    .map((r) => toInfo(r, endpoint === "multi" ? null : endpoint));
}

const isExact = (info, query) =>
  [info.title, info.originalTitle].some(
    (t) => normalize(t) === normalize(query),
  );

// Prima titolo identico e stesso anno, poi titolo identico, poi l'ordine di TMDB
function sortByMatch(results, query, year) {
  const score = (info) =>
    isExact(info, query) ? (year && info.year === year ? 0 : 1) : 2;
  return [...results].sort((a, b) => score(a) - score(b));
}

// Ricerca a mano: film e serie, prima quelli coerenti con la categoria
export async function searchTmdb({ title, type, year }) {
  const { query, titleYear } = parseTitle(title);
  const searchBoth = (y) =>
    Promise.all([search("movie", query, y), search("tv", query, y)]);

  let found = await searchBoth(titleYear);
  if (titleYear && !found.flat().length) found = await searchBoth(null);

  const [movies, series] = found.map((results) =>
    sortByMatch(results, query, titleYear ?? Number(year)),
  );
  const [first, second] =
    TYPE_TO_ENDPOINT[type] === "tv" ? [series, movies] : [movies, series];
  // Qualche posto resta sempre per l'altro tipo
  const kept = first.slice(0, MAX_RESULTS - Math.min(3, second.length));
  return [...kept, ...second].slice(0, MAX_RESULTS);
}

async function findInfo({ title, type, year, tmdb_id, tmdb_type }) {
  if (tmdb_id && tmdb_type) {
    const result = await request(`${tmdb_type}/${tmdb_id}`);
    return result && { ...toInfo(result, tmdb_type), doubts: [] };
  }

  const endpoint = TYPE_TO_ENDPOINT[type] ?? "multi";
  const { query, titleYear } = parseTitle(title);
  let results = await search(endpoint, query, titleYear);
  if (titleYear && !results.length) results = await search(endpoint, query);

  const wanted = titleYear ?? (Number(year) || null);
  const info = sortByMatch(results, query, wanted)[0];
  if (!info) return null;

  // Perché l'abbinamento automatico potrebbe essere sbagliato
  const same = results.filter((r) => isExact(r, query)).length;
  const doubts = [
    !isExact(info, query) && `Su TMDB: ${info.title}`,
    wanted && info.year !== wanted && `Anno: ${wanted} → ${info.year ?? "?"}`,
    same > 1 && `${same} risultati con lo stesso titolo`,
  ].filter(Boolean);
  return { ...info, doubts };
}

// Scheda già chiesta → risposta. Gli errori non restano in cache
const cache = new Map();

// La scheda scelta dall'utente, oppure la migliore trovata per nome.
// null se non esiste; errore se TMDB non risponde
export function fetchTmdbInfo(item) {
  const key =
    item.tmdb_id && item.tmdb_type
      ? `${item.tmdb_type}:${item.tmdb_id}`
      : `${item.title}::${item.type}::${item.year || ""}`;
  if (!cache.has(key)) {
    const promise = findInfo(item);
    cache.set(key, promise);
    promise.catch(() => cache.delete(key));
  }
  return cache.get(key);
}
