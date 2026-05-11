import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const { url } = await req.json();

    if (!url) {
      return NextResponse.json({ error: "URL is required" }, { status: 400 });
    }

    // Fetch the landing page HTML
    const response = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.5",
        "Accept-Encoding": "gzip, deflate, br",
        Connection: "keep-alive",
        "Upgrade-Insecure-Requests": "1",
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `Failed to fetch page: ${response.statusText}` },
        { status: 400 }
      );
    }

    const html = await response.text();

    // Extract key text content for AI analysis
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    const title = titleMatch ? titleMatch[1].trim() : "Unknown";

    // Extract meta description
    const metaMatch = html.match(
      /<meta[^>]*name=["']description["'][^>]*content=["']([^"']+)["']/i
    );
    const metaDescription = metaMatch ? metaMatch[1] : "";

    // Extract all text content (strip tags)
    const textContent = html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 3000);

    // Extract headings
    const headings: string[] = [];
    const headingRegex = /<h[1-3][^>]*>([^<]+)<\/h[1-3]>/gi;
    let match;
    while ((match = headingRegex.exec(html)) !== null) {
      headings.push(match[1].trim());
    }

    // Extract CTAs (buttons/links with action text)
    const ctaRegex =
      /<(?:button|a)[^>]*>([^<]{3,50})<\/(?:button|a)>/gi;
    const ctas: string[] = [];
    while ((match = ctaRegex.exec(html)) !== null) {
      const text = match[1].trim();
      if (
        text.length > 2 &&
        /buy|get|start|try|sign|join|free|now|book|demo|learn|download/i.test(
          text
        )
      ) {
        ctas.push(text);
      }
    }

    // Extract colors from inline styles and CSS
    const colorRegex =
      /#([0-9a-fA-F]{3,6})|rgb\(\d+,\s*\d+,\s*\d+\)/g;
    const colors: string[] = [];
    const colorMatches = html.match(colorRegex) || [];
    colorMatches.slice(0, 10).forEach((c) => colors.push(c));

    return NextResponse.json({
      success: true,
      title,
      metaDescription,
      textContent,
      headings: headings.slice(0, 10),
      ctas: [...new Set(ctas)].slice(0, 5),
      colors: [...new Set(colors)].slice(0, 8),
      htmlLength: html.length,
      rawHtml: html.slice(0, 50000),
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to scrape page";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}