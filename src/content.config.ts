import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/*
 * The organizer guide at /docs: one Markdown file per page in src/content/docs. `index.md` is
 * /docs itself, every other file is /docs/<file name>. Pages are listed in the sidebar by `order`.
 */
const docs = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/docs" }),
  schema: z.object({
    title: z.string(),
    /** One line under the title, also used as the page's meta description */
    description: z.string(),
    order: z.number(),
  }),
});

export const collections = { docs };
