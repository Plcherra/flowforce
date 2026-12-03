import assert from "node:assert/strict";
import { format } from "date-fns";
import { dateFnsLocaleForLanguage } from "./dateFnsLocale";

const SAMPLE = new Date("2024-06-15T12:00:00.000Z");

export function runDateFnsLocaleTests() {
  const deLocale = dateFnsLocaleForLanguage("de");
  const esLocale = dateFnsLocaleForLanguage("es");
  const enLocale = dateFnsLocaleForLanguage("en");

  assert.equal(deLocale.code, "de");
  assert.equal(esLocale.code, "es");
  assert.equal(enLocale.code, "en-US");
  assert.equal(dateFnsLocaleForLanguage("fr-FR").code, "fr");
  assert.equal(dateFnsLocaleForLanguage("pt").code, "pt");
  assert.equal(dateFnsLocaleForLanguage("it").code, "it");
  assert.equal(dateFnsLocaleForLanguage("unknown").code, "en-US");

  const deMonth = format(SAMPLE, "MMM", { locale: deLocale });
  const esMonth = format(SAMPLE, "MMM", { locale: esLocale });
  const enMonth = format(SAMPLE, "MMM", { locale: enLocale });

  assert.notEqual(deMonth, enMonth);
  assert.notEqual(esMonth, enMonth);
}