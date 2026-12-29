import { apiFetch } from "../../shared/api.js";

export const fetchMedia = () => apiFetch("/media/");

export const createMedia = (data) =>
  apiFetch("/media/", { method: "POST", body: data });

export const updateMedia = (id, data) =>
  apiFetch(`/media/${id}`, { method: "PUT", body: data });

export const deleteMedia = (id) =>
  apiFetch(`/media/${id}`, { method: "DELETE" });
