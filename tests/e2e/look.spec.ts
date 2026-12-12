import { test, expect, type Page, type Locator } from "@playwright/test";
import { createTable, makeAccount, signInOnPage } from "./helpers.js";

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

const rgb = (c: string) => c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map(Number);
const isLight = (c: string) => rgb(c).every((v) => v >= 200);
const isDark = (c: string) => rgb(c).every((v) => v <= 100);

async function panelChecks(page: Page) {
  const panel = page.locator(".hero");
  const p = await box(panel);
  const width = await pageWidth(page);
  expect(await css(panel, "background-color")).toBe(FELT);
  expect(parseFloat(await css(panel, "border-top-left-radius"))).toBeGreaterThan(0);
  for (const margin of [p.x, width - (p.x + p.width)]) {
    expect(margin).toBeGreaterThanOrEqual(14);
    expect(margin).toBeLessThanOrEqual(56);
  }
  const bar = await box(page.getByRole("banner"));
  expect(p.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  if (!isPhone(page)) expect(p.height).toBeGreaterThanOrEqual(530);
  // The thin gold line just inside its edge, and light cream text.
  expect(await css(panel, "border-top-color", "::before")).toBe(GOLD);
  expect(parseFloat(await css(panel, "border-top-width", "::before"))).toBeLessThanOrEqual(2);
  expect(isLight(await css(panel, "color"))).toBe(true);

  const heading = panel.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Guandan");
  expect(await css(heading, "font-family")).toMatch(/^Georgia/);
  if (!isPhone(page)) {
    const size = parseFloat(await css(heading, "font-size"));
    expect(size).toBeGreaterThanOrEqual(88);
    expect(size).toBeLessThanOrEqual(112);
  }
  const sub = panel.locator(".hero-sub");
  await expect(sub).toHaveText("掼 蛋");
  expect(await css(sub, "color")).toBe(GOLD);
  expect(parseFloat(await css(sub, "font-size"))).toBeLessThan(parseFloat(await css(heading, "font-size")));
  await expect(panel.getByText("A partnership card game. Play from two to ace with three bots at your table.")).toBeVisible();
  const h = await box(heading), s = await box(sub);
  expect(s.y).toBeGreaterThanOrEqual(h.y + h.height - 2);

  // The cards: three, fanned at different angles, in the right half; on a phone small at the top.
  const cards = panel.locator(".hero-card");
  await expect(cards).toHaveCount(3);
  expect(await panel.locator(".hero-cards").getAttribute("aria-hidden")).toBe("true");
  const turns = new Set<string>();
  for (let i = 0; i < 3; i++) turns.add(await css(cards.nth(i), "transform"));
  expect(turns.size).toBe(3);
  const column = panel.locator(".hero-controls");
  const c = await box(column);
  if (!isPhone(page)) {
    for (let i = 0; i < 3; i++) expect((await box(cards.nth(i))).x).toBeGreaterThanOrEqual(p.x + p.width / 2);
    expect(c.x + c.width).toBeLessThanOrEqual(p.x + p.width / 2);
    expect(c.width).toBeGreaterThanOrEqual(340);
    expect(c.width).toBeLessThanOrEqual(380);
  } else {
    for (let i = 0; i < 3; i++) {
      const k = await box(cards.nth(i));
      expect(k.y + k.height).toBeLessThanOrEqual(h.y);
      expect(k.height).toBeLessThan(140);
    }
    // Below the cards, the heading, the sentence and the controls take the panel's full width.
    const inner = p.width - 2 * parseFloat(await css(panel, "padding-left"));
    expect(c.width).toBeGreaterThanOrEqual(inner - 2);
  }
  return { panel, column, c };
}

test("the home page signed out: the felt panel, its heading, sentence, Sign in and Sign up, and the cards (R75)", async ({ page }) => {
  await page.goto("/");
  const { column } = await panelChecks(page);
  const signIn = column.getByRole("link", { name: "Sign in" });
  const signUp = column.getByRole("link", { name: "Sign up" });
  expect(await css(signIn, "background-color")).toBe(GOLD);
  expect(isDark(await css(signIn, "color"))).toBe(true);
  expect(await css(signUp, "text-decoration-line")).toBe("underline");
  const a = await box(signIn), b = await box(signUp);
  expect(b.x).toBeGreaterThan(a.x + a.width);
  expect(Math.abs(a.y + a.height / 2 - (b.y + b.height / 2))).toBeLessThanOrEqual(4);

  await page.getByRole("button", { name: "中文" }).click();
  await expect(page.locator(".hero").getByRole("heading", { level: 1 })).toHaveText("掼蛋");
  await expect(page.locator(".hero-sub")).toHaveText("Guandan");
  await expect(page.getByText("四人两队的升级牌局。与三位机器人同桌，从2一路打到A。")).toBeVisible();
  await page.getByRole("button", { name: "English" }).click();
});

test("the home page signed in: the two buttons, Room voice between them, and the invitations below the panel (R75, R76)", async ({ page, request }) => {
  await signInOnPage(page, await makeAccount(request, "Mei"));
  const { panel, column, c } = await panelChecks(page);
  const start = column.getByRole("button", { name: "Start a table with three bots" });
  const create = column.getByRole("button", { name: "Create private table" });
  const check = column.getByRole("checkbox", { name: "Room voice" });
  expect(await css(start, "background-color")).toBe(GOLD);
  expect(isDark(await css(start, "color"))).toBe(true);
  expect(await css(create, "background-color")).toBe("rgba(0, 0, 0, 0)");
  expect(parseFloat(await css(create, "border-top-width"))).toBeGreaterThanOrEqual(1);
  expect(isLight(await css(create, "border-top-color"))).toBe(true);
  const s = await box(start), k = await box(check), r = await box(create);
  for (const b of [s, r]) {
    expect(Math.abs(b.x - c.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(b.width - c.width)).toBeLessThanOrEqual(1);
  }
  expect(k.y).toBeGreaterThanOrEqual(s.y + s.height);
  expect(k.y + k.height).toBeLessThanOrEqual(r.y);
  const label = check.locator("xpath=..");
  const words = await label.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const text = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.textContent!.trim())!;
    range.selectNodeContents(text);
    return range.getBoundingClientRect().x;
  });
  expect(words).toBeGreaterThan(k.x + k.width);
  expect(words - (k.x + k.width)).toBeLessThanOrEqual(16);

  // The list "Invitations", below the panel on the page background, under a serif heading.
  const list = page.getByRole("list", { name: "Invitations" });
  await expect(list).toBeAttached();
  const heading = page.getByRole("heading", { name: "Invitations" });
  expect(await css(heading, "font-family")).toMatch(/^Georgia/);
  const p = await box(panel), h = await box(heading);
  expect(h.y).toBeGreaterThan(p.y + p.height);
  const none = page.getByText("No invitations yet.");
  await expect(none).toBeVisible();
  expect(await none.evaluate((el) => el.closest("li, .hero") === null)).toBe(true);
  expect((await box(none)).y).toBeGreaterThan(h.y);
});

