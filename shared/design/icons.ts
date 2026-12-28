/**
 * The icons that move. Same drawings as lucide, split into named parts so docs/design-motion.css can move a part
 * on its own (the bin's lid, the book's two pages). The shape is lucide's `iconNode`, so the app can render one with
 * lucide-react's `Icon`: `<Icon iconNode={animatedIcons.hammer.node} className="ani-hammer" />`.
 *
 * Every key needs an `.ani-<key>` rule in docs/design-motion.css (test/design-motion.test.ts checks both ways).
 */
export type IconNode = [tag: "path" | "circle" | "rect", attrs: Record<string, string>][];

export interface AnimatedIcon {
  /** What the motion shows, in a few words. */
  does: string;
  node: IconNode;
}

const p = (d: string, part?: string): IconNode[number] => ["path", { d, key: d, ...(part ? { className: part } : {}) }];

export const animatedIcons = {
  // Pages
  hammer: {
    does: "Lifts and taps twice",
    node: [
      p("m15 12-8.373 8.373a1 1 0 1 1-3-3L12 9"),
      p("m18 15 4-4"),
      p("m21.5 11.5-1.914-1.914A2 2 0 0 1 19 8.172V7l-2.26-2.26a6 6 0 0 0-4.202-1.756L9 2.96l.92.82A6.18 6.18 0 0 1 12 8.4V10l2 2h1.172a2 2 0 0 1 1.414.586L18.5 14.5"),
    ],
  },
  "calendar-days": {
    does: "Days fill in, one by one",
    node: [
      ["rect", { x: "3", y: "4", width: "18", height: "18", rx: "2", key: "frame" }],
      p("M16 2v4M8 2v4M3 10h18"),
      p("M8 14h.01", "part-1"), p("M12 14h.01", "part-2"), p("M16 14h.01", "part-3"),
      p("M8 18h.01", "part-4"), p("M12 18h.01", "part-5"), p("M16 18h.01", "part-6"),
    ],
  },
  "book-open": {
    does: "Opens from the spine",
    node: [
      p("M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z", "part-1"),
      p("M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z", "part-2"),
    ],
  },
  // Actions
  plus: { does: "Quarter turn", node: [p("M5 12h14M12 5v14")] },
  x: { does: "Quarter turn", node: [p("M18 6 6 18M6 6l12 12")] },
  check: { does: "Draws itself", node: [["path", { d: "m4 12 5 5L20 6", pathLength: "1", key: "tick", className: "part-1" }]] },
  pencil: { does: "Scribbles", node: [p("M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z")] },
  trash: {
    does: "Lid lifts",
    node: [
      p("M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"),
      p("M3 6h18M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2", "part-1"),
    ],
  },
  search: { does: "Looks around", node: [["circle", { cx: "11", cy: "11", r: "8", key: "lens" }], p("m21 21-4.3-4.3")] },
  "external-link": {
    does: "Arrow leaves the box",
    node: [p("M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"), p("M15 3h6v6M10 14 21 3", "part-1")],
  },
  link: {
    does: "Two halves click together",
    node: [
      p("M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71", "part-1"),
      p("M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71", "part-2"),
    ],
  },
  "log-out": {
    does: "Arrow heads for the door",
    node: [p("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"), p("m16 17 5-5-5-5M21 12H9", "part-1")],
  },
  // Direction
  "chevron-left": { does: "Nudges back", node: [p("m15 18-6-6 6-6")] },
  "chevron-right": { does: "Nudges on", node: [p("m9 18 6-6-6-6")] },
  "corner-down-right": { does: "Slides to the next day", node: [p("m15 10 5 5-5 5M4 4v7a4 4 0 0 0 4 4h12")] },
  // Jobs
  wrench: {
    does: "Tightens a bolt",
    node: [p("M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z")],
  },
  package: {
    does: "Lands with a small squash",
    node: [
      p("M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"),
      p("m3.3 7 8.7 5 8.7-5M12 22V12"),
    ],
  },
  repeat: { does: "Goes round", node: [p("m17 2 4 4-4 4M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4M21 13v1a4 4 0 0 1-4 4H3")] },
  "map-pin": {
    does: "Hops and lands",
    node: [p("M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"), ["circle", { cx: "12", cy: "10", r: "3", key: "hole" }]],
  },
  star: { does: "Pops", node: [p("M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z")] },
  // Feedback and data
  "alert-triangle": {
    does: "Shakes its head",
    node: [p("m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4M12 17h.01")],
  },
  "bar-chart": {
    does: "Bars grow",
    node: [p("M3 3v18h18"), p("M8 17v-3", "part-1"), p("M13 17V5", "part-2"), p("M18 17V9", "part-3")],
  },
} satisfies Record<string, AnimatedIcon>;

export type AnimatedIconName = keyof typeof animatedIcons;
