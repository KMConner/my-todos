import { query, type SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { SYSTEM_PROMPT } from "./system-prompt.js";
import { markdownToolsServer } from "./tools.js";

export type ConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export async function runAgent(
  userMessage: string,
  conversationHistory: ConversationMessage[] = []
): Promise<string> {
  // Build context from conversation history
  let contextMessage = userMessage;
  if (conversationHistory.length > 0) {
    const historyText = conversationHistory
      .map((msg) => `${msg.role === "user" ? "User" : "Assistant"}: ${msg.content}`)
      .join("\n\n");
    contextMessage = `## Previous conversation in this thread:\n${historyText}\n\n## Current message:\n${userMessage}`;
  }

  async function* createPrompt(): AsyncGenerator<{
    type: "user";
    message: { role: "user"; content: string };
    parent_tool_use_id: null;
    session_id: string;
  }> {
    yield {
      type: "user" as const,
      message: {
        role: "user" as const,
        content: contextMessage,
      },
      parent_tool_use_id: null,
      session_id: "",
    };
  }

  let result = "";

  for await (const message of query({
    prompt: createPrompt(),
    options: {
      model: "sonnet",
      systemPrompt: SYSTEM_PROMPT,
      maxTurns: 10,
      permissionMode: "bypassPermissions",
      allowedTools: [
        "mcp__markdown-tools__read_markdown",
        "mcp__markdown-tools__update_markdown",
      ],
      mcpServers: {
        "markdown-tools": markdownToolsServer,
      },
    },
  })) {
    if (message.type === "result") {
      if (message.subtype === "success") {
        result = message.result;
      } else {
        const errorDetail =
          "errors" in message
            ? (message as SDKMessage & { errors?: string[] }).errors?.join("\n")
            : message.subtype;
        throw new Error(`Agent error: ${errorDetail ?? message.subtype}`);
      }
    }
  }

  return result || "Task completed.";
}