test("the page /about: one centred column of at most 760 pixels, serif headings, a thin line above each section (R75)", async ({ page }) => {
  await page.goto("/about");
  const column = page.locator("main");
  const c = await box(column);
  const width = await pageWidth(page);
  expect(c.width).toBeLessThanOrEqual(760);
  expect(Math.abs(c.x - (width - (c.x + c.width)))).toBeLessThanOrEqual(2);
  const bar = await box(page.getByRole("banner"));
  expect(c.y).toBeGreaterThanOrEqual(bar.y + bar.height);
  const title = page.getByRole("heading", { name: "About Guandan" });
  expect(await css(title, "font-family")).toMatch(/^Georgia/);
  expect(parseFloat(await css(title, "font-size"))).toBeGreaterThanOrEqual(32);
  const sections = column.locator("section");
  await expect(sections).toHaveCount(3);
  for (const [i, name] of ["What is Guandan", "How to play", "The rules"].entries()) {
    const section = sections.nth(i);
    const heading = section.locator("> :first-child");
    await expect(heading).toHaveText(name);
    expect(await heading.evaluate((el) => el.tagName)).toBe("H2");
    expect(await css(heading, "font-family")).toMatch(/^Georgia/);
    expect(await css(section, "border-top-width")).toBe("1px");
    expect(await css(section, "border-top-style")).toBe("solid");
    expect(await css(section, "border-top-color")).toBe(LINE);
    expect((await box(heading)).y).toBeGreaterThan((await box(section)).y);
  }
});
