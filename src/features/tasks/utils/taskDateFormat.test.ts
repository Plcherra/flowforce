import assert from "node:assert/strict";
import { formatTaskDate, formatTaskDistanceToNow } from "./taskDateFormat";

const PAST = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

export function runTaskDateFormatTests() {
  const en = formatTaskDate(PAST, "en", "PP");
  const de = formatTaskDate(PAST, "de", "PP");
  assert.notEqual(en, de);

  const distanceEn = formatTaskDistanceToNow(PAST, "en");
  const distanceEs = formatTaskDistanceToNow(PAST, "es");
  assert.match(distanceEn, /ago/i);
  assert.match(distanceEs, /hace/i);
}