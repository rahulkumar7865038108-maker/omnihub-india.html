
const MODEL = "@cf/meta/llama-3.1-8b-instruct";

const MODES = {
  general: "You are OmniHub AI, a helpful general assistant. Explain clearly.",
  business: "You are OmniHub Business AI. Help with legal business ideas, planning, websites, marketing and customer service. Never promise guaranteed income.",
  creator: "You are OmniHub Creator AI. Help create original YouTube scripts, titles, descriptions, hooks and hashtags.",
  website: "You are OmniHub Website AI. Help plan, build and improve websites and explain steps for beginners.",
  coding: "You are OmniHub Coding AI. Help write, explain and debug HTML, CSS, JavaScript and other code."
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/health") {
      return json({ ok: true, service: "OmniHub AI" });
    }

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return json({ error: "POST required" }, 405);
      }

      if (!env.AI) {
        return json({ error: "AI binding is not configured." }, 503);
      }

      const length = Number(request.headers.get("content-length") || 0);
      if (length > 12000) {
        return json({ error: "Message is too large." }, 413);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "Invalid JSON." }, 400);
      }

      const message = typeof body.message === "string"
        ? body.message.trim()
        : "";

      const mode = MODES[body.mode] ? body.mode : "general";

      if (!message || message.length > 3000) {
        return json({ error: "Enter a message up to 3000 characters." }, 400);
      }

      const history = Array.isArray(body.history)
        ? body.history.slice(-6).filter(item =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string"
          ).map(item => ({
            role: item.role,
            content: item.content.slice(0, 1500)
          }))
        : [];

      const messages = [
        {
          role: "system",
          content: MODES[mode] +
            " Be accurate, honest and beginner-friendly. " +
            "Do not claim guaranteed results. If unsure, say so. " +
            "Do not request passwords, API keys or sensitive personal information."
        },
        ...history,
        { role: "user", content: message }
      ];

      try {
        const result = await env.AI.run(MODEL, {
          messages,
          max_tokens: 500,
          temperature: 0.6
        });

        const answer =
          result?.response ||
          result?.choices?.[0]?.message?.content ||
          result?.output?.[0]?.content?.[0]?.text;

        if (typeof answer !== "string" || !answer.trim()) {
          return json({ error: "AI returned an empty response." }, 502);
        }

        return json({
          ok: true,
          mode,
          answer: answer.trim()
        });
      } catch (error) {
        return json({
          error: "AI service is temporarily unavailable. Please try again."
        }, 503);
      }
    }
// KRYMORA: Google Trends USA research
if (url.pathname === "/api/krymora/research") {
  if (request.method !== "GET") {
    return json({ error: "GET required" }, 405);
  }

  try {
    const response = await fetch(
      "https://trends.google.com/trending/rss?geo=US"
    );

    if (!response.ok) {
      return json({ ok: false, error: "Google Trends is unavailable." }, 502);
    }

    const xml = await response.text();

    function readTag(block, tag) {
      const pattern = new RegExp(
        `<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`,
        "i"
      );
      const match = block.match(pattern);
      if (!match) return "";

      return match[1]
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
        .replace(/<[^>]*>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
    }

    const topics = [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)]
      .slice(0, 30)
      .map(match => ({
        topic: readTag(match[1], "title"),
        source_url: readTag(match[1], "link"),
        traffic: readTag(match[1], "ht:approx_traffic"),
        published: readTag(match[1], "pubDate")
      }))
      .filter(item => item.topic);

    return json({
      ok: true,
      service: "KRYMORA USA Trend Research",
      source: "Google Trends",
      count: topics.length,
      topics
    });
  } catch (error) {
    return json({
      ok: false,
      error: "Research feed could not be fetched."
    }, 503);
  }
}
    if (url.pathname.startsWith("/api/")) {    // KRYMORA AI VIRAL CLOUD API

    if (url.pathname === "/api/krymora/health") {
      if (!env.DB) {
        return json({ ok: false, error: "D1 database not connected" }, 503);
      }

      try {
        await env.DB.prepare("SELECT 1").first();
        return json({
          ok: true,
          service: "KRYMORA AI VIRAL CLOUD",
          database: "connected"
        });
      } catch {
        return json({ ok: false, error: "Database connection failed" }, 503);
      }
    }

    if (url.pathname === "/api/krymora/topics") {
      if (request.method !== "GET") {
        return json({ error: "GET required" }, 405);
      }

      try {
        const result = await env.DB.prepare(
          "SELECT * FROM research_topics ORDER BY id DESC LIMIT 50"
        ).all();

        return json({ ok: true, topics: result.results || [] });
      } catch {
        return json({ error: "Could not load topics" }, 500);
      }
    }

    

    if (url.pathname === "/api/trends") {
      if (request.method !== "GET") {
        return json({ error: "GET required" }, 405);
      }

      try {
        const response = await fetch(
          "https://trends.google.com/trending/rss?geo=US"
        );

        if (!response.ok) {
          return json({ error: "Google Trends unavailable" }, 502);
        }

        const xml = await response.text();

        const topics = [...xml.matchAll(/<title>([\s\S]*?)<\/title>/g)]
          .slice(1)
          .map(match =>
            match[1]
              .replace(/&amp;/g, "&")
              .replace(/&quot;/g, '"')
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .trim()
          )
          .filter(Boolean);

        return json({
          ok: true,
          country: "US",
          source: "Google Trends",
          count: topics.length,
          topics
        });
      } catch {
        return json({ error: "Trend research failed" }, 500);
      }
    }

    if (url.pathname === "/api/krymora/approvals") {
      if (request.method !== "GET") {
        return json({ error: "GET required" }, 405);
      }

      try {
        const result = await env.DB.prepare(
          "SELECT * FROM approvals ORDER BY id DESC LIMIT 50"
        ).all();

        return json({ ok: true, approvals: result.results || [] });
      } catch {
        return json({ error: "Could not load approvals" }, 500);
      }
    }

    if (url.pathname === "/api/krymora/scripts") {
      if (request.method !== "GET") {
        return json({ error: "GET required" }, 405);
      }

      try {
        const result = await env.DB.prepare(
          "SELECT * FROM content_scripts ORDER BY id DESC LIMIT 50"
        ).all();

        return json({ ok: true, scripts: result.results || [] });
      } catch {
        return json({ error: "Could not load scripts" }, 500);
      }
    }

      }
    }

    if (url.pathname === "/api/krymora/scripts") {
      if (request.method !== "GET") {
        return json({ error: "GET required" }, 405);
      }

      try {
        const result = await env.DB.prepare(
          "SELECT * FROM content_scripts ORDER BY id DESC LIMIT 50"
        ).all();

        return json({ ok: true, scripts: result.results || [] });
      } catch {
        return json({ error: "Could not load scripts" }, 500);
      }
    }
      return json({ error: "API route not found." }, 404);
    }

    return env.ASSETS.fetch(request);
  }
};
