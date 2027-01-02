# Stili di VistoDa

CSS puro: nessun framework e nessuna compilazione. Splash e login usano solo questi
file; la home usa ancora Bootstrap e viene migrata un pezzo alla volta.

## Struttura

| Cartella      | Contenuto                                                                   |
| ------------- | --------------------------------------------------------------------------- |
| `base/`       | `tokens.css` (variabili), `reset.css`, `typography.css`, `focus.css`        |
| `components/` | Un file per componente riutilizzabile                                       |
| `pages/`      | Un file per pagina: solo disposizione e spazi, non l'aspetto dei componenti |

Finché c'è Bootstrap, la home non carica `reset.css` e `typography.css`.

## Icone, notifica e finestre

Le icone sono simboli SVG in `assets/icons/icons.svg`. In JavaScript: `icon("eye")`,
da `shared/icon.js`. In HTML:

```html
<svg class="vd-icon" aria-hidden="true">
  <use href="../assets/icons/icons.svg#eye"></use>
</svg>
```

- **Notifica:** `showToast(testo, { error, sticky })` da `shared/toast.js`. Con `sticky`
  resta finché non la si chiude.
- **Finestre:** un `<dialog class="vd-dialog">` con `setupDialog`, `openDialog` e
  `dialog.close()`, da `shared/dialog.js`. I pulsanti con `data-dialog-close` la chiudono.

## Regole

- **Nomi:** `vd-blocco`, `vd-blocco__parte`, `vd-blocco--variante`.
- **Valori:** colori, caratteri, spazi, angoli, ombre e livelli si scrivono solo in
  `tokens.css`. Altrove si usa `var(--vd-…)`.
- **Dimensione:** un file, una responsabilità, indicativamente sotto le 150 righe.
- **Ordine nell'`<head>`:** base, componenti, pagina. Solo i file usati, senza `@import`.
- **Evitare:** `!important`, `style="…"` (salvo passare una variabile calcolata), selettori per id e, finché c'è Bootstrap,
  `@layer` (gli stili di Bootstrap, fuori dai layer, vincerebbero sui nostri).
- **Schermi:** prima il telefono, poi `@media (min-width: 48rem)`.
- **Accessibilità:** testo almeno 4,5:1, aree di tocco di `--vd-touch` (44 px), focus
  visibile. Le durate usano `--vd-duration-*`, che si azzerano con il movimento ridotto.
- **Oro:** `--vd-color-gold` è per sfondi e bordi; per il testo c'è `--vd-color-gold-text`.

## Aggiungere un componente

1. Controlla che non basti una variante di uno esistente.
2. Crea `components/nome.css` con la classe `.vd-nome`. Nessun margine esterno: la
   posizione la decide la pagina.
3. Usa i token. Se manca un valore, prova prima il più vicino.
4. Collega il file nell'`<head>` delle sole pagine che lo usano.
5. Provalo a 390 e 1280 px, da tastiera e negli stati disattivato ed errore.
