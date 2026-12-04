import type { Page } from "@playwright/test";

/** Desktop table (`hidden md:block`) — default Playwright viewport. */
export function formsListDesktop(page: Page) {
  return page.getByTestId("forms-desktop-surface");
}

/** Mobile list (`md:hidden`) — narrow viewports. */
export function formsListMobile(page: Page) {
  return page.getByTestId("forms-mobile-surface");
}