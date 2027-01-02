import { icon } from "../../shared/icon.js";

class VdCreateButton extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `
      <button type="button" id="openCreateModal" class="vd-button vd-button--primary vd-button--block">
        ${icon("plus-circle")}
        Aggiungi
        ${icon("ticket-perforated")}
      </button>
    `;

    this.querySelector("#openCreateModal").addEventListener("click", () => {
      document.dispatchEvent(
        new CustomEvent("open-create-modal", { bubbles: true }),
      );
    });
  }
}

customElements.define("vd-create-button", VdCreateButton);
