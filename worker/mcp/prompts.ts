import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

/** A prompt is one user message that tells Claude which tools to use. */
const ask = (text: string) => ({ messages: [{ role: "user" as const, content: { type: "text" as const, text } }] });

/** Ready-made requests, shown by Claude as slash commands / in the "+" menu. */
export function registerPrompts(server: McpServer) {
  server.registerPrompt(
    "weekly_house_review",
    {
      title: "Weekly house review",
      description: "What's overdue or due soon, what to tackle this weekend, and what to buy",
    },
    () =>
      ask(`Give me a weekly review of our house jobs in Home App.

1. Call homeapp_overview, then homeapp_list_jobs with due="on_todo_list".
2. Summarise what's overdue and what's due in the next 7 days, most urgent first.
3. Suggest 2-3 jobs to tackle this weekend (favour DIY jobs, quick wins and anything overdue), and any that need a tradesperson booking.
4. Call homeapp_shopping_list and list what to buy for the jobs you suggested.
Keep it short. Don't change anything unless I ask.`),
  );

  server.registerPrompt(
    "plan_meals",
    {
      title: "Plan meals",
      description: "Suggest meals for a week's empty slots from the recipe library",
      argsSchema: z.object({
        week: z.string().optional().describe("Which week, e.g. 'next week' or a date; defaults to this week"),
      }),
    },
    ({ week }) =>
      ask(`Help me plan meals for ${week?.trim() || "this week"} in Home App.

1. Call homeapp_get_week for that week to see what's already planned and which slots are empty.
2. Call homeapp_list_recipes to see the library. It's sorted by when we last had each recipe, most recent first; "next on" shows ones already planned.
3. Suggest a recipe for each empty dinner (and lunch, if I usually plan lunches), favouring recipes we haven't had recently and avoiding repeats within the week. Consider leftovers for the next day's lunch.
4. Show the suggestions as a table and ask me to confirm or swap any.
5. Only after I confirm, fill them in with homeapp_set_meal (using recipe_id) and homeapp_add_leftovers where I agreed.`),
  );

  server.registerPrompt(
    "shopping_trip",
    {
      title: "Shopping trip",
      description: "The house-jobs shopping list, ticked off as you buy things",
    },
    () =>
      ask(`I'm going shopping for house-job parts.

1. Call homeapp_shopping_list and show what to buy, grouped by job, with links.
2. As I tell you what I've bought, mark each part bought with homeapp_update_part (bought=true). If it's unclear which part I mean, ask.
3. When I'm done, tell me what's still left to buy.`),
  );

  server.registerPrompt(
    "log_job",
    {
      title: "Log a house job",
      description: "Turn a description into a house job with room, priority and parts",
      argsSchema: z.object({
        description: z.string().describe("What needs doing, in your own words"),
      }),
    },
    ({ description }) =>
      ask(`Add this to our house jobs in Home App: "${description}"

1. Call homeapp_overview to see the rooms already in use and check for a similar open job (homeapp_list_jobs with a query) so we don't add a duplicate.
2. Work out a short title, the room (reuse an existing room name), severity (high = safety, damage or getting worse; med = normal; low = nice to have), DIY or trade if it's obvious, any due date, and parts to buy.
3. Show me what you'll add and ask me to confirm.
4. Then create it with homeapp_create_job.`),
  );
}
