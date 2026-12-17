import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'

// The browser calls same-origin /api/* paths; Vite forwards them to the real APIs (no CORS issues).
const proxy: Record<string, ProxyOptions> = {
  '/api/ollama': {
    target: 'http://localhost:11434',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/api\/ollama/, ''),
  },
  '/api/todoist': {
    target: 'https://api.todoist.com',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/api\/todoist/, ''),
  },
  '/api/claude': {
    target: 'https://api.anthropic.com',
    changeOrigin: true,
    rewrite: (p) => p.replace(/^\/api\/claude/, ''),
  },
}

// https://vite.dev/config/
export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  server: { proxy },
  preview: { proxy },
  plugins: [tanstackRouter({ target: 'react', autoCodeSplitting: true }), react(), tailwindcss()],
})
