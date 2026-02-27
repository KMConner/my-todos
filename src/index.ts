import "dotenv/config";
import { app } from "./slack/app.js";
import { registerHandlers } from "./slack/handlers.js";

registerHandlers(app);

await app.start();
console.log("Bot is running");
