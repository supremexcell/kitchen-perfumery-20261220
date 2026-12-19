import { chmodSync, mkdirSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// Kitchen Perfumery: an original inspired-by Libre recipe for one
// small 10 ml bottle, built only from materials a beginner can buy
// and weigh at a kitchen table. The blend follows Libre's public
// note pyramid (lavender, mandarin, blackcurrant, petitgrain on
// top; lavender, orange blossom, jasmine in the heart; musk,
// vanilla, cedar, ambergris at the base) but the proportions are
// this recipe's own: lavender is split across top and heart the
// way the public notes list it, the citrus-fruit top stays light
// so the white-flower heart leads, and a synthetic ambergris
// accord keeps the base warm and affordable. Every ingredient,
// including the alcohol, is given in grams so a 0.01 g kitchen
// scale can measure the whole formula.
const LINES = [
  "Libre-Inspired Kitchen Perfume (one 10 ml bottle)",
  "Weigh into a glass: perfumer's alcohol 7.5 g. Add oils in grams:",
  "Top: lavender 0.30 g, mandarin 0.20 g, blackcurrant 0.10 g, petitgrain 0.10 g.",
  "Heart: lavender 0.20 g, orange blossom 0.25 g, jasmine 0.15 g.",
  "Base: musk 0.30 g, vanilla 0.20 g, cedar 0.15 g, ambergris accord 0.05 g.",
  "1. Add base first, then heart, then top; swirl 10 seconds after each group.",
  "2. Cap, shake 20 seconds. Macerate 7 days in a dark cupboard, shaking daily.",
  "3. Pour into a 10 ml spray bottle with a small funnel.",
  "Smells like: bright lavender-citrus over orange blossom and jasmine, settling into warm vanilla-musk with cedar glow — an original echo of Libre, not its formula.",
  "Safety: patch-test one drop on the inner wrist, wait 24 hours; skip use if it itches or reddens.",
] as const;

const TEXT = LINES.join("\n");

const NOTES = [
  "lavender", "mandarin", "blackcurrant", "petitgrain",
  "orange blossom", "jasmine", "musk", "vanilla", "cedar", "ambergris",
] as const;

const checks = {
  // The gate accepts 1..800 characters of UTF-8 text.
  lengthInRange: (text: string): boolean => {
    const count = [...text].length;
    return count >= 1 && count <= 800;
  },
  hasNonWhitespace: (text: string): boolean => text.trim().length > 0,
  utf8RoundTrip: (text: string): boolean =>
    Buffer.from(text, "utf-8").toString("utf-8") === text,
  // Every public Libre note must appear, with gram amounts a
  // beginner can measure for one small bottle.
  allNotesInGrams: (text: string): boolean =>
    NOTES.every((n) => text.includes(n)) &&
    text.includes("7.5 g") && text.includes("0.30 g") &&
    text.includes("0.05 g") && text.includes("10 ml bottle"),
  exactlyThreeSteps: (text: string): boolean => {
    const steps = text.split("\n").filter((l) => /^\d\. \s?/.test(l));
    return (
      steps.length === 3 &&
      steps.every((line, i) => line.startsWith(`${i + 1}. `))
    );
  },
  hasMaceration: (text: string): boolean =>
    text.includes("Macerate") && text.includes("7 days"),
  hasPatchTest: (text: string): boolean =>
    text.includes("patch-test") && text.includes("24 hours"),
  // Original inspired-by wording, never the proprietary formula.
  inspiredByOriginal: (text: string): boolean =>
    text.includes("echo of Libre, not its formula"),
} as const;

const charCount = [...TEXT].length;
if (!checks.lengthInRange(TEXT)) {
  throw new Error(`Text must be 1-800 characters, got ${charCount}`);
}
if (!checks.hasNonWhitespace(TEXT)) {
  throw new Error("Text must not be only white space");
}
if (!checks.utf8RoundTrip(TEXT)) {
  throw new Error("Text failed UTF-8 round-trip validation");
}
if (!checks.allNotesInGrams(TEXT)) {
  throw new Error("Recipe must list every Libre note with gram amounts");
}
if (!checks.exactlyThreeSteps(TEXT)) {
  throw new Error("Recipe must have exactly three numbered steps in order");
}
if (!checks.hasMaceration(TEXT)) {
  throw new Error("Recipe must include maceration steps");
}
if (!checks.hasPatchTest(TEXT)) {
  throw new Error("Recipe must include one patch-test safety note");
}
if (!checks.inspiredByOriginal(TEXT)) {
  throw new Error("Recipe must present an original inspired-by blend");
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const entryDir = dirname(fileURLToPath(import.meta.url));
void entryDir;

mkdirSync(outputDir, { recursive: true });
const entryPath = join(outputDir, "entry.txt");
writeFileSync(entryPath, TEXT, {
  encoding: "utf-8",
  mode: 0o644,
});
chmodSync(entryPath, 0o644);
console.log(`wrote ${entryPath} (${charCount} chars)`);
