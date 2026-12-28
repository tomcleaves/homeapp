import type { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { dueState, jobSorters } from "@shared/jobs";
import type { Job, JobsResponse, RecipesResponse, WeekResponse } from "@shared/types";
import { londonToday, SLOTS, weekDates } from "@shared/week";
import type { ApiCall } from "../api";
import { findMeal, jobData, lastHad, longDate, mealText, reply, responseFormat, shortDate } from "../format";

/** Existing room names with how many open jobs each has, busiest first. */
export function roomCounts(jobs: Job[]) {
  const counts = new Map<string, { room: string; open: number }>();
  for (const job of jobs) {
    if (!job.room) continue;
    const key = job.room.toLowerCase();
    const entry = counts.get(key) ?? { room: job.room, open: 0 };
    if (!job.doneAt) entry.open++;
    counts.set(key, entry);
  }
  return [...counts.values()].sort((a, b) => b.open - a.open || a.room.localeCompare(b.room));
}

export function registerOverviewTool(server: McpServer, api: ApiCall) {
  server.registerTool(
    "homeapp_overview",
    {
      title: "Overview",
      description: `A one-call summary of Home App: today's date, house jobs by urgency (with the most urgent), the rooms already in use, the shopping list size, this week's meal plan, and the recipes you've had most recently.

Call this first when you need context, e.g. "What's going on at home?", or before adding a job (to reuse an existing room name).`,
      inputSchema: z.strictObject({ response_format: responseFormat }),
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ response_format }) => {
      const today = londonToday();
      const [{ jobs }, { recipes }, week] = await Promise.all([
        api<JobsResponse>("GET", "/api/jobs"),
        api<RecipesResponse>("GET", "/api/recipes"),
        api<WeekResponse>("GET", `/api/weeks/${today}`),
      ]);

      const open = jobs.filter((j) => !j.doneAt).sort(jobSorters.urgent);
      const byState = { overdue: 0, "due-soon": 0, upcoming: 0, none: 0 };
      for (const job of open) byState[dueState(job, today)]++;
      const urgent = open.filter((j) => dueState(j, today) !== "upcoming").slice(0, 5);
      const rooms = roomCounts(jobs);
      const toBuy = open.reduce((n, j) => n + j.parts.filter((p) => !p.boughtAt).length, 0);
      // Only meals up to today count as "recent"; future plans would push them out.
      const recent = recipes
        .map((r) => ({ r, last: lastHad(r, today) }))
        .filter((x) => x.last)
        .sort((a, b) => b.last!.date.localeCompare(a.last!.date))
        .slice(0, 5);
      const days = weekDates(week.weekStart).map((date) => ({
        date,
        lunch: findMeal(week.meals, date, "lunch"),
        dinner: findMeal(week.meals, date, "dinner"),
      }));
      const empty = days.flatMap((d) => SLOTS.filter((s) => !d[s]).map((s) => `${d.date} ${s}`));

      const markdown = [
        `# Home App — ${longDate(today)} (${today})`,
        "",
        `## House jobs: ${open.length} open`,
        `${byState.overdue} overdue, ${byState["due-soon"]} due within 7 days, ${byState.upcoming} coming up later, ${byState.none} with no due date.`,
        ...(urgent.length
          ? ["Most urgent:", ...urgent.map((j) => `- **${j.title}** (job_id ${j.id}) — ${j.severity}${j.room ? `, ${j.room}` : ""}${j.dueOn ? `, due ${j.dueOn}` : ""}`)]
          : []),
        "",
        `Rooms in use (reuse these names): ${rooms.length ? rooms.map((r) => `${r.room} (${r.open} open)`).join(", ") : "none yet"}.`,
        `Shopping list: ${toBuy} item${toBuy === 1 ? "" : "s"} to buy.`,
        "",
        `## This week's meals (from ${week.weekStart})`,
        ...days.map(
          (d) =>
            `- ${shortDate(d.date)}${d.date === today ? " (today)" : ""}: lunch ${mealText(d.lunch)}; dinner ${mealText(d.dinner)}`,
        ),
        `${empty.length} empty slot${empty.length === 1 ? "" : "s"}.`,
        "",
        `## Recipe library: ${recipes.length} recipe${recipes.length === 1 ? "" : "s"}`,
        ...(recent.length
          ? ["Recently had:", ...recent.map(({ r, last }) => `- **${r.displayName}** (recipe_id ${r.id}) — last had ${last!.date}`)]
          : []),
      ].join("\n");

      return reply(response_format, markdown, {
        today,
        jobs: {
          open: open.length,
          overdue: byState.overdue,
          due_soon: byState["due-soon"],
          upcoming: byState.upcoming,
          no_date: byState.none,
          most_urgent: urgent.map((j) => jobData(j, today)),
        },
        rooms,
        shopping_items: toBuy,
        week: { week_start: week.weekStart, days, empty_slots: empty },
        recipes: {
          total: recipes.length,
          recently_had: recent.map(({ r, last }) => ({ id: r.id, name: r.displayName, url: r.url, last_had: last!.date })),
        },
      });
    },
  );
}
