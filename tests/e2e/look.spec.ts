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

/** The sheet of R76 and its inner edges. */
async function sheetChecks(page: Page, heading: string) {
  const sheet = page.locator("main .sheet");
  await expect(sheet).toHaveCount(1);
  const s = await box(sheet);
  const width = await pageWidth(page);
  expect(await css(sheet, "background-color")).toBe(PAPER);
  expect(await css(sheet, "border-left-width")).toBe("1px");
  expect(await css(sheet, "border-left-color")).toBe(LINE);
  expect(await css(sheet, "border-top-width")).toBe("5px");
  expect(await css(sheet, "border-top-color")).toBe(FELT);
  expect(parseFloat(await css(sheet, "border-bottom-left-radius"))).toBeGreaterThan(0);
  expect(await css(sheet, "box-shadow")).not.toBe("none");
  expect(s.width).toBeLessThanOrEqual(500);
  expect(Math.abs(s.x - (width - (s.x + s.width)))).toBeLessThanOrEqual(2);
  if (isPhone(page)) expect(Math.abs(s.x - 14)).toBeLessThanOrEqual(3);
  const bar = await box(page.getByRole("banner"));
  expect(s.y).toBeGreaterThan(bar.y + bar.height);

  const h = sheet.locator("> :first-child");
  await expect(h).toHaveText(heading);
  expect(await h.evaluate((el) => el.tagName)).toBe("H1");
  expect(await css(h, "font-family")).toMatch(/^Georgia/);
  expect(parseFloat(await css(h, "font-size"))).toBeGreaterThanOrEqual(28);

  const pad = parseFloat(await css(sheet, "padding-left"));
  const inner = { left: s.x + 1 + pad, right: s.x + s.width - 1 - pad };
  return { sheet, inner };
}

