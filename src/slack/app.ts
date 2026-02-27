import { App } from "@slack/bolt";
import { config } from "../config.js";

export const app = new App({
  token: config.slackBotToken,
  appToken: config.slackAppToken,
  socketMode: true,
});
