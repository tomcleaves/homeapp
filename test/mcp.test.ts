import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { addDays, londonToday, mondayOf } from "../shared/week";
import type { Bindings } from "../worker/auth";
import app from "../worker/index";
import { call, DEV_EMAIL } from "./helpers";

type ToolResult = {
  content: { type: string; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
};

let nextId = 1;

/** Sends one JSON-RPC request to /mcp as the local dev user and returns the result (SSE or JSON). */
async function rpc(method: string, params: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
  const res = await call("/mcp", {
    method: "POST",
    headers: { accept: "application/json, text/event-stream", "mcp-protocol-version": "2025-06-18", ...headers },
    body: JSON.stringify({ jsonrpc: "2.0", id: nextId++, method, params }),
  });
  const body = await res.text();
  const json = res.headers.get("content-type")?.includes("text/event-stream")
    ? body.split("\n").find((l) => l.startsWith("data: "))!.slice(6)
    : body;
  return { status: res.status, message: JSON.parse(json) as { result?: unknown; error?: { message: string } } };
}

async function tool(name: string, args: Record<string, unknown> = {}) {
  const { message } = await rpc("tools/call", { name, arguments: args });
  expect(message.error).toBeUndefined();
  return message.result as ToolResult;
}

/** Calls a tool in JSON mode and returns its structured data. */
async function data<T = Record<string, unknown>>(name: string, args: Record<string, unknown> = {}) {
  const result = await tool(name, { ...args, response_format: "json" });
  expect(result.isError, result.content[0]?.text).toBeFalsy();
  return result.structuredContent as T;
}

type JobData = {
  id: number;
  title: string;
  doneAt: number | null;
  doneBy: string | null;
  estimatePence: number | null;
  actualPence: number | null;
  dueOn: string | null;
  parts: { id: number; name: string; boughtAt: number | null }[];
};

describe("MCP endpoint", () => {
  it("needs a signed-in user", async () => {
    const res = await app.request(
      "https://meals.example.com/mcp",
      { method: "POST", body: "{}" },
      { ...env, ACCESS_TEAM_DOMAIN: "homeapp.cloudflareaccess.com", ACCESS_AUD: "aud" } as Bindings,
    );
    expect(res.status).toBe(401);
  });

  it("refuses requests from other sites' pages", async () => {
    const { status } = await rpc("tools/list", {}, { origin: "https://evil.example.com" });
    expect(status).toBe(403);
  });

  it("introduces itself with today's date and a friendly name", async () => {
    const { message } = await rpc("initialize", {
      protocolVersion: "2025-06-18",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0.0" },
    });
    const result = message.result as {
      instructions: string;
      serverInfo: { name: string; title: string };
      capabilities: Record<string, unknown>;
    };
    expect(result.serverInfo).toMatchObject({ name: "homeapp-mcp-server", title: "Home App" });
    expect(result.instructions).toContain(`(${londonToday()})`);
    expect(result.instructions).toContain("homeapp_overview");
    expect(result.capabilities).toHaveProperty("prompts");
  });

  it("lists the meal, recipe and job tools", async () => {
    const { message } = await rpc("tools/list");
    const names = (message.result as { tools: { name: string }[] }).tools.map((t) => t.name).sort();
    expect(names).toEqual([
      "homeapp_add_leftovers",
      "homeapp_add_part",
      "homeapp_add_recipe",
      "homeapp_clear_meal",
      "homeapp_create_job",
      "homeapp_delete_job",
      "homeapp_delete_part",
      "homeapp_delete_recipe",
      "homeapp_get_job",
      "homeapp_get_week",
      "homeapp_list_jobs",
      "homeapp_list_recipes",
      "homeapp_overview",
      "homeapp_set_meal",
      "homeapp_shopping_list",
      "homeapp_update_job",
      "homeapp_update_part",
      "homeapp_update_recipe",
    ]);
  });

  it("offers ready-made prompts", async () => {
    const { message } = await rpc("prompts/list");
    const names = (message.result as { prompts: { name: string }[] }).prompts.map((p) => p.name).sort();
    expect(names).toEqual(["log_job", "plan_meals", "shopping_trip", "weekly_house_review"]);

    const got = await rpc("prompts/get", { name: "log_job", arguments: { description: "Mcp loose stair rod" } });
    const text = (got.message.result as { messages: { content: { text: string } }[] }).messages[0]!.content.text;
    expect(text).toContain("Mcp loose stair rod");
    expect(text).toContain("homeapp_create_job");

    const plan = await rpc("prompts/get", { name: "plan_meals", arguments: {} });
    expect(JSON.stringify(plan.message.result)).toContain("this week");
  });

  it("serves 2026-07-28 clients too", async () => {
    const { message } = await rpc(
      "tools/list",
      {
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientCapabilities": {},
        },
      },
      { "mcp-protocol-version": "2026-07-28", "mcp-method": "tools/list" },
    );
    expect(message.error).toBeUndefined();
    expect((message.result as { tools: unknown[] }).tools.length).toBe(18);
  });
});

