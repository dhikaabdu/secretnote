import { NextResponse } from "next/server";
import { authenticateApiRequest } from "@/lib/api/auth";
import { problemResponse } from "@/lib/api/problem";

type WikipediaSearchResult = {
  title: string;
  description?: string;
  excerpt?: string;
};

type WikipediaResponse = {
  pages?: WikipediaSearchResult[];
};

export async function GET(request: Request) {
  const instance = "/api/v1/references";
  const auth = await authenticateApiRequest(instance);

  if (!auth.session) return auth.response;

  const query = new URL(request.url).searchParams.get("query")?.trim();

  if (!query || query.length < 2 || query.length > 100) {
    return problemResponse({
      title: "Validation Error",
      status: 422,
      detail: "Kata kunci pencarian harus terdiri dari 2 sampai 100 karakter.",
      instance,
    });
  }

  try {
    const wikipediaUrl = new URL(
      "https://id.wikipedia.org/w/rest.php/v1/search/page",
    );

    wikipediaUrl.searchParams.set("q", query);
    wikipediaUrl.searchParams.set("limit", "5");

    const response = await fetch(wikipediaUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": "SecretNote/0.3 (knowledge reference integration)",
      },
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Wikipedia service unavailable");
    }

    const result = (await response.json()) as WikipediaResponse;

    const references = (result.pages ?? []).map((page) => ({
      title: page.title,
      description: page.description ?? "",
      excerpt: page.excerpt ?? "",
      url: `https://id.wikipedia.org/wiki/${encodeURIComponent(
        page.title.replace(/ /g, "_"),
      )}`,
      source: "Wikipedia",
    }));

    return NextResponse.json(
      {
        data: references,
        meta: {
          query,
          total: references.length,
        },
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );
  } catch {
    return problemResponse({
      title: "Service Unavailable",
      status: 503,
      detail: "Layanan referensi sedang tidak dapat dihubungi. Silakan coba kembali.",
      instance,
    });
  }
}