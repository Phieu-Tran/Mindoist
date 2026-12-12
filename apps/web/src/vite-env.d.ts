/// <reference types="vite/client" />

/** False in E2E builds, which must not register the service worker. */
declare const __MINDOIST_PWA__: boolean;

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_API_REGION?: string;
  readonly VITE_STATUS_PAGE_URL?: string;
  readonly VITE_DESIGN_TOKENS_V2?: string;
  readonly VITE_UI_KIT?: string;
  readonly VITE_UI_KIT_SWITCHER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
