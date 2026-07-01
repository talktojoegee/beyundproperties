export const LAHOMES_ASSETS = '/lahomes/assets';

export const LAHOMES_CSS = {
  vendor: `${LAHOMES_ASSETS}/css/vendor.min.css`,
  icons: `${LAHOMES_ASSETS}/css/icons.min.css`,
  app: `${LAHOMES_ASSETS}/css/app.min.css`,
} as const;

export const LAHOMES_JS = {
  config: `${LAHOMES_ASSETS}/js/config.min.js`,
  vendor: `${LAHOMES_ASSETS}/js/vendor.js`,
  app: `${LAHOMES_ASSETS}/js/app.js`,
} as const;
