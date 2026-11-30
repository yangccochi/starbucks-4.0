
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.DIFY_API_KEY;
    const apiUrl =
      process.env.DIFY_API_URL || "https://api.dify.ai/v1";

    if (!apiKey) {
      return NextResponse.json(
        { error: "Dify API key is missing" },
        { status: 500 }
      );
    }

    const body = await req.json();

    if (
      body.preferences !== undefined &&
      typeof body.preferences !== "string"
    ) {
      return NextResponse.json(
        { error: "Invalid preferences" },
        { status: 400 }
      );
    }

    const preferences =
      body.preferences?.trim().slice(0, 1000) ||
      "Recommend three beverages based on recent order history, customer preferences, and current environmental conditions.";

    const now = new Date();
    const timezone = "Asia/Seoul";

    const month = Number(
      new Intl.DateTimeFormat("en-US", {
        month: "numeric",
        timeZone: timezone
      }).format(now)
    );

    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        hour: "numeric",
        hourCycle: "h23",
        timeZone: timezone
      }).format(now)
    );

    const season =
      month >= 3 && month <= 5
        ? "Spring"
        : month >= 6 && month <= 8
        ? "Summer"
        : month >= 9 && month <= 11
        ? "Autumn"
        : "Winter";

    const timeOfDay =
      hour < 6
        ? "Night"
        : hour < 12
        ? "Morning"
        : hour < 18
        ? "Afternoon"
        : "Evening";

    const sessionContext = {
      local_time: now.toLocaleString("en-US", {
        timeZone: timezone
      }),
      season,
      time_of_day: timeOfDay,
      weather: null,
      temperature: null,
      recommendation_type:
        body.preferences?.trim() ? "voice" : "automatic"
    };

    const response = await fetch(
      `${apiUrl.replace(/\/+$/, "")}/workflows/run`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          inputs: {
            customer_id: "customer_001",
            session_context: JSON.stringify(sessionContext),
            current_preferences: preferences
          },
          response_mode: "blocking",
          user: "customer_001"
        }),
        cache: "no-store",
        signal: AbortSignal.timeout(50000)
      }
    );

    if (!response.ok) {
      console.error("Dify HTTP error:", response.status);

      return NextResponse.json(
        { error: "Dify API request failed" },
        { status: 502 }
      );
    }

    const result = await response.json();

    if (result.data?.status !== "succeeded") {
      return NextResponse.json(
        { error: "Recommendation workflow failed" },
        { status: 502 }
      );
    }

    const outputs = result.data?.outputs || {};

    let recommendation =
      outputs.final_response ??
      outputs.result ??
      null;

    if (typeof recommendation === "string") {
      try {
        recommendation = JSON.parse(recommendation);
      } catch {
        // Support the current text-only Dify output.
      }
    }

    if (!recommendation) {
      return NextResponse.json(
        { error: "Empty recommendation result" },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        recommendation,
        context: sessionContext
      },
      {
        headers: {
          "Cache-Control": "no-store"
        }
      }
    );

  } catch (error) {
    console.error("Recommendation request failed", error);

    return NextResponse.json(
      { error: "Recommendation service unavailable" },
      { status: 500 }
    );
  }
}
