export interface CiVersions {
  github: string;
  gitlab: string;
}

// Known, published versions that support the CI examples. Keep this fallback
// for the first build or a simultaneous upstream and site-cache outage.
const BASELINE: CiVersions = { github: "v1.1.0", gitlab: "1.1.0" };
const GITHUB_RELEASE = "https://api.github.com/repos/lucash-org/lucash-audit-action/releases/latest";
const GITLAB_GRAPHQL = "https://gitlab.com/api/graphql";
const CACHE = "https://lucash.org/ci-versions.json";
const CATALOG_QUERY = 'query($after:String){ciCatalogResource(fullPath:"lucash-org/lucash-ci"){fullPath versions(first:100,after:$after){nodes{name} pageInfo{hasNextPage endCursor}}}}';
const STABLE = /^(0|[1-9][0-9]{0,7})\.(0|[1-9][0-9]{0,7})\.(0|[1-9][0-9]{0,7})$/;

function stable(value: unknown, prefix = ""): value is string {
  return typeof value === "string" && value === value.trim() && value.startsWith(prefix) && STABLE.test(value.slice(prefix.length));
}

function compare(a: string, b: string): number {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

async function json(url: string, fetcher: typeof fetch): Promise<unknown> {
  try {
    const response = await fetcher(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return await response.json();
  } catch {
    // Fall back to the last published values on a transient network or JSON error.
  }
  return undefined;
}

function record(value: unknown): Record<string, unknown> | undefined {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

async function githubVersion(fetcher: typeof fetch): Promise<string | undefined> {
  const release = record(await json(GITHUB_RELEASE, fetcher));
  const tag = release?.tag_name;
  if (stable(tag, "v") && release?.draft === false && release.prerelease === false &&
      typeof release.published_at === "string" && release.published_at.length > 0 &&
      release.html_url === `https://github.com/lucash-org/lucash-audit-action/releases/tag/${tag}` &&
      compare(tag.slice(1), BASELINE.github.slice(1)) >= 0) {
    return tag;
  }
  return undefined;
}

async function gitlabVersion(fetcher: typeof fetch): Promise<string | undefined> {
  let after: string | null = null;
  let newest: string | undefined;
  const seen = new Set<string>();
  // Catalog GraphQL is public and does not require a visitor or build token.
  // Scan all pages (bounded defensively) rather than relying on their order.
  for (let page = 0; page < 20; page++) {
    const url = new URL(GITLAB_GRAPHQL);
    url.searchParams.set("query", CATALOG_QUERY);
    url.searchParams.set("variables", JSON.stringify({ after }));
    const body = record(await json(url.href, fetcher));
    if (!body || body.errors) return undefined;
    const resource = record(record(body.data)?.ciCatalogResource);
    const versions = record(resource?.versions);
    const info = record(versions?.pageInfo);
    if (resource?.fullPath !== "lucash-org/lucash-ci" || !Array.isArray(versions?.nodes) ||
        typeof info?.hasNextPage !== "boolean") return undefined;
    for (const item of versions.nodes) {
      const name = record(item)?.name;
      if (stable(name) && compare(name, BASELINE.gitlab) >= 0 &&
          (!newest || compare(name, newest) > 0)) newest = name;
    }
    if (!info.hasNextPage) return newest;
    if (typeof info.endCursor !== "string" || !info.endCursor || seen.has(info.endCursor)) return undefined;
    seen.add(info.endCursor);
    after = info.endCursor;
  }
  return undefined;
}

// Each channel resolves independently: one failed service must not prevent a
// newer valid release on the other. Only exact, stable tags enter YAML.
export async function resolveCiVersions(fetcher: typeof fetch = fetch): Promise<CiVersions> {
  const [github, gitlab] = await Promise.all([githubVersion(fetcher), gitlabVersion(fetcher)]);
  if (github && gitlab) return { github, gitlab };
  console.warn("lucash CI versions: using the last known version for an unavailable channel");
  const cached = record(await json(CACHE, fetcher));
  return {
    github: github ?? (stable(cached?.github, "v") && compare(cached.github.slice(1), BASELINE.github.slice(1)) >= 0
      ? cached.github : BASELINE.github),
    gitlab: gitlab ?? (stable(cached?.gitlab) && compare(cached.gitlab, BASELINE.gitlab) >= 0
      ? cached.gitlab : BASELINE.gitlab),
  };
}

let pending: Promise<CiVersions> | undefined;
export function buildCiVersions(): Promise<CiVersions> {
  pending ??= resolveCiVersions();
  return pending;
}
