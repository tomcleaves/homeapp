import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { addDays, londonToday, mondayOf } from "@shared/week";
import { inProcessApi } from "./api";
import { longDate } from "./format";
import { registerPrompts } from "./prompts";
import { registerJobTools } from "./tools/jobs";
import { registerMealTools } from "./tools/meals";
import { registerOverviewTool } from "./tools/overview";
import { registerRecipeTools } from "./tools/recipes";

/**
 * Sent to Claude when it connects. Built per request so it carries today's
 * date: Claude has no reliable clock, and "due Friday" or "next week" must
 * become real dates.
 */
export function instructions(today: string): string {
  const monday = mondayOf(today);
  return `Home App is Tom and Sophia's app for running their home: a lunch & dinner plan, a recipe library, and a house-jobs to-do list with parts to buy.

Today is ${longDate(today)} (${today}), UK time. This week runs Monday ${monday} to Sunday ${addDays(monday, 6)}; next week starts ${addDays(monday, 7)}. Turn relative dates ("Friday", "next week") into YYYY-MM-DD yourself.

Getting started: homeapp_overview gives today's summary (urgent jobs, rooms in use, this week's meals, recent recipes) in one call. Ids (job_id, part_id, recipe_id) come from the list tools; never guess one, and if a tool says "not found", list again.

Meals:
- Each day has a lunch and a dinner slot. A slot holds free text (one or more lines) and at most one recipe from the library.
- To plan with a recipe, find it with homeapp_list_recipes and pass its recipe_id to homeapp_set_meal; a new link (recipe_url) is added to the library automatically.
- homeapp_set_meal's title replaces the slot's text, so read the week first if you're adding to a slot.

House jobs:
- Severity: high = safety, damage or getting worse; med = normal (the default); low = nice to have.
- doer: "diy" (we do it), "trade" (a tradesperson), or null if not decided.
- Reuse the room names already in use (see homeapp_overview) rather than inventing variants.
- Before adding a job, check it isn't already on the list. homeapp_create_job also flags similar open jobs; mention them to the user.
- When ticking a job off (done=true), ask what it cost if the user hasn't said, and pass actual_gbp. Ticking off a recurring job creates the next one automatically.
- Parts to buy appear on homeapp_shopping_list until marked bought.

General:
- Money is in pounds (e.g. 12.5 = £12.50).
- Confirm with the user before deleting anything or clearing a planned meal.
- Edits are recorded as the signed-in person and appear in the app straight away.`;
}

/**
 * Serves one MCP request (stateless Streamable HTTP). The caller has already
 * checked sign-in; `fetchApi` runs the app's /api routes in-process.
 */
export function handleMcp(request: Request, fetchApi: (request: Request) => Response | Promise<Response>) {
  const api = inProcessApi(request, fetchApi);
  const handler = createMcpHandler(
    () => {
      const server = new McpServer(
        {
          name: "homeapp-mcp-server",
          title: "Home App",
          version: "1.1.0",
          websiteUrl: new URL(request.url).origin,
        },
        { instructions: instructions(londonToday()) },
      );
      registerOverviewTool(server, api);
      registerMealTools(server, api);
      registerRecipeTools(server, api);
      registerJobTools(server, api);
      registerPrompts(server);
      return server;
    },
    { onerror: (e) => console.error("MCP error", e) },
  );
  return handler.fetch(request);
}
