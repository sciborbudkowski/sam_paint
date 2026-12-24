<script lang="ts">
  import { tr } from './i18n.ts'
  import Icon from './Icon.svelte'
  import { tick } from 'svelte'
  interface Props {
    groups: {
      name: string
      items: {
        label: string
        icon: string
        run: () => void
        key?: string
        disabled?: boolean
        divider?: boolean
      }[]
    }[]
  }
  let { groups }: Props = $props()
  let bar: HTMLDivElement
  let active = $state('')
  function outside(e: Event) {
    if (!bar.contains(e.target as Node)) active = ''
  }
  async function keys(e: KeyboardEvent) {
    const trigger = bar.querySelector<HTMLButtonElement>(
      'button[aria-expanded=true]',
    )
    if (e.key === 'Escape' && active) {
      e.stopPropagation()
      active = ''
      trigger?.focus()
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    if (!active) {
      active = (e.target as HTMLElement).closest('button')?.dataset.menu || ''
      await tick()
    }
    const buttons = Array.from(
      bar.querySelectorAll<HTMLButtonElement>('.dropdown button:enabled'),
    )
    const i = buttons.findIndex((b) => b === document.activeElement)
    buttons[
      e.key === 'ArrowDown'
        ? (i + 1) % buttons.length
        : i <= 0
          ? buttons.length - 1
          : i - 1
    ]?.focus()
  }
</script>

<svelte:window
  onpointerdown={outside}
  onfocusin={outside}
  onblur={() => (active = '')}
/>
<div class="menubar" bind:this={bar} role="group" aria-label={$tr('Menu')}>
  {#each groups as group}
    <div class="group">
      <button
        onkeydown={keys}
        class={{ active: active === group.name }}
        data-menu={group.name}
        aria-expanded={active === group.name}
        onclick={() => (active = active === group.name ? '' : group.name)}
        >{$tr(group.name)}</button
      >
      {#if active === group.name}
        <div class="dropdown">
          {#each group.items as item}
            {#if item.divider}<hr />{/if}
            <button
              onkeydown={keys}
              disabled={item.disabled}
              onclick={() => {
                active = ''
                item.run()
              }}
            >
              <Icon name={item.icon} size={16} />{$tr(
                item.label,
              )}{#if item.key}<kbd>{item.key}</kbd>{/if}
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/each}
</div>

<style>
  .menubar {
    display: flex;
    gap: 3px;
    padding-left: 18px;
    border-left: 1px solid var(--line);
  }
  .group {
    position: relative;
  }
  .group > button {
    padding: 0 12px;
  }
  .dropdown {
    position: absolute;
    top: calc(100% + 6px);
    left: 0;
    z-index: 5;
    min-width: 222px;
    max-height: calc(100dvh - 74px);
    overflow: auto;
    padding: 5px;
    border: 1px solid #414652;
    border-radius: 8px;
    background: #22262f;
    box-shadow: 0 10px 24px #0007;
  }
  .dropdown button {
    justify-content: flex-start;
    gap: 12px;
    width: 100%;
    font-size: 13px;
    white-space: nowrap;
    min-height: 35px;
  }
  hr {
    border: 0;
    border-top: 1px solid #383e4a;
    margin: 5px;
  }
  @media (max-width: 700px) {
    .menubar {
      padding: 0;
      border: none;
      margin-left: auto;
      gap: 0;
    }
    .group > button {
      padding: 0 7px;
      font-size: 13px;
    }
    .group {
      position: static;
    }
    .dropdown {
      left: auto;
      right: 8px;
      top: 48px;
    }
  }
</style>
