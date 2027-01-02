const SPRITE = "../assets/icons/icons.svg";

// Le icone sono decorative: il nome va sul pulsante, con aria-label
export const icon = (name, attrs = "") =>
  `<svg class="vd-icon" aria-hidden="true" ${attrs}><use href="${SPRITE}#${name}"></use></svg>`;

export const setIcon = (svg, name) =>
  svg.querySelector("use").setAttribute("href", `${SPRITE}#${name}`);
