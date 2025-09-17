export interface EnvironmentVariables {
  port: number;
  postgres: {
    user: string;
    password: string;
    password_encoded: string;
  };
  database: {
    url: string;
    url_postgres: string;
  };
  lead_handler_app_port: string;
  lead_handler_frontend_port: string
  vlasnyk_token: string
  legkokbbb_token: string
  taipan_token: string
  onion_token: string
  london_token: string
  pool_token: string
  telegram_bot_token: string
  node_env: string
  smsclub_api_key: string
  react_app_password: string
  robotnik_url: string
}

export default (): EnvironmentVariables => ({
  port: parseInt(process.env.PORT, 10) || 3000,
  postgres: {
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    password_encoded: process.env.POSTGRES_PASSWORD_ENCODED,
  },
  database: {
    url: process.env.DATABASE_URL,
    url_postgres: process.env.DATABASE_URL_POSTGRES,
  },
  lead_handler_app_port: process.env.LEAD_HANDLER_APP_PORT,
  lead_handler_frontend_port: process.env.LEAD_HANDLER_FRONTEND_PORT,
  vlasnyk_token: process.env.VLASNYK_TOKEN,
  legkokbbb_token: process.env.LEGKOKBBB_TOKEN,
  taipan_token: process.env.TAIPAN_TOKEN,
  onion_token: process.env.ONION_TOKEN,
  london_token: process.env.LONDON_TOKEN,
  pool_token: process.env.POOL_TOKEN,
  telegram_bot_token: process.env.TELEGRAM_BOT_TOKEN,
  node_env: process.env.NODE_ENV,
  smsclub_api_key: process.env.SMSCLUB_API_KEY,
  react_app_password: process.env.REACT_APP_PASSWORD,
  robotnik_url: process.env.ROBOTNIK_URL,
});