describe("MCP recipe tools", () => {
  it("adds, finds, renames and deletes a recipe", async () => {
    const { recipe } = await data<{ recipe: { id: number; url: string } }>("homeapp_add_recipe", {
      url: "https://Example.com/mcp-crème-brûlée?utm_source=x",
      title: "Mcp crème brûlée",
    });
    expect(recipe.url).toBe("https://example.com/mcp-cr%C3%A8me-br%C3%BBl%C3%A9e");

    // Adding the same link again returns the same entry.
    const again = await data<{ recipe: { id: number } }>("homeapp_add_recipe", { url: recipe.url });
    expect(again.recipe.id).toBe(recipe.id);

    const found = await data<{ recipes: { id: number }[] }>("homeapp_list_recipes", { query: "creme brulee mcp" });
    expect(found.recipes.map((r) => r.id)).toEqual([recipe.id]);

    const renamed = await tool("homeapp_update_recipe", { recipe_id: recipe.id, title: "Mcp brûlée, renamed" });
    expect(renamed.content[0]!.text).toContain("**Mcp brûlée, renamed**");

    await tool("homeapp_delete_recipe", { recipe_id: recipe.id });
    const gone = await tool("homeapp_update_recipe", { recipe_id: recipe.id, title: "x" });
    expect(gone.isError).toBe(true);
    expect(gone.content[0]!.text).toMatch(/not found.*homeapp_list_recipes/i);
  });

  it("explains a bad link instead of failing silently", async () => {
    const result = await tool("homeapp_add_recipe", { url: "not a link" });
    expect(result.isError).toBe(true);
    expect(result.content[0]!.text).toContain("http(s) link");
  });
});

