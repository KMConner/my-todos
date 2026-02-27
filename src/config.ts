import path from "node:path";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  slackBotToken: requireEnv("SLACK_BOT_TOKEN"),
  slackAppToken: requireEnv("SLACK_APP_TOKEN"),
  // anthropicApiKey: requireEnv("ANTHROPIC_API_KEY"),
  dataDir: path.resolve(process.env["DATA_DIR"] ?? "./data"),
} as const;
