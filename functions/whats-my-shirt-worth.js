/* Cloudflare Pages Function: /whats-my-shirt-worth
   Ver functions/_lib/serve-category.js y SEO_PROGRESS.md. */
import { serveCategoryNoTrailingSlash } from "./_lib/serve-category.js";

export async function onRequest(context) {
  return serveCategoryNoTrailingSlash(context, "/whats-my-shirt-worth");
}
