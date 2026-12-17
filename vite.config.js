import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import { VitePWA } from 'vite-plugin-pwa'


export default defineConfig({
  plugins: [
    vue(),
    vueDevTools(),
    VitePWA({
      registerType: 'prompt',
      // Keep the original install URL. Vite emits the manifest link and registration.
      manifestFilename: 'manifest.json',
      includeAssets: ['robots.txt'],
      includeManifestIcons: false,
      manifest: {
        name: 'School Sinking Fund Tracker',
        short_name: 'SFund Tracker',
        description: 'A simple and effective system for managing student contributions. Works offline!',
        theme_color: '#14213d',
        background_color: '#14213d',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          {
            src: 'icons/S-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icons/S-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'icons/S-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      workbox: {
        // Take control on first install; later versions wait until the person taps Update now.
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        runtimeCaching: [
          {
            // Cache fonts (Google Fonts or self-hosted)
            urlPattern: ({ url }) =>
              url.origin === 'https://fonts.gstatic.com' ||
              url.pathname.startsWith('/fonts/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'font-cache',
              expiration: {
                maxEntries: 20,
                maxAgeSeconds: 60 * 60 * 24 * 365 // 1 year
              }
            }
          },
          {
            // Cache CSS, JS, Workers
            urlPattern: ({ request }) =>
              request.destination === 'style' ||
              request.destination === 'script' ||
              request.destination === 'worker',
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'asset-cache'
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    }
  }
})
