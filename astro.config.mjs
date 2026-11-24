// @ts-check
import { defineConfig, envField } from "astro/config";
import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  // Every route renders on the server, except the homepage, which opts back into being static
  output: "server",
  adapter: node({ mode: "standalone" }),
  // Read at runtime from the environment (or `.env` in dev), never bundled into the build
  env: {
    schema: {
      AIRTABLE_TOKEN: envField.string({ context: "server", access: "secret" }),
      AIRTABLE_BASE_ID: envField.string({ context: "server", access: "secret", startsWith: "app" }),
    },
  },
  // A warm, light code theme that sits well on the organizer guide's white pages
  markdown: {
    shikiConfig: { theme: "rose-pine-dawn" },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
