// Writes docs/design-tokens.css from shared/design/tokens.ts. Run with `pnpm design:build`.
// Explicit .ts extensions: this runs under plain Node, which doesn't resolve extensionless imports.
import { writeFileSync } from "node:fs";
import { tokensToCss } from "../shared/design/css.ts";
import { fontStacks, motion, radii, shadows, themes } from "../shared/design/tokens.ts";

const out = new URL("../docs/design-tokens.css", import.meta.url);
writeFileSync(out, tokensToCss({ themes, radii, fontStacks, shadows, motion }));
console.log(`wrote ${out.pathname}`);
