// Vite's `?raw` imports, used by the design-system tests to read stylesheets as text.
// Kept apart from env.d.ts: a file with top-level imports can't declare ambient modules.
declare module "*?raw" {
  const content: string;
  export default content;
}
