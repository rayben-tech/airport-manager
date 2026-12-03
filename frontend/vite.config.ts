import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  if (mode === 'production') {
    const apiUrl = env.VITE_API_URL?.trim()
    if (!apiUrl) throw new Error('Set VITE_API_URL to the HTTPS API base ending in /api before building for production.')
    if (!apiUrl.startsWith('/') || apiUrl.startsWith('//')) {
      let parsed: URL
      try {
        parsed = new URL(apiUrl)
      } catch {
        throw new Error('VITE_API_URL must be an HTTPS API URL or a same-origin /api path.')
      }
      if (parsed.protocol !== 'https:' || !parsed.pathname.replace(/\/+$/, '').endsWith('/api')) {
        throw new Error('VITE_API_URL must use HTTPS and end in /api.')
      }
    } else if (!apiUrl.replace(/\/+$/, '').endsWith('/api')) {
      throw new Error('VITE_API_URL must end in /api.')
    }

    const requiredPrivacyFields = [
      'VITE_PRIVACY_CONTROLLER_NAME',
      'VITE_PRIVACY_CONTACT_EMAIL',
      'VITE_PRIVACY_PURPOSES',
      'VITE_PRIVACY_LEGAL_BASIS',
      'VITE_PRIVACY_RECIPIENTS',
      'VITE_PRIVACY_HOSTING_LOCATION',
      'VITE_PRIVACY_RETENTION',
      'VITE_PRIVACY_TRANSFERS',
      'VITE_PRIVACY_CNDP_REFERENCE',
      'VITE_PRIVACY_EFFECTIVE_DATE',
    ]
    const missingPrivacy = requiredPrivacyFields.filter((field) => {
      const value = env[field]?.trim().toLowerCase() ?? ''
      return !value || value.includes('example.com') || value.includes('à compléter') || value.includes('todo') || value.includes('<')
    })
    if (missingPrivacy.length) throw new Error(`Complete the reviewed privacy notice fields before production build: ${missingPrivacy.join(', ')}`)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(env.VITE_PRIVACY_CONTACT_EMAIL.trim())) {
      throw new Error('VITE_PRIVACY_CONTACT_EMAIL must be a valid contact email.')
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(env.VITE_PRIVACY_EFFECTIVE_DATE.trim())) {
      throw new Error('VITE_PRIVACY_EFFECTIVE_DATE must use YYYY-MM-DD.')
    }
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:8000',
          changeOrigin: true,
          headers: { origin: 'http://localhost:5173' },
        },
      },
    },
  }
})
