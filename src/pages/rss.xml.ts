import rss from "@astrojs/rss";
import { getCollection } from "astro:content";
import { siteConfig } from "@/config";

export async function GET(context) {
	const posts = await getCollection("posts", ({ data }) => !data.draft);
	posts.sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
	return rss({
		title: siteConfig.title,
		description: siteConfig.description,
		site: context.site,
		items: posts.map((post) => ({
			title: post.data.title,
			pubDate: post.data.published,
			description: post.data.description,
			link: `/posts/${post.id}/`,
		})),
	});
}
