import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";

const siteUrl = "https://ys.wiki";

export default defineConfig({
	site: siteUrl,
	output: "static",
	integrations: [mdx()],
	markdown: {
		shikiConfig: {
			theme: "github-dark",
			wrap: true,
		},
	},
});
