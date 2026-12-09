/**
 * Lightweight Discord Activity environment detector & state bridge.
 * Works safely outside Discord in a normal browser tab and activates Discord metadata
 * when running inside a discordsays.com Activity iframe.
 */

export function isInsideDiscordActivity() {
  if (typeof window === 'undefined') return false
  return (
    window.location.hostname.endsWith('.discordsays.com') ||
    new URLSearchParams(window.location.search).has('frame_id')
  )
}

export function getDiscordClientId() {
  return import.meta.env.VITE_DISCORD_CLIENT_ID || ''
}
