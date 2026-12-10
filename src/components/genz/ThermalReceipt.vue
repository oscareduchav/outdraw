<script setup>
defineProps({
  title: { type: String, default: '' },
  items: { type: Array, default: () => [] },
  total: { type: Object, default: null },
  footer: { type: String, default: '' },
})
</script>

<template>
  <section class="od-receipt not-prose mx-auto w-full max-w-xs bg-surface-raised px-5 py-7 font-mono text-[13px] text-fg">
    <p class="text-center font-semibold">{{ title }}</p>
    <hr class="od-receipt__cut" />
    <ul class="space-y-1.5">
      <li v-for="(item, i) in items" :key="i" class="flex items-baseline gap-2">
        <span class="min-w-0">{{ item.label }}</span>
        <span class="od-receipt__leader" />
        <span class="shrink-0 tabular-nums">{{ item.value }}</span>
      </li>
    </ul>
    <template v-if="total">
      <hr class="od-receipt__cut" />
      <p class="flex items-baseline justify-between gap-3 text-sm font-semibold">
        <span>{{ total.label }}</span>
        <span class="tabular-nums">{{ total.value }}</span>
      </p>
    </template>
    <p v-if="footer" class="mt-5 text-center text-xs text-fg-muted">{{ footer }}</p>
  </section>
</template>

<style>
.od-receipt {
  --tooth: 12px;
  -webkit-mask:
    conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) top / var(--tooth) 51% repeat-x,
    conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / var(--tooth) 51% repeat-x;
  mask:
    conic-gradient(from 135deg at top, #0000, #000 1deg 89deg, #0000 90deg) top / var(--tooth) 51% repeat-x,
    conic-gradient(from -45deg at bottom, #0000, #000 1deg 89deg, #0000 90deg) bottom / var(--tooth) 51% repeat-x;
}
.od-receipt__cut {
  margin: 0.75rem 0;
  border: 0;
  border-top: 1px dashed var(--color-fg-faint);
}
.od-receipt__leader {
  flex: 1;
  min-width: 1rem;
  border-bottom: 1px dotted var(--color-fg-faint);
}
</style>
