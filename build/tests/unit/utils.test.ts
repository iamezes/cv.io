import { expect, test } from "vitest";
import { embedUrl, percent, safeNext, slugify } from "@/lib/utils";

test("safeNext refuse les redirections externes", () => {
  for (const bad of ["https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "javascript:alert(1)", "", null, ["/a"]])
    expect(safeNext(bad)).toBe("/espace");
  expect(safeNext("/tarifs?offre=coffre")).toBe("/tarifs?offre=coffre");
});

test("embedUrl n'accepte que YouTube et Vimeo", () => {
  expect(embedUrl("https://youtu.be/abcdefghijk?t=3")).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk");
  expect(embedUrl("https://www.youtube.com/watch?v=abcdefghijk")).toBe("https://www.youtube-nocookie.com/embed/abcdefghijk");
  expect(embedUrl("https://vimeo.com/123456/abcdef")).toBe("https://player.vimeo.com/video/123456?h=abcdef");
  expect(embedUrl("https://evil.test/watch?v=abcdefghijk")).toBeNull();
  expect(embedUrl("nope")).toBeNull();
});

test("percent et slugify", () => {
  expect(percent(0, 0)).toBe(0);
  expect(percent(199, 200)).toBe(99);
  expect(slugify("  Été : l'IA & vous ! ")).toBe("ete-l-ia-vous");
});