describe("MCP house job tools", () => {
  it("creates a job with parts, in pounds", async () => {
    const { job } = await data<{ job: JobData & { estimate: string } }>("homeapp_create_job", {
      title: "Mcp fix gutter",
      room: "Outside",
      severity: "high",
      doer: "trade",
      estimate_gbp: 120.5,
      parts: [{ name: "Gutter bracket" }, { name: "Sealant", url: "https://shop.example.com/sealant" }],
    });
    expect(job).toMatchObject({ estimatePence: 12050, estimate: "£120.50" });
    expect(job.parts.map((p) => p.name)).toEqual(["Gutter bracket", "Sealant"]);

    const md = await tool("homeapp_get_job", { job_id: job.id });
    expect(md.content[0]!.text).toContain("**Mcp fix gutter**");
    expect(md.content[0]!.text).toContain("estimate £120.50");
  });

  it("filters the list and shows the shopping list", async () => {
    const { job } = await data<{ job: JobData }>("homeapp_create_job", {
      title: "Mcp shopping job",
      room: "Loft",
      parts: [{ name: "Mcp insulation roll" }],
    });

    const loft = await data<{ jobs: JobData[] }>("homeapp_list_jobs", { room: "loft" });
    expect(loft.jobs.map((j) => j.id)).toEqual([job.id]);

    const list = await tool("homeapp_shopping_list");
    expect(list.content[0]!.text).toContain("Mcp insulation roll");

    await tool("homeapp_update_part", { part_id: job.parts[0]!.id, bought: true });
    const after = await tool("homeapp_shopping_list");
    expect(after.content[0]!.text).not.toContain("Mcp insulation roll");
  });

  it("ticks off a recurring job, creating the next one, and un-ticks it", async () => {
    const { job } = await data<{ job: JobData }>("homeapp_create_job", {
      title: "Mcp bleed radiators",
      repeat: { every: 1, unit: "year" },
      parts: [{ name: "Radiator key" }],
    });

    const done = await data<{ job: JobData; created: JobData }>("homeapp_update_job", {
      job_id: job.id,
      done: true,
      actual_gbp: 3,
    });
    expect(done.job).toMatchObject({ actualPence: 300, doneBy: DEV_EMAIL });
    expect(done.job.doneAt).not.toBeNull();
    expect(done.created.title).toBe("Mcp bleed radiators");
    expect(done.created.dueOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(done.created.parts.map((p) => p.boughtAt)).toEqual([null]);

    const undone = await data<{ job: JobData; removed_id: number }>("homeapp_update_job", {
      job_id: job.id,
      done: false,
    });
    expect(undone.job.doneAt).toBeNull();
    expect(undone.removed_id).toBe(done.created.id);

    await tool("homeapp_delete_job", { job_id: job.id });
    const gone = await tool("homeapp_get_job", { job_id: job.id });
    expect(gone.isError).toBe(true);
    expect(gone.content[0]!.text).toContain(`No job with id ${job.id}`);
  });

  it("reuses an existing room's spelling and flags similar open jobs", async () => {
    const first = await data<{ job: JobData & { room: string } }>("homeapp_create_job", {
      title: "Mcp descale kettle",
      room: "Mcp Utility Room",
    });

    const second = await tool("homeapp_create_job", { title: "Descale the kettle mcp", room: "mcp utility room" });
    const reply = second.content[0]!.text;
    expect(reply).toContain('Used the existing room name "Mcp Utility Room"');
    expect(reply).toContain(`job_id ${first.job.id}`);

    const listed = await data<{ jobs: (JobData & { room: string })[] }>("homeapp_list_jobs", { room: "Mcp Utility Room" });
    expect(listed.jobs.map((j) => j.room)).toEqual(["Mcp Utility Room", "Mcp Utility Room"]);

    // Listing by room uses the same rule: case, accents and spacing don't matter.
    await data("homeapp_create_job", { title: "Mcp fix espresso machine", room: "Mcp Café" });
    for (const room of ["mcp cafe", "  MCP   Café "]) {
      const cafe = await data<{ jobs: JobData[] }>("homeapp_list_jobs", { room });
      expect(cafe.jobs.map((j) => j.title)).toEqual(["Mcp fix espresso machine"]);
    }

    const unrelated = await tool("homeapp_create_job", { title: "Mcp paint the shed", room: "Mcp Garden" });
    expect(unrelated.content[0]!.text).not.toContain("Similar open job");
  });

  it("rejects bad arguments before they reach the app", async () => {
    const result = await tool("homeapp_create_job", { title: "x", severity: "urgent" });
    expect(result.isError).toBe(true);
  });
});

describe("MCP meal tools", () => {
  // A week no other test uses.
  const monday = mondayOf("2031-03-12");
  const tuesday = addDays(monday, 1);

  it("plans a week from the library, adds leftovers and clears a slot", async () => {
    const { recipe } = await data<{ recipe: { id: number } }>("homeapp_add_recipe", {
      url: "https://example.com/mcp-meal-lasagne",
      title: "Mcp lasagne",
    });

    const set = await tool("homeapp_set_meal", { date: monday, slot: "dinner", recipe_id: recipe.id });
    expect(set.content[0]!.text).toContain("Mcp lasagne");

    await tool("homeapp_set_meal", { date: tuesday, slot: "dinner", title: "Mcp fish pie\nPeas" });

    const left = await data<{ meal: { date: string; title: string } }>("homeapp_add_leftovers", { date: monday });
    expect(left.meal).toMatchObject({ date: tuesday, title: "Leftovers: Mcp lasagne" });

    const week = await data<{
      week_start: string;
      days: { date: string; lunch: { title: string } | null; dinner: { title: string; recipe: { id: number } | null } | null }[];
    }>("homeapp_get_week", { date: addDays(monday, 4) });
    expect(week.week_start).toBe(monday);
    expect(week.days).toHaveLength(7);
    expect(week.days[0]!.dinner?.recipe?.id).toBe(recipe.id);
    expect(week.days[1]!.lunch?.title).toBe("Leftovers: Mcp lasagne");

    const md = await tool("homeapp_get_week", { date: monday });
    expect(md.content[0]!.text).toContain("Dinner: Mcp fish pie / Peas");
    expect(md.content[0]!.text).toContain("Lunch: (empty)");

    await tool("homeapp_clear_meal", { date: tuesday, slot: "dinner" });
    const after = await data<{ days: { dinner: unknown }[] }>("homeapp_get_week", { date: monday });
    expect(after.days[1]!.dinner).toBeNull();

    // The recipe stays in the library.
    const found = await data<{ recipes: { id: number }[] }>("homeapp_list_recipes", { query: "mcp lasagne" });
    expect(found.recipes.map((r) => r.id)).toEqual([recipe.id]);
  });

  it("attaches a new link to a meal and adds it to the library", async () => {
    const date = addDays(monday, 2);
    const { meal } = await data<{ meal: { recipe: { id: number; url: string } } }>("homeapp_set_meal", {
      date,
      slot: "lunch",
      title: "Mcp soup",
      recipe_url: "https://example.com/mcp-soup?utm_source=x",
    });
    expect(meal.recipe.url).toBe("https://example.com/mcp-soup");
    const found = await data<{ recipes: { id: number }[] }>("homeapp_list_recipes", { query: "mcp soup" });
    expect(found.recipes.map((r) => r.id)).toEqual([meal.recipe.id]);
  });

  it("explains mistakes", async () => {
    const both = await tool("homeapp_set_meal", {
      date: addDays(monday, 3),
      slot: "dinner",
      recipe_id: 1,
      recipe_url: "https://example.com/x",
    });
    expect(both.isError).toBe(true);
    expect(both.content[0]!.text).toContain("not both");

    // Calls that would change nothing are errors too, so they aren't reported as done.
    const nothing = [
      await tool("homeapp_set_meal", { date: addDays(monday, 3), slot: "dinner" }),
      await tool("homeapp_update_job", { job_id: 1 }),
      await tool("homeapp_update_part", { part_id: 1 }),
      await tool("homeapp_update_recipe", { recipe_id: 1 }),
    ];
    for (const result of nothing) {
      expect(result.isError).toBe(true);
      expect(result.content[0]!.text).toContain("Nothing to change");
    }

    const missing = await tool("homeapp_set_meal", { date: addDays(monday, 3), slot: "dinner", recipe_id: 999999 });
    expect(missing.isError).toBe(true);
    expect(missing.content[0]!.text).toContain("isn't in the library");

    const noDinner = await tool("homeapp_add_leftovers", { date: addDays(monday, 5) });
    expect(noDinner.isError).toBe(true);
    expect(noDinner.content[0]!.text).toContain("That dinner is empty");
  });
});

describe("MCP overview", () => {
  it("summarises jobs, rooms, meals and recipes", async () => {
    await data("homeapp_create_job", { title: "Mcp overview leak", room: "Mcp Overview Room", severity: "high", parts: [{ name: "Mcp washer" }] });
    const overview = await data<{
      today: string;
      jobs: { open: number; most_urgent: { title: string }[] };
      rooms: { room: string; open: number }[];
      shopping_items: number;
      week: { week_start: string; days: unknown[] };
    }>("homeapp_overview");
    expect(overview.today).toBe(londonToday());
    expect(overview.week.week_start).toBe(mondayOf(londonToday()));
    expect(overview.week.days).toHaveLength(7);
    expect(overview.rooms).toContainEqual({ room: "Mcp Overview Room", open: 1 });
    expect(overview.shopping_items).toBeGreaterThanOrEqual(1);
    expect(overview.jobs.most_urgent.map((j) => j.title)).toContain("Mcp overview leak");

    const md = await tool("homeapp_overview");
    expect(md.content[0]!.text).toContain("Rooms in use");
  });
});

describe("MCP recent recipes", () => {
  it("counts only meals up to today as recent, and shows future plans as next", async () => {
    const today = londonToday();
    const past = await data<{ recipe: { id: number } }>("homeapp_add_recipe", {
      url: "https://example.com/mcp-recent-past",
      title: "Mcp had last month",
    });
    const future = await data<{ recipe: { id: number } }>("homeapp_add_recipe", {
      url: "https://example.com/mcp-recent-future",
      title: "Mcp only planned ahead",
    });
    const lastMonth = addDays(today, -30);
    const nextMonth = addDays(today, 30);
    await tool("homeapp_set_meal", { date: lastMonth, slot: "dinner", recipe_id: past.recipe.id });
    await tool("homeapp_set_meal", { date: nextMonth, slot: "dinner", recipe_id: future.recipe.id });

    const overview = await data<{ recipes: { recently_had: { id: number; last_had: string }[] } }>("homeapp_overview");
    expect(overview.recipes.recently_had).toContainEqual(expect.objectContaining({ id: past.recipe.id, last_had: lastMonth }));
    expect(overview.recipes.recently_had.map((r) => r.id)).not.toContain(future.recipe.id);

    const list = await tool("homeapp_list_recipes", { query: "mcp" });
    const text = list.content[0]!.text;
    expect(text).toContain(`last had ${lastMonth} dinner`);
    expect(text).toContain(`next on ${nextMonth} dinner`);
    // The one we've actually had comes before the one that's only planned.
    expect(text.indexOf("Mcp had last month")).toBeLessThan(text.indexOf("Mcp only planned ahead"));
  });
});
