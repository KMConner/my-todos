import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { tool, createSdkMcpServer } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import { config } from "../config.js";

const ALLOWED_FILES = new Set(["todo.md"]);

const DEFAULT_CONTENT: Record<string, string> = {
  "todo.md": "# 実装タスク\n\n# PR レビュータスク\n\n# その他のタスク\n\n",
};

function resolveAndValidate(fileName: string): string {
  if (!ALLOWED_FILES.has(fileName)) {
    throw new Error(
      `File not allowed: ${fileName}. Allowed files: ${[...ALLOWED_FILES].join(", ")}`,
    );
  }
  const fullPath = path.resolve(config.dataDir, fileName);
  if (!fullPath.startsWith(config.dataDir + path.sep) && fullPath !== config.dataDir) {
    throw new Error(`Path traversal detected: ${fileName}`);
  }
  return fullPath;
}

function formatDateTime(date: Date): string {
  return date.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC");
}

function parseFrontmatter(content: string): { frontmatter: Record<string, string>; body: string } {
  const match = content.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { frontmatter: {}, body: content };
  }
  const frontmatter: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const colonIndex = line.indexOf(":");
    if (colonIndex > 0) {
      const key = line.slice(0, colonIndex).trim();
      const value = line.slice(colonIndex + 1).trim();
      frontmatter[key] = value;
    }
  }
  return { frontmatter, body: match[2] };
}

function buildFrontmatter(frontmatter: Record<string, string>): string {
  const lines = Object.entries(frontmatter).map(([key, value]) => `${key}: ${value}`);
  return `---\n${lines.join("\n")}\n---\n`;
}

export const markdownToolsServer = createSdkMcpServer({
  name: "markdown-tools",
  version: "1.0.0",
  tools: [
    tool(
      "read_markdown",
      "Read the contents of todo.md. Use this to check the current state of tasks. Returns the body content without frontmatter.",
      {
        file_name: z
          .enum(["todo.md"])
          .describe("The markdown file to read"),
      },
      async ({ file_name }) => {
        const fullPath = resolveAndValidate(file_name);
        try {
          const content = await readFile(fullPath, "utf-8");
          const { frontmatter, body } = parseFrontmatter(content);
          const lastUpdated = frontmatter["last_updated"] ?? "unknown";
          return {
            type: "text" as const,
            text: `Last updated: ${lastUpdated}\n\n${body}`,
          };
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === "ENOENT") {
            const defaultContent = DEFAULT_CONTENT[file_name] ?? "";
            const now = formatDateTime(new Date());
            const frontmatter = buildFrontmatter({ last_updated: now });
            const fullContent = frontmatter + defaultContent;
            await mkdir(path.dirname(fullPath), { recursive: true });
            await writeFile(fullPath, fullContent, "utf-8");
            return {
              type: "text" as const,
              text: `Last updated: ${now}\n\n${defaultContent}`,
            };
          }
          throw err;
        }
      },
    ),
    tool(
      "update_markdown",
      "Overwrite todo.md with new content. Always read the file first with read_markdown before updating. Do NOT include frontmatter in the content - it will be added automatically.",
      {
        file_name: z
          .enum(["todo.md"])
          .describe("The markdown file to update"),
        content: z
          .string()
          .describe("The complete new content to write to the file (without frontmatter)"),
      },
      async ({ file_name, content }) => {
        const fullPath = resolveAndValidate(file_name);
        const now = formatDateTime(new Date());
        const frontmatter = buildFrontmatter({ last_updated: now });
        const fullContent = frontmatter + content;
        await mkdir(path.dirname(fullPath), { recursive: true });
        await writeFile(fullPath, fullContent, "utf-8");
        return {
          type: "text" as const,
          text: `Successfully updated ${file_name} at ${now}`,
        };
      },
    ),
  ],
});
