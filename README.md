# SAM Paint

SAM Paint is a browser-based pixel art editor for the SAM Coupé, built with Svelte 5 and TypeScript. It applies the computer’s screen and palette limits as you draw.

<img src="./screenshot.png" alt="Screenshot" width="600">

| Mode | Resolution | Colors from the 128-color palette |
| --- | --- | --- |
| 2 | 256 × 192 | 16, with at most 2 per 8 × 1 pixel group |
| 3 | 512 × 192 | 4 |
| 4 | 256 × 192 | 16 |

Draw on layers, add text and shapes, or paste and scale images from the clipboard. The interface is available in English and Polish.

## Run locally

With Node.js 24 or later and npm installed, run the following commands.

```sh
npm ci
npm run dev
```

For offline use, run `npm run build` and open `dist/SAM-Paint.html` in your browser.

## Save your work

- **Ctrl+Shift+S** saves an editable `.scproj` project with all layers.
- **Ctrl+S** exports the visible layers as a flat `.scraw` bitmap.

For conversion tools, see the [SCRAW format specification](SCRAW.md) in Polish and the [Python reader](examples/scraw.py).
