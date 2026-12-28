import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { Meal, MealUpdate, RecipesResponse, WeekResponse } from "@shared/types";
import { londonToday, SLOTS } from "@shared/week";
import type { ApiCall } from "../api";
import { fail, mealText, reply, responseFormat, shortDate, text, weekData, weekMarkdown } from "../format";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .describe("The day, as YYYY-MM-DD");
const slot = z.enum(SLOTS).describe("lunch or dinner");

const slotLabel = (d: string, s: Meal["slot"]) => `${shortDate(d)} ${s} (${d})`;

export function registerMealTools(server: McpServer, api: ApiCall) {
  server.registerTool(
    "homeapp_get_week",
    {
      title: "Get week's meal plan",
      description: `Show the lunch and dinner plan for one week (Monday to Sunday), including empty slots and any linked recipes.

Examples:
  - "What's for dinner tonight?" -> no date (this week)
  - "What did we eat last Tuesday?" -> date = that Tuesday
  - "What's planned next week?" -> date = any day next week`,
      inputSchema: z.strictObject({
        date: date.optional().describe("Any day in the week to show, as YYYY-MM-DD; defaults to this week"),
        response_format: responseFormat,
      }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ date: day, response_format }) => {
      const today = londonToday();
      const { weekStart, meals } = await api<WeekResponse>("GET", `/api/weeks/${day ?? today}`);
      return reply(response_format, weekMarkdown(weekStart, meals, today), {
        today,
        week_start: weekStart,
        days: weekData(weekStart, meals),
      });
    },
  );

  server.registerTool(
    "homeapp_set_meal",
    {
      title: "Set a meal",
      description: `Put a meal in a lunch or dinner slot, or change one. Only the fields you pass change.

- title replaces the slot's text (it can hold several lines, e.g. "Pasta bake\\nSalad"). To add to what's there, include the existing text from homeapp_get_week.
- recipe_id attaches a recipe from the library (from homeapp_list_recipes); recipe_url attaches a link, adding it to the library if it's new. Pass one or the other. recipe_id=null detaches the recipe.
- If the slot ends up with a recipe but no text, its text is set to the recipe's name, so the plan reads well (and leftovers work).
- A slot can hold at most one recipe. To empty a slot, use homeapp_clear_meal.

Example: "Have the chicken traybake on Friday" -> find it with homeapp_list_recipes, then date=<Friday>, slot="dinner", recipe_id=<id>`,
      inputSchema: z.strictObject({
        date,
        slot,
        title: z.string().max(500).optional().describe("What's being eaten; replaces the slot's text"),
        recipe_id: z.number().int().positive().nullable().optional().describe("A library recipe's id, or null to detach"),
        recipe_url: z.string().min(1).max(2000).optional().describe("A recipe's http(s) link"),
        response_format: responseFormat,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ date: day, slot: s, title, recipe_id, recipe_url, response_format }) => {
      if (recipe_id !== undefined && recipe_url !== undefined) {
        return fail("Pass recipe_id or recipe_url, not both.");
      }
      if (title === undefined && recipe_id === undefined && recipe_url === undefined) {
        return fail("Nothing to change: pass a title, recipe_id and/or recipe_url.");
      }
      const update: MealUpdate = {
        ...(title !== undefined && { title }),
        ...(recipe_id !== undefined && { recipeId: recipe_id }),
        ...(recipe_url !== undefined && { recipeUrl: recipe_url }),
      };
      let { meal } = await api<{ meal: Meal | null }>("PUT", `/api/meals/${day}/${s}`, update);
      if (meal?.recipe && !meal.title.trim() && title === undefined) {
        const { recipes } = await api<RecipesResponse>("GET", "/api/recipes");
        const named = recipes.find((r) => r.id === meal!.recipe!.id && r.displayName !== r.host);
        if (named) ({ meal } = await api<{ meal: Meal | null }>("PUT", `/api/meals/${day}/${s}`, { title: named.displayName }));
      }
      return reply(response_format, `${slotLabel(day, s)}: ${mealText(meal)}`, { meal });
    },
  );

  server.registerTool(
    "homeapp_clear_meal",
    {
      title: "Clear a meal",
      description:
        "Empty a lunch or dinner slot (its text and recipe link). The recipe itself stays in the library. Check with the user before clearing something they planned.",
      inputSchema: z.strictObject({ date, slot }),
      annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true, openWorldHint: false },
    },
    async ({ date: day, slot: s }) => {
      await api("PUT", `/api/meals/${day}/${s}`, { title: "", recipeId: null } satisfies MealUpdate);
      return text(`Cleared ${slotLabel(day, s)}.`);
    },
  );

  server.registerTool(
    "homeapp_add_leftovers",
    {
      title: "Leftovers for lunch",
      description:
        "Copy a day's dinner into the next day's lunch as \"Leftovers: <dinner>\" (added as a new line if lunch already has something), like the app's leftovers button.",
      inputSchema: z.strictObject({
        date: date.describe("The day of the dinner, as YYYY-MM-DD; the leftovers go to the next day's lunch"),
        response_format: responseFormat,
      }),
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ date: day, response_format }) => {
      const { meal } = await api<{ meal: Meal }>("POST", `/api/meals/${day}/dinner/leftovers`);
      return reply(response_format, `${slotLabel(meal.date, "lunch")}: ${mealText(meal)}`, { meal });
    },
  );
}
