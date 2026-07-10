/**
 * A lightweight, browser-compatible frontmatter parser.
 * Replaces the gray-matter dependency from the blog-test1 Next.js project.
 */

export function parseFrontmatter(rawContent: string): {
  data: Record<string, any>;
  content: string;
} {
  const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: rawContent };

  const frontmatterStr = match[1];
  const body = match[2];
  const data: Record<string, any> = {};

  const lines = frontmatterStr.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.substring(0, colonIdx).trim();
    const rawVal = line.substring(colonIdx + 1).trim();

    if (!key) continue;

    // Handle array syntax: ["a", "b"] or [a, b]
    if (rawVal.startsWith('[')) {
      try {
        // Try direct JSON parse first
        data[key] = JSON.parse(rawVal);
      } catch {
        // Fall back to manual split
        const inner = rawVal.slice(1, -1);
        data[key] = inner
          .split(',')
          .map((s) => s.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
      }
      continue;
    }

    // Strip surrounding quotes
    if (
      (rawVal.startsWith('"') && rawVal.endsWith('"')) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'"))
    ) {
      data[key] = rawVal.slice(1, -1);
      continue;
    }

    data[key] = rawVal;
  }

  return { data, content: body };
}
