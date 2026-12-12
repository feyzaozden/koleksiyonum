import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  base: '/collection-app/',
  build: {
    outDir: 'backend/pages/collection-ui',
    rollupOptions: {
      input: 'collection-app.html',
      // Yazı tipleri sabit adla çıkar: giriş sayfası (backend/pages/auth.html) da aynı dosyaları kullanır.
      output: { assetFileNames: asset => /\.woff2$/.test(asset.names?.[0] || '') ? 'assets/[name][extname]' : 'assets/[name]-[hash][extname]' },
    },
  },
})
