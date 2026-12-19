/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_PRODUCTION_API?: string;
  readonly VITE_LOCAL_API?: string;
  readonly VITE_TEST_API?: string;
}
