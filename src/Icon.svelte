<script lang="ts">
  interface Props {
    name: string
    size?: number
  }
  let { name, size = 18 }: Props = $props()
  const paths: Record<string, string> = {
    deselect:
      'M3 7V3h4m4 0h2m4 0h4v4m0 4v2m0 4v4h-4m-4 0h-2m-4 0H3v-4m0-4v-2M9 9l6 6m0-6-6 6',
    centerY: 'M2 12h20M12 2v6m-3-3 3 3 3-3M12 22v-6m-3 3 3-3 3 3',
    centerX: 'M12 2v20M2 12h6m-3-3 3 3-3 3M22 12h-6m3-3-3 3 3 3',
    centerXY: 'M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5M12 7v10M7 12h10',
    Prostokąt: 'M3 5h18v14H3z',
    Elipsa: 'M2 12a10 7 0 1 0 20 0 10 7 0 1 0-20 0',
    Rozmycie: 'M12 2C10 6 5 10 5 15a7 7 0 1 0 14 0c0-5-5-9-7-13zM9 15q0 3 3 3',
    negative: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18v18M15 5v14m3-12v10',
    Tekst: 'M4 7V4h16v3M12 4v16M8 20h8',
    Ołówek: 'M3 21l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L4 16zM14 6l4 4M4 16l4 4',
    Gumka: 'M8 20l-5-5q-1-1 0-2L14 2l8 8-10 10H8zm0-12 8 8M9 20h12',
    Spray:
      'M5 21V10h10v11zM8 10V7h4v3M10 4h.1M15 3h.1M15 6h.1M20 2h.1M20 5h.1M20 8h.1M5 14h10',
    Linia: 'M5 19 19 5M3 17h4v4H3zM17 3h4v4h-4z',
    Wielokąt: 'M11 4 3 10l4 10h11l3-12zM10 2h3v3h-3zM2 9h3v3H2zM17 18h3v3h-3z',
    Wiadro: 'm3 12 9-9 8 8-10 10-8-8zM4 12h15M5 2l8 8M20 16q-4 5 0 5t0-5',
    Pipeta: 'm14 7 4-4q3-2 4 2l-5 5M11 5l8 8M13 8 4 17l-1 4 4-1 9-9',
    Zaznaczenie:
      'M3 7V3h4m4 0h2m4 0h4v4m0 4v2m0 4v4h-4m-4 0h-2m-4 0H3v-4m0-4v-2',
    new: 'M13 2H5v20h14V8zM13 2v6h6M9 14h6m-3-3v6',
    open: 'M2 19V5h7l3 3h8v3M2 19l3-8h17l-3 8z',
    save: 'M4 3h13l4 4v14H3V3zM8 3v6h8V3M8 21v-7h8v7',
    undo: 'M9 5 3 11l6 6M3 11h11q7 0 7 8',
    redo: 'M15 5l6 6-6 6m6-6H10q-7 0-7 8',
    cut: 'M9 6a3 3 0 1 1-6 0 3 3 0 0 1 6 0M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M8 8l13 13M8 16 21 3',
    copy: 'M9 9h12v12H9zM15 6V3H3v12h3',
    paste: 'M8 5H4v16h16V5h-4M8 3h8v5H8z',
    grid: 'M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18',
    plus: 'M5 12h14M12 5v14',
    minus: 'M5 12h14',
    fit: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    swap: 'M3 8h17l-5-5m6 13H4l5 5',
    settings: 'M3 7h5m4 0h9M3 17h10m4 0h4M8 4h4v6H8zM13 14h4v6h-4z',
    cursor: 'M4 3l6 18 3-8 8-3z',
    promote: 'M3 11V4h7M3 16v4h5m5 0h8v-6M9 15 21 3m-8 0h8v8',
    mergeDown: 'M12 2v12m-5-5 5 5 5-5M3 17h18v5H3z',
    mergeVisible: 'M2 5h20M2 19h20M6 9l6 3 6-3M6 15l6-3 6 3',
    layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
    eye: 'M2 12Q12 -3 22 12Q12 27 2 12zM9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
    hidden: 'M3 3l18 18M2 12q4-6 6-5M12 5q6 0 10 7l-3 4M2 12q5 8 13 6',
    trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
    up: 'm6 15 6-6 6 6',
    down: 'm6 9 6 6 6-6',
    close: 'm6 6 12 12M6 18 18 6',
    screen: 'M2 4h20v13H2zM12 17v4M8 21h8',
    image: 'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M15 7h1v1h-1z',
  }
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"><path d={paths[name]} /></svg
>