async function fieldChecks(page: Page, sheet: Locator, inner: { left: number; right: number }, names: string[], button: string) {
  for (const name of names) {
    const input = sheet.getByRole("textbox", { name, exact: true });
    const i = await box(input);
    expect(Math.abs(i.x - inner.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(i.x + i.width - inner.right)).toBeLessThanOrEqual(1);
    const label = input.locator("xpath=..");
    const words = await label.evaluate((el) => {
      const text = Array.from(el.childNodes).find((n) => n.nodeType === 3 && n.textContent!.trim())!;
      const range = document.createRange();
      range.selectNodeContents(text);
      const r = range.getBoundingClientRect();
      return { y: r.y, bottom: r.bottom };
    });
    expect(words.bottom).toBeLessThanOrEqual(i.y + 1);
    expect(parseFloat(await css(label, "font-size"))).toBeLessThanOrEqual(14);
    expect(Number(await css(label, "font-weight"))).toBeGreaterThanOrEqual(600);
  }
  const main = sheet.getByRole("button", { name: button, exact: true });
  expect(await css(main, "background-color")).toBe(GOLD);
  expect(isDark(await css(main, "color"))).toBe(true);
  const b = await box(main);
  expect(Math.abs(b.x - inner.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(b.x + b.width - inner.right)).toBeLessThanOrEqual(1);
}

async function linkRowChecks(sheet: Locator, inner: { left: number; right: number }, names: string[]) {
  const row = sheet.locator(".form-links");
  const links = row.getByRole("link");
  await expect(links).toHaveText(names);
  const boxes = [];
  for (let i = 0; i < names.length; i++) {
    const link = links.nth(i);
    expect(parseFloat(await css(link, "font-size"))).toBeLessThanOrEqual(14);
    expect(await css(link, "text-decoration-line")).toBe("underline");
    boxes.push(await box(link));
  }
  for (const b of boxes) expect(Math.abs(b.y - boxes[0].y)).toBeLessThanOrEqual(2);
  expect(Math.abs(boxes[0].x - inner.left)).toBeLessThanOrEqual(1);
  const last = boxes[boxes.length - 1];
  expect(Math.abs(last.x + last.width - inner.right)).toBeLessThanOrEqual(1);
  // Below the form.
  const form = await box(sheet.locator("form"));
  expect(boxes[0].y).toBeGreaterThanOrEqual(form.y + form.height);
}

test("the sign-up, sign-in and password reset pages each show one sheet (R76)", async ({ page }) => {
  await page.goto("/signup");
  let { sheet, inner } = await sheetChecks(page, "Sign up");
  await fieldChecks(page, sheet, inner, ["Email", "Password", "Display name"], "Sign up");
  await linkRowChecks(sheet, inner, ["Sign in", "Forgot password?"]);

  await page.goto("/signin");
  ({ sheet, inner } = await sheetChecks(page, "Sign in"));
  await fieldChecks(page, sheet, inner, ["Email", "Password"], "Sign in");
  await linkRowChecks(sheet, inner, ["Sign up", "Forgot password?"]);
  // A refusal shows in the sheet, in red-brown text.
  await sheet.getByRole("textbox", { name: "Email" }).fill("nobody@example.com");
  await sheet.getByRole("textbox", { name: "Password" }).fill("wrong-password");
  await sheet.getByRole("button", { name: "Sign in" }).click();
  const refusal = sheet.getByRole("alert");
  await expect(refusal).toHaveText("The email or the password is wrong.");
  const [r, g, b] = rgb(await css(refusal, "color"));
  expect(r).toBeGreaterThanOrEqual(110);
  expect(r).toBeLessThanOrEqual(200);
  expect(r - g).toBeGreaterThanOrEqual(40);
  expect(r - b).toBeGreaterThanOrEqual(40);

  await page.goto("/forgot-password");
  ({ sheet, inner } = await sheetChecks(page, "Reset password"));
  await fieldChecks(page, sheet, inner, ["Email"], "Send code");
  await linkRowChecks(sheet, inner, ["Sign in", "Sign up"]);
  await sheet.getByRole("textbox", { name: "Email" }).fill("nobody@example.com");
  await sheet.getByRole("button", { name: "Send code" }).click();
  await fieldChecks(page, sheet, inner, ["Code", "New password"], "Reset password");

  await page.getByRole("button", { name: "中文" }).click();
  await expect(sheet.getByRole("heading", { level: 1 })).toHaveText("重置密码");
  await page.getByRole("button", { name: "English" }).click();
});

test("after Sign up, the sheet asks for the code with a gold Confirm (R76)", async ({ page }) => {
  await page.goto("/signup");
  const { sheet, inner } = await sheetChecks(page, "Sign up");
  await sheet.getByRole("textbox", { name: "Email" }).fill("e2e-look-" + Date.now() + Math.random().toString(36).slice(2, 6) + "@example.com");
  await sheet.getByRole("textbox", { name: "Password" }).fill("password-1");
  await sheet.getByRole("textbox", { name: "Display name" }).fill("Mei");
  await sheet.getByRole("button", { name: "Sign up" }).click();
  await fieldChecks(page, sheet, inner, ["Code"], "Confirm");
});

async function apiSignIn(request: import("@playwright/test").APIRequestContext, who: { email: string; password: string }) {
  const r = await request.post("/api/signin", { data: { email: who.email, password: who.password } });
  expect(r.status()).toBe(200);
  return { authorization: "Bearer " + (await r.json()).token };
}

test("the private table's page: the seats in two columns of boxes, the invite form, the buttons, Start match and Join (R76)", async ({ page, request }) => {
  const mei = await makeAccount(request, "Mei");
  const lan = await makeAccount(request, "Lan");
  const headers = await apiSignIn(request, mei);
  const made = await request.post("/api/tables", { headers, data: { private: true } });
  expect(made.status()).toBe(201);
  const { tableId } = await made.json();
  expect((await request.post("/api/tables/" + tableId + "/invite", { headers, data: { email: lan.email } })).status()).toBe(200);

  // The creator, at a table with room voice.
  await signInOnPage(page, mei);
  await page.goto("/tables/" + tableId);
  const { sheet, inner } = await sheetChecks(page, "Private table");
  const list = sheet.getByRole("list", { name: "seats" });
  const items = list.getByRole("listitem");
  await expect(items).toHaveText(["Mei (you)", "empty", "empty", "empty"]);
  const boxes = [];
  for (let i = 0; i < 4; i++) {
    const item = items.nth(i);
    const b = await box(item);
    boxes.push(b);
    const [r, g, bl] = rgb(await css(item, "background-color"));
    expect(Math.min(r, g, bl)).toBeGreaterThanOrEqual(200);
    expect(g).toBeGreaterThanOrEqual(r);
    expect(g).toBeGreaterThanOrEqual(bl);
    expect(await css(item, "background-color")).not.toBe(PAPER);
    expect(Number(await css(item, "font-weight"))).toBeGreaterThanOrEqual(600);
    const label = sheet.getByText("Seat " + (i + 1), { exact: true });
    const l = await box(label);
    expect(parseFloat(await css(label, "font-size"))).toBeLessThan(parseFloat(await css(item, "font-size")));
    // The label sits in the seat's box, above who sits there.
    expect(l.x).toBeGreaterThanOrEqual(b.x);
    expect(l.x + l.width).toBeLessThanOrEqual(b.x + b.width);
    expect(l.y).toBeGreaterThanOrEqual(b.y);
    const words = await item.evaluate((el) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect().y;
    });
    expect(l.y + l.height).toBeLessThanOrEqual(words + 1);
  }
  // Two columns: seats 1 and 2 side by side, 3 and 4 below them.
  expect(Math.abs(boxes[0].y - boxes[1].y)).toBeLessThanOrEqual(1);
  expect(Math.abs(boxes[2].y - boxes[3].y)).toBeLessThanOrEqual(1);
  expect(boxes[2].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
  expect(Math.abs(boxes[0].x - boxes[2].x)).toBeLessThanOrEqual(1);
  expect(boxes[1].x).toBeGreaterThan(boxes[0].x + boxes[0].width - 1);
  expect(Math.abs(boxes[0].x - inner.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(boxes[1].x + boxes[1].width - inner.right)).toBeLessThanOrEqual(1);

  // Room voice's controls, then the invite form with a light Invite button the sheet's full width.
  const mute = sheet.getByRole("button", { name: "Mute" });
  await expect(mute).toBeVisible();
  const invite = sheet.getByRole("button", { name: "Invite", exact: true });
  const email = sheet.getByRole("textbox", { name: "Invite by email" });
  const m = await box(mute), e = await box(email), v = await box(invite);
  expect(m.y).toBeGreaterThan(boxes[2].y + boxes[2].height);
  expect(m.y + m.height).toBeLessThan(e.y);
  expect(Math.abs(e.x - inner.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(e.x + e.width - inner.right)).toBeLessThanOrEqual(1);
  expect(Math.abs(v.x - inner.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(v.x + v.width - inner.right)).toBeLessThanOrEqual(1);
  expect(v.y).toBeGreaterThan(e.y + e.height);
  expect(await css(invite, "background-color")).not.toBe(GOLD);
  expect(isLight(await css(invite, "background-color"))).toBe(true);
  const label = email.locator("xpath=..");
  expect(parseFloat(await css(label, "font-size"))).toBeLessThanOrEqual(14);
  expect(Number(await css(label, "font-weight"))).toBeGreaterThanOrEqual(600);

  // The buttons that fill an empty seat, side by side, then Start match in gold, as wide as its text.
  const ai = await box(sheet.getByRole("button", { name: "Add AI player" }));
  const bot = await box(sheet.getByRole("button", { name: "Add bot" }));
  expect(Math.abs(ai.y - bot.y)).toBeLessThanOrEqual(1);
  expect(bot.x).toBeGreaterThan(ai.x + ai.width);
  expect(ai.y).toBeGreaterThan(v.y + v.height);
  const start = sheet.getByRole("button", { name: "Start match" });
  const st = await box(start);
  expect(st.y).toBeGreaterThan(ai.y + ai.height);
  expect(await css(start, "background-color")).toBe(GOLD);
  expect(st.width).toBeLessThan((inner.right - inner.left) / 2);
  expect(st.width).toBeGreaterThan(await start.evaluate((el) => el.scrollWidth - 1) - 1);

  // The invited person, who hasn't joined yet, sees Join in gold.
  await signInOnPage(page, lan);
  await page.goto("/tables/" + tableId);
  await sheetChecks(page, "Private table");
  const join = page.locator(".sheet").getByRole("button", { name: "Join" });
  expect(await css(join, "background-color")).toBe(GOLD);
  expect(isDark(await css(join, "color"))).toBe(true);
});
