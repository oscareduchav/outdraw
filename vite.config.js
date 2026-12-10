import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const apiPort = Number(process.env.PORT) || 3001

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    // Discord loads the Activity through its proxy / a dev tunnel, not from localhost.
    allowedHosts: ['.trycloudflare.com', '.discordsays.com'],
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${apiPort}`,
        changeOrigin: true,
        // The API needs to know when a request came in through a tunnel (voice feed access).
        xfwd: true,
      },
    },
  },
})
