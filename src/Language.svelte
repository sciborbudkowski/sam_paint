<svelte:options runes={true} />

<script lang="ts">
  import { language } from './i18n.ts'
</script>

<div class="languages" role="group" aria-label="Polski / English">
  <button
    lang="pl"
    aria-label="Polski"
    title="Polski"
    aria-pressed={$language === 'pl'}
    onclick={() => language.set('pl')}
  >
    <svg viewBox="0 0 30 18" aria-hidden="true"
      ><path fill="white" d="M0 0h30v18H0z" /><path
        fill="#dc143c"
        d="M0 9h30v9H0z"
      /></svg
    >
  </button>
  <button
    lang="en"
    aria-label="English"
    title="English"
    aria-pressed={$language === 'en'}
    onclick={() => language.set('en')}
  >
    <svg viewBox="0 0 30 18" aria-hidden="true">
      <path fill="#163a86" d="M0 0h30v18H0z" />
      <path stroke="white" stroke-width="4" d="M0 0l30 18M0 18L30 0" />
      <path stroke="#cf1635" stroke-width="1.6" d="M0 0l30 18M0 18L30 0" />
      <path stroke="white" stroke-width="6" d="M15 0v18M0 9h30" />
      <path stroke="#cf1635" stroke-width="3.6" d="M15 0v18M0 9h30" />
    </svg>
  </button>
</div>

<style>
  .languages {
    display: flex;
    gap: 4px;
    flex: none;
  }
  button {
    padding: 0 6px;
    border: 1px solid transparent;
    opacity: 0.72;
  }
  button[aria-pressed='true'] {
    border-color: #69ebc1;
    background: #234039;
    opacity: 1;
  }
  button:hover,
  button:focus-visible {
    opacity: 1;
  }
  svg {
    width: 24px;
    border-radius: 2px;
  }
  @media (max-width: 700px) {
    button {
      padding: 0 4px;
    }
    svg {
      width: 21px;
    }
  }
</style>
