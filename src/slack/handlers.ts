import type { App, AllMiddlewareArgs, SlackEventMiddlewareArgs } from "@slack/bolt";
import type { WebClient } from "@slack/web-api";
import { runAgent, type ConversationMessage } from "../agent/runner.js";
import { addReaction, removeReaction } from "./reactions.js";

export function registerHandlers(app: App): void {
  app.event("app_mention", handleMention);
}

async function getThreadHistory(
  client: WebClient,
  channel: string,
  threadTs: string,
  currentTs: string,
  botUserId: string
): Promise<ConversationMessage[]> {
  const result = await client.conversations.replies({
    channel,
    ts: threadTs,
    limit: 50,
  });

  if (!result.messages) {
    return [];
  }

  return result.messages
    .filter((msg) => msg.ts !== currentTs && msg.text)
    .map((msg) => ({
      role: msg.user === botUserId ? ("assistant" as const) : ("user" as const),
      content: msg.text!.replace(/<@[A-Z0-9]+>/g, "").trim(),
    }));
}

async function handleMention({
  event,
  client,
  say,
  context,
}: AllMiddlewareArgs & SlackEventMiddlewareArgs<"app_mention">): Promise<void> {
  const { channel, ts: messageTs, text, thread_ts } = event;
  const threadTs = thread_ts ?? messageTs;
  const botUserId = context.botUserId ?? "";

  try {
    await addReaction(client, channel, messageTs, "eyes");

    const userText = text.replace(/<@[A-Z0-9]+>/g, "").trim();

    // Get thread history if this is a reply in a thread
    let conversationHistory: ConversationMessage[] = [];
    if (thread_ts) {
      conversationHistory = await getThreadHistory(
        client,
        channel,
        thread_ts,
        messageTs,
        botUserId
      );
    }

    await removeReaction(client, channel, messageTs, "eyes");
    await addReaction(client, channel, messageTs, "hourglass_flowing_sand");

    const response = await runAgent(userText, conversationHistory);

    await say({ text: response, thread_ts: threadTs });

    await removeReaction(client, channel, messageTs, "hourglass_flowing_sand");
    await addReaction(client, channel, messageTs, "white_check_mark");
  } catch (error) {
    console.error("Error handling mention:", error);
    if (error instanceof Error && error.stack) {
      console.error("Stack trace:", error.stack);
    }

    await removeReaction(client, channel, messageTs, "hourglass_flowing_sand").catch(() => {});
    await addReaction(client, channel, messageTs, "warning").catch(() => {});

    const errorMessage =
      error instanceof Error ? error.message : "An unexpected error occurred";
    await say({
      text: `エラーが発生しました: ${errorMessage}`,
      thread_ts: threadTs,
    });
  }
}
