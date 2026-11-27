import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const metaPixelNoscript = {
  name: 'meta-pixel-noscript',
  transformIndexHtml(html: string) {
    const tag = `<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=28467086999576585&ev=PageView&noscript=1" /></noscript>`
    return html.replace('<!-- End Meta Pixel Code -->', `<!-- End Meta Pixel Code -->\n    ${tag}`)
  },
}

export default defineConfig({
  plugins: [react(), tailwindcss(), metaPixelNoscript],
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin-allow-popups',
    },
  },
})
