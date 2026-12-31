import type { APIRoute } from "astro";
import { buildCiVersions } from "../lib/ci-versions";

export const GET: APIRoute = async () => new Response(JSON.stringify(await buildCiVersions()), {
  headers: { "Content-Type": "application/json; charset=utf-8" },
});
