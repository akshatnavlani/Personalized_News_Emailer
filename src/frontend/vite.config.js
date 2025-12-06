import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'url'
import { dirname, resolve } from 'path'
import fs from 'fs'

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// Project root is two levels up
const projectRoot = resolve(__dirname, '../..')

export default defineConfig(({ mode }) => {
  // Load env file based on mode
  const env = loadEnv(mode, __dirname, '')
  
  // HTTPS configuration
  const useHttps = env.VITE_USE_HTTPS === 'true'
  const certPath = resolve(projectRoot, 'certs')
  const keyFile = resolve(certPath, 'localhost-key.pem')
  const certFile = resolve(certPath, 'localhost-cert.pem')
  
  // Check if certificates exist
  const certsExist = fs.existsSync(keyFile) && fs.existsSync(certFile)
  
  let httpsConfig = undefined
  if (useHttps) {
    if (certsExist) {
      httpsConfig = {
        key: fs.readFileSync(keyFile),
        cert: fs.readFileSync(certFile)
      }
      console.log('🔐 HTTPS enabled for Vite dev server')
    } else {
      console.warn('⚠️  HTTPS requested but certificates not found')
      console.warn('📝 Run: npm run generate-certs or bash scripts/generate-certs.sh')
      console.warn('🔄 Falling back to HTTP')
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      https: httpsConfig,
      fs: {
        allow: [projectRoot]
      },
      port: 5173,
      strictPort: false,
      // Allow access from network
      host: true
    },
    build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore']
        }
      }
    },
    chunkSizeWarningLimit: 1000,
    sourcemap: false,
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true,
        drop_debugger: true
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src'),
      'react': resolve(__dirname, 'node_modules/react'),
      'react-dom': resolve(__dirname, 'node_modules/react-dom'),
      'react-router-dom': resolve(__dirname, 'node_modules/react-router-dom')
    },
    preserveSymlinks: false,
  }
  }
})