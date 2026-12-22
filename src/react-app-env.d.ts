/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_AMPLITUDE_API_KEY?: string;
  readonly VITE_KAKAO_REST_API_KEY?: string;
  readonly VITE_GOOGLE_CLIENT_ID?: string;
  readonly VITE_APPLE_SERVICE_ID?: string;
  readonly VITE_GOOGLE_PLACES_API_KEY?: string;
  readonly VITE_TMDB_ACCESS_TOKEN?: string;
  readonly VITE_ADSENSE_CLIENT?: string;
  readonly VITE_ADSENSE_SLOT_FLIP?: string;
  readonly VITE_ADSENSE_SLOT_SEARCH?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
