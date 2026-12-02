import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins:[react()],
  build:{chunkSizeWarningLimit:1600},
  // Agent screenshots and harness output are written while the dev server runs;
  // watching them crashes Vite on Windows with EBUSY.
  server:{watch:{ignored:['**/.agents/**','**/scripts/**']}},
})
