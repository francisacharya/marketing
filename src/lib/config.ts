function requireEnv(key: string, fallback?: string): string {
  const value = process.env[key] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback = ""): string {
  return process.env[key] ?? fallback;
}

export const config = {
  app: {
    url: optionalEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000"),
  },
  database: {
    url: optionalEnv("DATABASE_URL"),
  },
  encryption: {
    key: optionalEnv("ENCRYPTION_KEY"),
  },
  redis: {
    url: optionalEnv("REDIS_URL", "redis://localhost:6379"),
  },
  meta: {
    appId: optionalEnv("META_APP_ID"),
    appSecret: optionalEnv("META_APP_SECRET"),
    accessToken: optionalEnv("META_ACCESS_TOKEN"),
    adAccountId: optionalEnv("META_AD_ACCOUNT_ID"),
    webhookVerifyToken: optionalEnv("META_WEBHOOK_VERIFY_TOKEN"),
  },
  linkedin: {
    clientId: optionalEnv("LINKEDIN_CLIENT_ID"),
    clientSecret: optionalEnv("LINKEDIN_CLIENT_SECRET"),
    accessToken: optionalEnv("LINKEDIN_ACCESS_TOKEN"),
    adAccountId: optionalEnv("LINKEDIN_AD_ACCOUNT_ID"),
  },
  googleAds: {
    clientId: optionalEnv("GOOGLE_ADS_CLIENT_ID"),
    clientSecret: optionalEnv("GOOGLE_ADS_CLIENT_SECRET"),
    developerToken: optionalEnv("GOOGLE_ADS_DEVELOPER_TOKEN"),
    refreshToken: optionalEnv("GOOGLE_ADS_REFRESH_TOKEN"),
    customerId: optionalEnv("GOOGLE_ADS_CUSTOMER_ID"),
  },
  sparrowSms: {
    token: optionalEnv("SPARROW_SMS_TOKEN"),
    from: optionalEnv("SPARROW_SMS_FROM"),
    apiUrl: "https://api.sparrowsms.com/v2/sms/",
  },
} as const;

export { requireEnv, optionalEnv };
