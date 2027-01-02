# Stili di VistoDa

CSS puro: nessun framework e nessuna compilazione. Il login usa solo questi file;
splash e home usano ancora Bootstrap e verranno migrate un pezzo alla volta.

## Struttura

| Cartella      | Contenuto                                                                   |
| ------------- | --------------------------------------------------------------------------- |
| `base/`       | `tokens.css` (variabili), `reset.css`, `typography.css`                     |
| `components/` | Un file per componente riutilizzabile                                       |
| `pages/`      | Un file per pagina: solo disposizione e spazi, non l'aspetto dei componenti |

Le icone sono simboli SVG in `assets/icons/icons.svg`:

```html
<svg class="vd-icon" aria-hidden="true">
  <use href="../assets/icons/icons.svg#eye"></use>
</svg>
```

## Regole

- **Nomi:** `vd-blocco`, `vd-blocco__parte`, `vd-blocco--variante`.
- **Valori:** colori, caratteri, spazi, angoli, ombre e livelli si scrivono solo in
  `tokens.css`. Altrove si usa `var(--vd-…)`.
- **Dimensione:** un file, una responsabilità, indicativamente sotto le 150 righe.
- **Ordine nell'`<head>`:** base, componenti, pagina. Solo i file usati, senza `@import`.
- **Evitare:** `!important`, `style="…"`, selettori per id e, finché c'è Bootstrap,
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
