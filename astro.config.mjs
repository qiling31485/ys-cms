import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";

const siteUrl = "https://ys.wiki";

export default defineConfig({
	site: siteUrl,
	output: "static",
	integrations: [mdx(), sitemap()],
	markdown: {
		shikiConfig: {
			theme: "github-dark",
			wrap: true,
		},
	},
});
