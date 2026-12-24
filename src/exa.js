/**
 * Minimal Exa Search client.
 * Docs: POST https://api.exa.ai/search with an `x-api-key` header.
 */
export async function searchExa(claim, { apiKey = process.env.EXA_API_KEY, numResults = 5 } = {}) {
  if (!apiKey) {
    throw new Error(
      "EXA_API_KEY is not set. Get a key at https://dashboard.exa.ai/api-keys " +
        "or run the CLI with --mock to try the flow offline."
    );
  }
  const response = await fetch("https://api.exa.ai/search", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
    },
    body: JSON.stringify({
      query: claim,
      type: "auto",
      numResults,
      contents: { highlights: true },
    }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Exa search failed (${response.status}): ${body.slice(0, 300)}`);
  }
  const data = await response.json();
  return (data.results ?? []).map((result) => ({
    title: result.title ?? "",
    url: result.url,
    publishedDate: result.publishedDate ?? null,
    highlights: result.highlights ?? [],
  }));
}

/** Offline stand-in so the full flow can be demoed without a key. */
export function mockSources(claim) {
  return [
    {
      title: `Mock source for: ${claim}`,
      url: "https://exa.ai/oss",
      publishedDate: null,
      highlights: ["Mock highlight — set EXA_API_KEY for real Exa results."],
    },
  ];
}
