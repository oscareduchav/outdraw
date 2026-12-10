<script setup>
/**
 * A control strip that does not exist on screen until asked for: pointer near the edge,
 * keyboard focus inside it, or `pinned` (keyboard toggle / tap on touch screens).
 */
defineProps({
  side: { type: String, required: true }, // top | bottom
  pinned: { type: Boolean, default: false },
})

const emit = defineEmits(['tap-edge'])

function onPointerDown(event) {
  // Mouse users already get hover; touch has none, so a tap on the edge pins the controls.
  if (event.pointerType !== 'mouse') emit('tap-edge')
}
</script>

<template>
  <div class="od-dock" :class="[`od-dock--${side}`, { 'od-dock--pinned': pinned }]" :data-dock="side">
    <div class="od-dock__edge" aria-hidden="true" @pointerdown="onPointerDown" />
    <div class="od-dock__panel">
      <slot />
    </div>
  </div>
</template>

<style>
.od-dock {
  --od-from: -8px;
  position: fixed;
  inset-inline: 0;
  z-index: 30;
  display: flex;
  justify-content: center;
  pointer-events: none;
}
.od-dock--top { top: 0; }
.od-dock--bottom { bottom: 0; --od-from: 8px; }
.od-dock__edge {
  position: absolute;
  inset-inline: 0;
  height: 32px;
  pointer-events: auto;
}
.od-dock--top .od-dock__edge { top: 0; }
.od-dock--bottom .od-dock__edge { bottom: 0; }
.od-dock__panel {
  position: relative;
  margin: 10px;
  max-width: calc(100vw - 20px);
  opacity: 0;
  transform: translateY(var(--od-from));
  /* Linger briefly after the pointer leaves so a shaky hand does not lose the menu. */
  transition: opacity 180ms ease 300ms, transform 180ms ease 300ms;
}
.od-dock__panel > * { pointer-events: none; }
.od-dock:hover .od-dock__panel,
.od-dock:has(:focus-visible) .od-dock__panel,
.od-dock:has(select:focus) .od-dock__panel,
.od-dock--pinned .od-dock__panel {
  opacity: 1;
  transform: none;
  transition-delay: 0s;
}
.od-dock:hover .od-dock__panel > *,
.od-dock:has(:focus-visible) .od-dock__panel > *,
.od-dock:has(select:focus) .od-dock__panel > *,
.od-dock--pinned .od-dock__panel > * {
  pointer-events: auto;
}
@media (prefers-reduced-motion: reduce) {
  .od-dock__panel { transform: none; transition: none; }
}
</style>
