import type { WebClient } from "@slack/web-api";

export async function addReaction(
  client: WebClient,
  channel: string,
  timestamp: string,
  name: string,
): Promise<void> {
  await client.reactions.add({ channel, timestamp, name });
}

export async function removeReaction(
  client: WebClient,
  channel: string,
  timestamp: string,
  name: string,
): Promise<void> {
  await client.reactions.remove({ channel, timestamp, name }).catch(() => {});
}
