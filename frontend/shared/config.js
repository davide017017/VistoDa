const PROD_DOMAIN = "vistoda.netlify.app";

const PROD_API_URL = "https://vistoda-backend.onrender.com";

const DEV_API_URL = "http://127.0.0.1:8000";

const isDev = !location.hostname.includes(PROD_DOMAIN);

export const API_BASE_URL = isDev ? DEV_API_URL : PROD_API_URL;
