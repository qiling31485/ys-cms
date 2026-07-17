import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const POSTS_DIR = path.resolve(__dirname, "../../content/posts");

export interface PostData {
	title: string;
	published: string;
	description: string;
	tags: string[];
	draft: boolean;
	content: string;
}

/** 将文章保存为 .md 文件 */
export function savePost(slug: string, data: PostData): void {
	const date = data.published.split("T")[0] || new Date().toISOString().split("T")[0];
	const frontmatter = [
		"---",
		`title: "${data.title.replace(/"/g, '\\"')}"`,
		`published: ${date}`,
		data.description ? `description: "${data.description.replace(/"/g, '\\"')}"` : "",
		data.tags.length > 0 ? `tags: [${data.tags.map((t) => `"${t}"`).join(", ")}]` : "",
		data.draft ? "draft: true" : "",
		"---",
	]
		.filter(Boolean)
		.join("\n");

	const markdown = `${frontmatter}\n\n${data.content}`;
	const filePath = path.join(POSTS_DIR, `${slug}.md`);
	fs.mkdirSync(POSTS_DIR, { recursive: true });
	fs.writeFileSync(filePath, markdown, "utf-8");
}

/** 从 .md 文件读取文章 */
export function readPost(slug: string): PostData | null {
	const filePath = path.join(POSTS_DIR, `${slug}.md`);
	if (!fs.existsSync(filePath)) return null;

	const raw = fs.readFileSync(filePath, "utf-8");
	const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
	if (!match) return null;

	const frontmatter: Record<string, unknown> = {};
	for (const line of match[1].split("\n")) {
		const kv = line.match(/^(\w+):\s*(.+)$/);
		if (kv) {
			let value = kv[2].trim();
			if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
			if (value.startsWith("[") && value.endsWith("]")) {
				try { value = JSON.parse(value.replace(/'/g, '"')); } catch { value = []; }
			}
			frontmatter[kv[1]] = value;
		}
	}

	return {
		title: (frontmatter.title as string) || "",
		published: (frontmatter.published as string) || "",
		description: (frontmatter.description as string) || "",
		tags: (frontmatter.tags as string[]) || [],
		draft: (frontmatter.draft as boolean) || false,
		content: match[2].trim(),
	};
}

/** 获取所有文章 slug */
export function listPosts(): string[] {
	if (!fs.existsSync(POSTS_DIR)) return [];
	return fs
		.readdirSync(POSTS_DIR)
		.filter((f) => f.endsWith(".md"))
		.map((f) => f.replace(/\.md$/, ""));
}
