import { test, expect, type Page, type Locator } from "@playwright/test";
import { createTable } from "./helpers.js";

// R75 and R76: the look of the pages.
const FELT = "rgb(23, 75, 64)";
const GOLD = "rgb(237, 199, 129)";
const PAPER = "rgb(255, 253, 245)";
const LINE = "rgb(217, 215, 199)";
const BACKGROUND = "rgb(245, 243, 233)";
const TEXT = "rgb(38, 56, 47)";

const css = (l: Locator, prop: string, pseudo?: string) =>
  l.evaluate((el, [p, ps]) => getComputedStyle(el, ps ?? null).getPropertyValue(p as string), [prop, pseudo] as const);
const box = async (l: Locator) => (await l.boundingBox())!;
const isPhone = (page: Page) => page.viewportSize()!.width < 600;
const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.clientWidth);

async function paths(request: import("@playwright/test").APIRequestContext) {
  const t = await createTable(request, { seats: ["open", "bot", "bot", "bot"] });
  return ["/", "/about", "/signup", "/signin", "/forgot-password", "/tables/" + t.tableId, "/play/" + t.tableId + "?token=" + t.seatTokens[0]];
}

test("every page starts with the nav bar: the brand, About and the language button (R75)", async ({ page, request }) => {
  for (const path of await paths(request)) {
    await page.goto(path);
    const bar = page.getByRole("banner");
    await expect(bar).toBeVisible();
    const b = await box(bar);
    expect(b.x).toBe(0);
    expect(b.y).toBe(0);
    expect(b.width).toBe(await pageWidth(page));
    expect(b.height).toBe(isPhone(page) ? 50 : 64);
    expect(await css(bar, "border-bottom-width")).toBe("1px");
    expect(await css(bar, "border-bottom-style")).toBe("solid");
    expect(await bar.locator("a, button, input").count()).toBe(3);

    const brand = bar.getByRole("link", { name: "Guandan", exact: true });
    expect(await brand.getAttribute("href")).toBe("/");
    expect(await css(brand, "font-family")).toMatch(/^Georgia/);
    const mark = brand.locator(".brand-mark");
    await expect(mark).toHaveText("♣");
    expect(await css(mark, "background-color")).toBe(FELT);
    expect(await css(mark, "color")).toBe(GOLD);
    const about = bar.getByRole("link", { name: "About", exact: true });
    expect(await css(about, "text-decoration-line")).toBe("underline");
    const lang = bar.getByRole("button", { name: "中文" });
    expect(parseFloat(await css(lang, "border-top-width"))).toBeGreaterThanOrEqual(1);
    expect(parseFloat(await css(lang, "border-top-width"))).toBeLessThanOrEqual(2);
    expect(parseFloat(await css(lang, "border-top-left-radius"))).toBeGreaterThan(0);
    const [m, a, l] = [await box(brand), await box(about), await box(lang)];
    expect(m.x).toBeLessThan(40);
    expect(a.x).toBeGreaterThan(m.x + m.width);
    expect(l.x).toBeGreaterThan(a.x + a.width);
    for (const part of [m, a, l]) expect(part.y + part.height).toBeLessThanOrEqual(b.height);

    // Colours and type of the page.
    const body = page.locator("body");
    expect(await css(body, "background-color")).toBe(BACKGROUND);
    expect(await css(body, "color")).toBe(TEXT);
    expect(await css(body, "font-family")).not.toMatch(/Georgia/);
    expect(await css(body, "font-family")).toMatch(/sans-serif/);
  }
});

test("the brand reads 掼蛋 in Chinese (R75)", async ({ page }) => {
  await page.goto("/about");
  await page.getByRole("button", { name: "中文" }).click();
  const bar = page.getByRole("banner");
  await expect(bar.getByRole("link", { name: "掼蛋", exact: true })).toBeVisible();
  await expect(bar.getByRole("link", { name: "关于", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
});
