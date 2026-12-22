import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base relativa: funciona en GitHub Pages con cualquier nombre de repositorio
export default defineConfig({ base: './', plugins: [react(), tailwindcss()] base: '/tripmates/', })
