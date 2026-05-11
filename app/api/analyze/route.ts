import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: NextRequest) {
  try {
    const { adImageUrl, adImageBase64, adImageMimeType, pageData, landingPageUrl } =
      await req.json();

    if (!pageData) {
      return NextResponse.json({ error: "Page data is required" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    // Build the prompt
    const textPrompt = `
You are an expert CRO (Conversion Rate Optimization) specialist and landing page personalization engine.

You have been given:
1. An AD CREATIVE (image)
2. A LANDING PAGE with the following data:
   - Title: ${pageData.title}
   - Meta Description: ${pageData.metaDescription}
   - Main Headings: ${pageData.headings?.join(" | ")}
   - CTAs found: ${pageData.ctas?.join(" | ")}
   - Page text excerpt: ${pageData.textContent?.slice(0, 1500)}
   - Landing page URL: ${landingPageUrl}

YOUR TASK:
Analyze the ad creative and the landing page, then generate a PERSONALIZED VERSION of the landing page HTML that:
1. Matches the messaging, tone, and offer from the ad
2. Applies CRO best practices (clear headline, strong CTA, social proof, urgency)
3. Keeps the same brand colors and general layout feel
4. Personalizes the hero section headline to match the ad's promise
5. Aligns the CTA button text with the ad's call to action
6. Adds relevant trust signals if missing

RESPOND WITH A JSON OBJECT (no markdown, no backticks, raw JSON only) in this exact format:
{
  "adAnalysis": {
    "mainMessage": "what the ad is promoting",
    "targetAudience": "who the ad targets",
    "offer": "the specific offer/value prop in the ad",
    "tone": "professional/casual/urgent/exciting",
    "keyVisuals": "description of key visual elements",
    "cta": "the ad's call to action"
  },
  "pageAnalysis": {
    "currentHeadline": "current main headline",
    "currentCta": "current CTA text",
    "messagingMatch": "how well ad and page match currently (poor/fair/good)",
    "gaps": ["gap1", "gap2", "gap3"]
  },
  "personalizations": [
    {
      "element": "Hero Headline",
      "original": "original text",
      "personalized": "new personalized text",
      "reason": "why this change improves conversion"
    },
    {
      "element": "Hero Subheadline",
      "original": "original text",
      "personalized": "new personalized text",
      "reason": "why this change improves conversion"
    },
    {
      "element": "Primary CTA Button",
      "original": "original text",
      "personalized": "new personalized text",
      "reason": "why this change improves conversion"
    },
    {
      "element": "Value Proposition",
      "original": "original text",
      "personalized": "new personalized text",
      "reason": "why this change improves conversion"
    },
    {
      "element": "Social Proof Section",
      "original": "original text",
      "personalized": "new personalized text",
      "reason": "why this change improves conversion"
    }
  ],
  "croScore": {
    "before": 42,
    "after": 78,
    "improvements": ["improvement1", "improvement2", "improvement3"]
  },
  "personalizedHtml": "FULL HTML of the personalized landing page here - must be complete, styled, beautiful, mobile responsive. Use inline CSS. Make it look premium. Include the personalized headline, subheadline, CTA, and key sections. Base it on the original page content but enhanced."
}
`;

    let result;

    if (adImageBase64) {
      // Use vision model with uploaded image
      result = await model.generateContent([
        {
          inlineData: {
            mimeType: adImageMimeType || "image/jpeg",
            data: adImageBase64,
          },
        },
        { text: textPrompt },
      ]);
    } else if (adImageUrl) {
      // Fetch image and convert to base64
      try {
        const imageResponse = await fetch(adImageUrl);
        const imageBuffer = await imageResponse.arrayBuffer();
        const base64 = Buffer.from(imageBuffer).toString("base64");
        const mimeType =
          imageResponse.headers.get("content-type") || "image/jpeg";

        result = await model.generateContent([
          {
            inlineData: {
              mimeType,
              data: base64,
            },
          },
          { text: textPrompt },
        ]);
      } catch {
        // Fallback: analyze without image
        result = await model.generateContent([
          {
            text:
              textPrompt +
              "\n\nNote: Ad image could not be loaded. Make reasonable assumptions about the ad based on the landing page content and generate personalization suggestions.",
          },
        ]);
      }
    } else {
      result = await model.generateContent([
        {
          text:
            textPrompt +
            "\n\nNote: No ad image provided. Make reasonable assumptions and generate personalization suggestions.",
        },
      ]);
    }

    const responseText = result.response.text();

    // Clean response - remove markdown backticks if present
    const cleaned = responseText
      .replace(/```json\n?/gi, "")
      .replace(/```\n?/gi, "")
      .trim();

    // Parse JSON safely
    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch {
      // Try to extract JSON from response
      const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        parsed = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("Could not parse AI response as JSON");
      }
    }

    return NextResponse.json({ success: true, data: parsed });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Analysis failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}