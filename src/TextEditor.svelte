<script lang="ts">
  import { tr, language } from './i18n.ts'
  import { fontAPI, generic, rasterize } from './text.ts'
  import { type Mode } from './sam.ts'
  interface Props {
    mode: Mode
    insert: (data: NonNullable<ReturnType<typeof rasterize>>) => void
  }
  let { mode, insert }: Props = $props()
  let dialog: HTMLDialogElement
  let field: HTMLTextAreaElement
  let preview = $state<HTMLCanvasElement>()
  let text = $state('')
  let family = $state('monospace')
  let size = $state(16)
  let bold = $state(false)
  let italic = $state(false)
  let fonts = $state.raw<string[]>([])
  let status = $state('')
  let busy = $state(false)
  export function show(edit = false) {
    if (!edit) text = ''
    dialog.showModal()
    field.focus()
    field.select()
  }
  export function isOpen() {
    return dialog.open
  }
  async function loadFonts() {
    busy = true
    try {
      const list = await fontAPI.queryLocalFonts!()
      fonts = [...new Set(list.map((f) => f.family))].sort((a, b) =>
        a.localeCompare(b, $language),
      )
      status = fonts.length
        ? 'Dostępne rodziny czcionek'
        : 'Brak listy. Wpisz nazwę ręcznie.'
    } catch {
      status = 'Brak dostępu do listy. Wpisz nazwę ręcznie.'
    } finally {
      busy = false
    }
  }
  const data = $derived(
    Number.isInteger(size) && size >= 5 && size <= 192 && family.trim()
      ? rasterize(text, family, size, bold, italic, mode)
      : null,
  )
  $effect(() => {
    if (preview && data) {
      preview.width = data.w
      preview.height = data.h
      const ctx = preview.getContext('2d')!
      ctx.fillStyle = '#fff'
      data.pixels.forEach((v, i) => {
        if (v === 0) ctx.fillRect(i % data!.w, Math.floor(i / data!.w), 1, 1)
      })
    }
  })
  function apply() {
    if (!data) return
    dialog.close()
    insert(data)
  }
</script>

<dialog bind:this={dialog} aria-label={$tr('Wstaw tekst')}>
  <form
    onsubmit={(e) => {
      e.preventDefault()
      apply()
    }}
  >
    <h2>{$tr('Wstaw tekst')}</h2>
    <textarea
      bind:this={field}
      bind:value={text}
      maxlength="1024"
      rows="3"
      placeholder={$tr('Wpisz tekst…')}
      aria-label={$tr('Tekst')}
      onkeydown={(e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
          e.preventDefault()
          e.stopPropagation()
          apply()
        }
      }}></textarea>
    <label
      >{$tr('Czcionka')}
      <select bind:value={family}>
        {#each [...generic, ...fonts] as f}<option value={f}>{f}</option>{/each}
        {#if !generic.includes(family) && !fonts.includes(family)}<option
            value={family}>{family || $tr('Nazwa własna')}</option
          >{/if}
      </select></label
    >
    <div class="row">
      <input
        aria-label={$tr('Nazwa czcionki')}
        placeholder={$tr('Wpisz nazwę czcionki')}
        bind:value={family}
      />
      {#if fontAPI.queryLocalFonts}<button
          type="button"
          disabled={busy}
          onclick={loadFonts}>{$tr('Wczytaj systemowe')}</button
        >{/if}
    </div>
    <small
      >{status
        ? $tr(status) + (fonts.length ? ' (' + fonts.length + ')' : '')
        : $tr(
            'Możesz wpisać nazwę ręcznie. Brakującą czcionkę zastąpi sans-serif.',
          )}</small
    >
    <div class="row">
      <label
        >{$tr('Rozmiar')}
        <input type="number" min="5" max="192" required bind:value={size} /> px</label
      >
      <button
        type="button"
        class={{ active: bold }}
        aria-pressed={bold}
        onclick={() => (bold = !bold)}>{$tr('Pogrubienie')}</button
      >
      <button
        type="button"
        class={{ active: italic }}
        aria-pressed={italic}
        onclick={() => (italic = !italic)}>{$tr('Kursywa')}</button
      >
    </div>
    <div class="sample">
      {#if data}<canvas
          bind:this={preview}
          style:width={data.w * (mode === 3 ? 1 : 2) + 'px'}
          style:aspect-ratio={data.w / (mode === 3 ? 2 : 1) / data.h}
        ></canvas>
      {:else}{text.trim()
          ? $tr('Sprawdź nazwę i rozmiar. Napis musi zmieścić się na ekranie.')
          : $tr('Podgląd tekstu')}{/if}
    </div>
    <div class="row end">
      <button type="button" onclick={() => dialog.close()}
        >{$tr('Anuluj')}</button
      >
      <button type="submit" class="primary" disabled={!data}
        >{$tr('Umieść na płótnie')}</button
      >
    </div>
  </form>
</dialog>

<style>
  dialog {
    width: min(560px, 96vw);
  }
  form {
    display: grid;
    gap: 12px;
    min-width: 0;
  }
  h2 {
    margin: 0;
  }
  textarea,
  input,
  select {
    min-width: 0;
    background: #11141a;
    border: 1px solid #444b57;
    border-radius: 6px;
    padding: 8px;
    font: inherit;
    color: inherit;
  }
  textarea {
    resize: vertical;
    width: 100%;
    user-select: text;
  }
  label,
  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
  }
  select,
  input:not([type='number']) {
    flex: 1;
  }
  input[type='number'] {
    width: 75px;
  }
  button:not(.primary) {
    border: 1px solid #444b57;
  }
  small,
  .sample {
    color: #acb3c2;
  }
  .sample {
    display: grid;
    place-items: center;
    min-height: 84px;
    background: #101218;
    padding: 8px;
    border-radius: 6px;
  }
  canvas {
    max-width: 100%;
  }
  .end {
    justify-content: flex-end;
  }
</style>
