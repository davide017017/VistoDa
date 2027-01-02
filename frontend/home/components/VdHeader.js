import { escapeHtml } from "../../shared/escapeHtml.js";

class VdHeader extends HTMLElement {
  connectedCallback() {
    this._user = null;

    this.innerHTML = `
      <header class="vd-header">
        <img src="../assets/images/Header-image.png" alt="VistoDa" class="vd-header__logo">

        <!-- Nickname, apre il profilo -->
        <button type="button" id="nickname" class="vd-header__nick" title="Apri il profilo"></button>

        <button type="button" id="logoutBtn" class="vd-button vd-button--outline vd-button--small">Logout</button>
      </header>

      <!-- Modale profilo -->
      <vd-nick-name-modal id="nickNameModalComponent"></vd-nick-name-modal>
    `;

    this.querySelector("#logoutBtn").addEventListener("click", () => {
      localStorage.removeItem("token");
      window.location.href = "../login/login.html";
    });

    this.querySelector("#nickname").addEventListener("click", () => {
      const modal = this.querySelector("#nickNameModalComponent");
      if (modal && this._user) {
        modal.open(this._user);
      }
    });
  }

  setUser(user) {
    if (!user) return;
    this._user = user;

    const nicknameEl = this.querySelector("#nickname");
    const badge = user.is_demo ? '<span class="vd-header__demo"></span>' : "";

    nicknameEl.innerHTML = `${escapeHtml(user.nickname)}${badge}`;
  }
}

customElements.define("vd-header", VdHeader);
