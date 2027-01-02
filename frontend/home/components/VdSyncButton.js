import { icon, setIcon } from "../../shared/icon.js";

const LABEL = "Sincronizza DB → Locale";

class VdSyncButton extends HTMLElement {
  connectedCallback() {
    if (
      !window.location.hostname.includes("localhost") &&
      !window.location.hostname.includes("127.0.0.1")
    ) {
      this.hidden = true;
      return;
    }

    this.innerHTML = `
      <div class="vd-tool vd-tool--spin">
        <button type="button" id="syncBtn" class="vd-tool__button">
          ${icon("arrow-down-up")}
          <span>${LABEL}</span>
        </button>
        <span class="vd-tool__badge" aria-hidden="true">dev</span>
      </div>
    `;

    this.querySelector("#syncBtn").addEventListener("click", () =>
      this._sync(),
    );
  }

  // state: "loading", "success", "error" oppure "" a riposo
  _setState(state, iconName, text) {
    const btn = this.querySelector("#syncBtn");
    const tool = this.querySelector(".vd-tool");
    if (state) tool.dataset.state = state;
    else delete tool.dataset.state;
    btn.ariaDisabled = String(Boolean(state));
    setIcon(btn.querySelector(".vd-icon"), iconName);
    btn.querySelector("span").textContent = text;
  }

  async _sync() {
    if (this.querySelector(".vd-tool").dataset.state) return;
    const reset = () => this._setState("", "arrow-down-up", LABEL);

    this._setState("loading", "arrow-repeat", "Sincronizzazione...");
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:8000/admin/sync", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Errore sync");
      }

      this._setState("success", "check2", "Sincronizzato!");
      setTimeout(reset, 2000);
    } catch (err) {
      this._setState("error", "x", "Errore: " + err.message);
      setTimeout(reset, 3000);
    }
  }
}

customElements.define("vd-sync-button", VdSyncButton);
