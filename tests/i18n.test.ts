import assert from "node:assert/strict";
import test from "node:test";
import { toCyrillic } from "../src/i18n/cyrillic";

test("transliteration keeps digraphs, placeholders and product names", () => {
  assert.equal(toCyrillic("Ljudi: {count} · Stative Boards"), "Људи: {count} · Stative Boards");
  assert.equal(toCyrillic("Uvoz JSON datoteke do 9 MB"), "Увоз JSON датотеке до 9 MB");
  assert.equal(toCyrillic("Džemper i njiva, https://github.com/a"), "Џемпер и њива, https://github.com/a");
});
