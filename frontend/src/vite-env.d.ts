/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Backend base URL including /api, for example https://my-api.up.railway.app/api */
  readonly VITE_API_URL?: string
  readonly VITE_SUPPORT_PHONE?: string
  readonly VITE_PRIVACY_CONTROLLER_NAME?: string
  readonly VITE_PRIVACY_CONTACT_EMAIL?: string
  readonly VITE_PRIVACY_PURPOSES?: string
  readonly VITE_PRIVACY_LEGAL_BASIS?: string
  readonly VITE_PRIVACY_RECIPIENTS?: string
  readonly VITE_PRIVACY_HOSTING_LOCATION?: string
  readonly VITE_PRIVACY_RETENTION?: string
  readonly VITE_PRIVACY_TRANSFERS?: string
  readonly VITE_PRIVACY_CNDP_REFERENCE?: string
  readonly VITE_PRIVACY_EFFECTIVE_DATE?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
