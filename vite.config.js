import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  define: {
    __SERVER_FORWARD_CONSOLE__: 'false',
    __BUNDLED_DEV__: 'false',
  },

  server: {
    host: '0.0.0.0',

    allowedHosts: [
      'vsnet-concentrate-extensive-thank.trycloudflare.com'
    ],

    watch: {
      ignored: [
        '**/SCP15_*.txt',
        '**/SCP15_*.sql',
        '**/SCP15_*.json',
        '**/SCP15_*.zip',
        '**/SCP15_*.log'
      ]
    }
  },

  optimizeDeps: {
    entries: ['index.html']
  }
})

