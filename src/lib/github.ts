import { kv } from '@vercel/kv';

const GITHUB_GRAPHQL = 'https://api.github.com/graphql';

export type PinnedRepo = {
  name: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  readmeText: string;
};

export async function fetchPinnedReposWithReadme(username: string): Promise<PinnedRepo[]> {
  // Include a version suffix so you can invalidate cache when the response shape changes.
  const cacheKey = `github:pinned:${username}:v1`;

  // Best-effort cache: if KV isn't configured locally or errors, we still fetch from GitHub.
  try {
    const cached = await kv.get<PinnedRepo[]>(cacheKey);
    if (cached && Array.isArray(cached)) return cached;
  } catch {
    // ignore cache errors
  }

  // Server-only secret; never expose this token to the client.
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error('Missing GITHUB_TOKEN');

  const query = `
    query($login: String!) {
      user(login: $login) {
        pinnedItems(first: 6, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              description
              url
              homepageUrl
              defaultBranchRef {
                name
              }
              object(expression: "HEAD:README.md") {
                ... on Blob {
                  text
                }
              }
            }
          }
        }
      }
    }
  `;

  const res = await fetch(GITHUB_GRAPHQL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify({query, variables: {login: username}})
  });

  if (!res.ok) {
    throw new Error(`GitHub GraphQL failed: ${res.status}`);
  }

  const json = await res.json();
  const nodes = json?.data?.user?.pinnedItems?.nodes ?? [];

  const repos: PinnedRepo[] = nodes
    .filter(Boolean)
    .map((r: any) => ({
      name: r.name,
      description: r.description ?? null,
      url: r.url,
      homepageUrl: r.homepageUrl ?? null,
      // Avoid storing extremely large values in KV.
      readmeText: (r.object?.text ?? '').slice(0, 20_000)
    }));

  try {
    // Cache for 12 hours
    await kv.set(cacheKey, repos, { ex: 60 * 60 * 12 });
  } catch {
    // ignore cache errors
  }

  return repos;
}