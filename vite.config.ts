import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

const icons = [192, 512].flatMap(s => ['icon', 'maskable'].map(n => ({
  src: `${n}-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: n === 'icon' ? 'any' : 'maskable',
})))

export default defineConfig({
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'prompt',
    manifest: {
      name: 'TripMates', short_name: 'TripMates', description: 'Organiza viajes entre amigos', lang: 'es',
      display: 'standalone', theme_color: '#0f766e', background_color: '#f2f6f6', icons,
    },
    // Solo archivos de la propia app. Sin runtimeCaching: nada de Supabase ni documentos.
    workbox: { globPatterns: ['**/*.{js,css,html,png}'], cleanupOutdatedCaches: true, importScripts: ['push-sw.js'] },
  })],
  base: '/tripmates2/',
})
