import { describe, expect, it, vi } from "vitest";
import { resolveCiVersions } from "./ci-versions";

function release(tag: string, overrides: Record<string, unknown> = {}) {
  return { tag_name: tag, draft: false, prerelease: false, published_at: "2026-12-31T00:00:00Z",
    html_url: `https://github.com/lucash-org/lucash-audit-action/releases/tag/${tag}`, ...overrides };
}
function catalog(names: string[], next = false, cursor: string | null = null) {
  return { data: { ciCatalogResource: { fullPath: "lucash-org/lucash-ci",
    versions: { nodes: names.map(name => ({ name })), pageInfo: { hasNextPage: next, endCursor: cursor } } } } };
}
function response(value: unknown) { return new Response(JSON.stringify(value)); }
function mockRequests(github: unknown, gitlab: unknown, cache: unknown = null) {
  return vi.fn(async (url: string | URL | Request) => {
    const href = String(url);
    if (href.startsWith("https://api.github.com/")) return response(github);
    if (href.startsWith("https://gitlab.com/api/graphql?")) return response(gitlab);
    if (href === "https://lucash.org/ci-versions.json") return response(cache);
    throw new Error("Unexpected endpoint");
  });
}

describe("CI examples use independently published stable versions", () => {
  it("uses latest public GitHub release and greatest stable Catalog version", async () => {
    const fetcher = mockRequests(release("v1.2.3"), catalog(["1.10.0", "1.2.9", "2.0.0-rc.1", "1.9.0"]));
    expect(await resolveCiVersions(fetcher)).toEqual({ github: "v1.2.3", gitlab: "1.10.0" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("follows Catalog pagination without trusting ordering", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      const href = String(url);
      if (href.startsWith("https://api.github.com/")) return response(release("v1.1.0"));
      const after = JSON.parse(new URL(href).searchParams.get("variables")!).after;
      return response(after === null ? catalog(["1.2.0"], true, "next") : catalog(["1.10.0"]));
    });
    expect(await resolveCiVersions(fetcher)).toEqual({ github: "v1.1.0", gitlab: "1.10.0" });
  });
  it("retains cached GitHub version if release is not public and updates GitLab", async () => {
    expect(await resolveCiVersions(mockRequests(release("v2.0.0", { draft: true }), catalog(["1.4.0"]),
      { github: "v1.3.1", gitlab: "1.2.0" }))).toEqual({ github: "v1.3.1", gitlab: "1.4.0" });
  });
  it("uses cached GitLab version when Catalog fails, while updating GitHub", async () => {
    expect(await resolveCiVersions(mockRequests(release("v1.4.0"), { errors: [{}] },
      { github: "v1.3.1", gitlab: "1.3.0" }))).toEqual({ github: "v1.4.0", gitlab: "1.3.0" });
  });
  it("rejects prerelease, malformed version, and unexpected repository data", async () => {
    expect(await resolveCiVersions(mockRequests(release("v2.0.0-rc.1"), catalog(["9.0.0\n    inputs:", "01.2.3", "9.0.0\n"]),
      { github: "v1.1.0\nrun: bad", gitlab: "2.0.0-rc.1" }))).toEqual({ github: "v1.1.0", gitlab: "1.1.0" });
    expect(await resolveCiVersions(mockRequests(release("v2.0.0", { html_url: "https://example.com" }),
      { data: { ciCatalogResource: { fullPath: "other/repo", versions: { nodes: [{ name: "9.9.9" }] } } } })))
      .toEqual({ github: "v1.1.0", gitlab: "1.1.0" });
  });
  it("safely falls back after HTTP errors, invalid JSON, and no cache", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => String(url).includes("github")
      ? new Response("limit", { status: 429 }) : new Response("not json"));
    expect(await resolveCiVersions(fetcher)).toEqual({ github: "v1.1.0", gitlab: "1.1.0" });
  });
  it("does not use a partial Catalog result after a repeated cursor", async () => {
    expect(await resolveCiVersions(mockRequests(release("v1.1.0"), catalog(["9.0.0"], true, "repeat"),
      { github: "v1.1.0", gitlab: "1.3.0" }))).toEqual({ github: "v1.1.0", gitlab: "1.3.0" });
  });
});
