import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const posts = defineCollection({
	loader: glob({ pattern: "**/*.{md,mdx}", base: "./src/content/posts" }),
	schema: z.object({
		title: z.string(),
		published: z.date(),
		updated: z.date().optional(),
		description: z.string().default(""),
		tags: z.array(z.string()).default([]),
		draft: z.boolean().default(false),
		image: z.string().optional(),
	}),
});

export const collections = { posts };
