import { getCollection } from "astro:content";

export async function GET() {
	const posts = await getCollection("posts", ({ data }) => !data.draft);
	const data = posts.map((p) => ({
		slug: p.id,
		title: p.data.title,
		description: p.data.description,
		tags: p.data.tags,
		published: p.data.published.toISOString().split("T")[0],
	}));
	return new Response(JSON.stringify(data), {
		headers: { "Content-Type": "application/json" },
	});
}
