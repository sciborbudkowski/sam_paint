<script lang="ts">
  import { tr } from './i18n.ts'
  import Icon from './Icon.svelte'
  import { render } from './clipboard.ts'
  import type { Screen } from './sam.ts'
  import type { Layer, LayerAction } from './layers.ts'
  interface Props {
    canMergeDown: boolean
    canMergeVisible: boolean
    merge: (allVisible: boolean) => void
    layers: Layer[]
    active: number
    screen: Screen
    change: (action: LayerAction, index: number) => void
  }
  let {
    canMergeDown,
    canMergeVisible,
    merge,
    layers,
    active,
    screen,
    change,
  }: Props = $props()
  let expanded = $state(false)

  const rows = $derived(
    layers
      .map((layer, index) => ({
        layer,
        index,
        label:
          layer.background && layer.name === 'Tło' ? $tr('Tło') : layer.name,
      }))
      .reverse(),
  )
  function thumbnail(index: number) {
    return (node: HTMLCanvasElement) => {
      let lastPixels: Uint8Array | undefined
      let lastPalette = ''
      $effect(() => {
        const pixels = layers[index]?.pixels
        if (!pixels) return
        const key = screen.palette.join(',')
        if (index !== active && lastPixels === pixels && lastPalette === key)
          return
        lastPixels = pixels
        lastPalette = key
        render(node, { ...screen, pixels })
      })
    }
  }
</script>

<section class={{ expanded }}>
  <h2>
    {$tr('Warstwy')}
    <button
      title={$tr('Dodaj warstwę')}
      aria-label={$tr('Dodaj warstwę')}
      onclick={() => change('add', active)}><Icon name="plus" /></button
    >
  </h2>
  <button
    class="compact"
    onclick={() => (expanded = !expanded)}
    aria-expanded={expanded}
    ><Icon name="layers" />{layers[active].background &&
    layers[active].name === 'Tło'
      ? $tr('Tło')
      : layers[active].name} ({layers.length})<Icon
      name="down"
      size={14}
    /></button
  >
  <div class="stack">
    <div class="controls">
      <button
        class="mobile"
        title={$tr('Dodaj warstwę')}
        onclick={() => change('add', active)}><Icon name="plus" /></button
      >
      <button
        title={$tr('Przenieś wyżej')}
        disabled={active === layers.length - 1}
        onclick={() => change('up', active)}><Icon name="up" /></button
      >
      <button
        title={$tr('Przenieś niżej')}
        disabled={active === 0}
        onclick={() => change('down', active)}><Icon name="down" /></button
      >
      <button
        title={$tr('Powiel warstwę')}
        onclick={() => change('duplicate', active)}
        ><Icon name="copy" size={16} /></button
      >
      <button
        title={$tr('Zmień nazwę')}
        onclick={() => change('rename', active)}
        ><Icon name="Ołówek" size={16} /></button
      >
      <button
        disabled={!canMergeDown}
        title={$tr('Scal w dół')}
        aria-label={$tr('Scal w dół')}
        onclick={() => merge(false)}><Icon name="mergeDown" size={16} /></button
      >
      <button
        disabled={!canMergeVisible}
        title={$tr('Scal widoczne warstwy')}
        aria-label={$tr('Scal widoczne warstwy')}
        onclick={() => merge(true)}
        ><Icon name="mergeVisible" size={16} /></button
      >
      <button
        title={$tr('Usuń warstwę')}
        disabled={layers.length === 1}
        onclick={() => change('delete', active)}
        ><Icon name="trash" size={16} /></button
      >
    </div>
    <div class="rows">
      {#each rows as { layer, index, label }}
        <div class={['row', { current: index === active }]}>
          <button
            class="eye"
            title={$tr(layer.visible ? 'Ukryj' : 'Pokaż') + ' ' + label}
            aria-pressed={layer.visible}
            onclick={() => change('visibility', index)}
          >
            <Icon name={layer.visible ? 'eye' : 'hidden'} size={16} />
          </button>
          <button
            class="select"
            title={label}
            aria-pressed={index === active}
            onclick={() => change('select', index)}
            ondblclick={() => change('rename', index)}
          >
            <canvas {@attach thumbnail(index)}></canvas>
            <span>{label}</span>
          </button>
        </div>
      {/each}
    </div>
  </div>
</section>

<style>
  section {
    padding: 16px 14px;
  }
  h2 {
    margin: 0 6px 9px;
  }
  .controls,
  .row {
    display: flex;
    align-items: center;
  }
  .controls {
    justify-content: space-between;
    margin-bottom: 6px;
    color: #b9c3cf;
  }
  .controls button,
  .eye {
    padding: 0 5px;
    min-width: 28px;
  }
  .controls button {
    padding: 0 2px;
    min-width: 0;
    flex: 1;
  }
  .row {
    border-radius: 5px;
    margin-bottom: 3px;
  }
  .current {
    background: #234039;
    color: var(--mint);
  }
  .select {
    flex: 1;
    justify-content: flex-start;
    min-width: 0;
    padding: 5px;
    font-size: 13px;
  }
  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  canvas {
    width: 36px;
    height: 27px;
    border-radius: 2px;
    flex: none;
    background: repeating-conic-gradient(#4c505a 0 25%, #343842 0 50%) 0/10px
      10px;
  }
  .compact,
  .mobile {
    display: none;
  }
  @media (max-width: 700px) {
    section {
      padding: 2px 8px;
      position: relative;
      width: 100%;
    }
    h2,
    .stack {
      display: none;
    }
    .compact,
    .mobile {
      display: flex;
    }
    .compact {
      width: 100%;
      min-height: 26px;
      font-size: 12px;
      overflow: hidden;
    }
    .expanded .stack {
      display: block;
      position: absolute;
      bottom: 100%;
      right: 5px;
      left: 5px;
      background: var(--panel);
      box-shadow: 0 0 12px #0008;
      padding: 8px;
      max-height: 42dvh;
      overflow: auto;
      z-index: 3;
    }
  }
</style>
