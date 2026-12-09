import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

/**
 * Adds <link rel="preload"> tags for the font files that match `pattern`, so the first
 * screen shows Poppins right away instead of switching fonts a moment later.
 */
function preloadFonts(pattern) {
  let base = '/'
  return {
    name: 'preload-fonts',
    apply: 'build',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        return Object.keys(bundle ?? {})
          .filter((file) => pattern.test(file))
          .map((file) => ({
            tag: 'link',
            attrs: { rel: 'preload', href: base + file, as: 'font', type: 'font/woff2', crossorigin: true },
            injectTo: 'head',
          }))
      },
    },
  }
}

/**
 * Adds <link rel="preconnect"> for the API server (VITE_API_URL), so the browser connects to
 * it while the app's files are still downloading, instead of after.
 */
function preconnectApi() {
  let origin = null
  return {
    name: 'preconnect-api',
    apply: 'build',
    configResolved(config) {
      try {
        // Same default as src/lib/api.js. A relative URL (API on the same site) needs no preconnect.
        origin = new URL(config.env.VITE_API_URL || 'http://localhost:8000').origin
      } catch {
        origin = null
      }
    },
    transformIndexHtml() {
      if (!origin) return []
      // crossorigin: API calls are CORS requests without cookies, which use their own connections.
      return [{ tag: 'link', attrs: { rel: 'preconnect', href: origin, crossorigin: true }, injectTo: 'head' }]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), preloadFonts(/poppins-latin-(400|500|600)-normal-[\w-]+\.woff2$/), preconnectApi()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Every page needs React and the router, and they rarely change, so they get their
            // own file that browsers keep cached between app updates. Rolldown splits the rest.
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|cookie|set-cookie-parser)[\\/]/,
            },
          ],
        },
      },
    },
  },
})
