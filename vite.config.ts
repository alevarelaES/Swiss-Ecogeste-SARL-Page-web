import { defineConfig } from 'vite'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 4000,
  },
  ssr: {
    // Paquets CommonJS à inclure dans le bundle du pré-rendu (sinon leurs exports nommés échouent sous Node)
    noExternal: ['react-helmet-async'],
  },
  build: {
    // Lu par le pré-rendu pour précharger le fichier JS de chaque page (supprimé ensuite)
    manifest: true,
  },
  plugins: [
    // The React and Tailwind plugins are both required for Make, even if
    // Tailwind is not being actively used – do not remove them
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      // Alias @ to the src directory
      '@': path.resolve(__dirname, './src'),
    },
  },
})
