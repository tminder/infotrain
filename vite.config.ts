/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// Kennung dieses Builds (D-002): steckt im Code und in version.json. Weichen beide ab, lädt die App neu.
const BUILD_ID = process.env.GITHUB_SHA?.slice(0, 12) || new Date().toISOString()

const versionFile = (): Plugin => ({
  name: 'version-file',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD_ID }) })
  },
})

// Content-Security-Policy (D-002): nur im Build, der Entwicklungsserver braucht Inline-Skripte und WebSockets.
// Neue externe Dienste hier eintragen (und in den Datenschutztext, sobald es ihn gibt: F-004).
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // Microsoft-Anmeldung, Graph und Download aus SharePoint Embedded für die Teams-App (D-076, D-078)
  "connect-src 'self' https://*.supabase.co wss://*.supabase.co https://login.microsoftonline.com https://graph.microsoft.com https://*.sharepoint.com",
  "frame-src https://login.microsoftonline.com",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

const cspMeta = (): Plugin => ({
  name: 'csp-meta',
  apply: 'build',
  transformIndexHtml: () => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' }],
})

// BASE_PATH wird im GitHub-Pages-Workflow auf /infotrain/ gesetzt (D-001)
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  // Feste Uhr in den Tests (tests/setup.ts), damit feste Termine nicht irgendwann in der Vergangenheit liegen
  test: { setupFiles: ['tests/setup.ts'] },
  define: { __BUILD_ID__: JSON.stringify(BUILD_ID) },
  // Zweite Seite: Rücksprung nach der Microsoft-Anmeldung (D-076)
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('index.html', import.meta.url)),
        redirect: fileURLToPath(new URL('redirect.html', import.meta.url)),
      },
    },
  },
  plugins: [
    react(),
    versionFile(),
    cspMeta(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: false, // Registrierung in src/main.tsx (mit Update-Prüfung)
      includeAssets: ['favicon.svg', 'favicon-32.png', 'apple-touch-icon.png'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff2}'],
        // Dateien mit Endung (robots.txt …) nicht durch die App ersetzen
        navigateFallbackDenylist: [/\.[a-z0-9]+$/i],
      },
      manifest: {
        name: 'Infotrain – Informationen Stufe für Stufe',
        short_name: 'Infotrain',
        description: 'Informationen über Hierarchiestufen teilen. Jede Stufe entscheidet, was weitergeht.',
        theme_color: '#4338ca',
        background_color: '#f8fafc',
        display: 'standalone',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
      },
    }),
  ],
})
