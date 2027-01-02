import { escapeHtml } from "../../shared/escapeHtml.js";

class VdHeader extends HTMLElement {
  connectedCallback() {
    this._user = null;

    this.innerHTML = `
      <div class="vd-header d-flex align-items-center justify-content-between mb-3"
           style="
             padding:0.5rem;
             border-radius:12px;
             border:1px solid #2a2a2a;
             background:repeating-linear-gradient(
               90deg,
               #141414,
               #141414 20px,
               #181818 20px,
               #181818 40px
             );
           ">

        <!-- LEFT: Logo -->
        <img 
          src="../assets/images/Header-image.png"
          alt="VistoDa"
          style="
            height:45px;
            width:auto;
            object-fit:contain;
            display:block;
          "
        >

        <!-- CENTER: Nickname, apre il profilo -->
        <h4 class="m-0">
          <button type="button" id="nickname" class="vd-header__nick" title="Apri il profilo"></button>
        </h4>

        <!-- RIGHT: Logout -->
        <div>
          <button class="btn btn-sm"
            id="logoutBtn"
            style="border:1px solid #8c7a5b; color:#8c7a5b">
            Logout
          </button>
        </div>

      </div>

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
