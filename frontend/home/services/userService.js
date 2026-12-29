import { apiFetch } from "../../shared/api.js";

export const fetchCurrentUser = () => apiFetch("/auth/me");

export const updateNickname = (nickname) =>
  apiFetch("/auth/me/nickname", { method: "PATCH", body: { nickname } });
