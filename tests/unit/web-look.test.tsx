// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within, act } from "@testing-library/react";
import { App } from "../../src/web/App.js";
import { setAuth } from "../../src/web/lib/auth.js";
import { LangProvider } from "../../src/web/lang.js";

function show(path: string) {
  window.history.pushState({}, "", path);
  return render(
    <LangProvider>
      <App />
    </LangProvider>,
  );
}

const settle = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
  });

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ email: true, turnstileSiteKey: null }))));
  vi.stubGlobal("WebSocket", class { close() {} });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const PAGES = ["/", "/about", "/signup", "/signin", "/forgot-password", "/tables/t1", "/play/t1?token=s1"];

describe("the nav bar (R75)", () => {
  for (const path of PAGES) {
    it("starts the page " + path + " with the brand, the link About and the language button, and nothing else", async () => {
      const { container } = show(path);
      await settle();
      const bar = container.firstElementChild as HTMLElement;
      expect(bar.tagName).toBe("HEADER");
      expect(screen.getByRole("banner")).toBe(bar);
      const links = within(bar).getAllByRole("link");
      expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
        ["Guandan", "/"],
        ["About", "/about"],
      ].map(([text, href]) => [expect.stringContaining(text), href]));
      expect(within(bar).getByRole("link", { name: "Guandan" })).toBe(links[0]);
      // The brand's square holds a gold club, which screen readers skip.
      const mark = links[0].querySelector(".brand-mark")!;
      expect(mark.textContent).toBe("♣");
      expect(mark.getAttribute("aria-hidden")).toBe("true");
      expect(within(bar).getAllByRole("button").map((b) => b.textContent)).toEqual(["中文"]);
      expect(bar.querySelectorAll("a, button, input, select, [role]").length).toBe(3);
      // The link About is the bar's alone.
      expect(screen.getAllByRole("link", { name: "About" })).toHaveLength(1);
    });
  }

  it("reads 掼蛋 and 关于 in Chinese", async () => {
    const { container } = show("/about");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    const bar = container.firstElementChild as HTMLElement;
    expect(within(bar).getByRole("link", { name: "掼蛋" }).getAttribute("href")).toBe("/");
    expect(within(bar).getByRole("link", { name: "关于" }).getAttribute("href")).toBe("/about");
    expect(within(bar).getByRole("button", { name: "English" })).toBeTruthy();
  });
});

describe("the home page's panel (R75)", () => {
  it("signed out: the heading, 掼 蛋 below it, the sentence, then Sign in and Sign up; the cards are decoration", async () => {
    const { container } = show("/");
    await settle();
    const panel = container.querySelector(".hero") as HTMLElement;
    expect(panel.parentElement!.tagName).toBe("MAIN");
    const text = panel.querySelector(".hero-text") as HTMLElement;
    const parts = Array.from(text.children);
    expect(parts[0].tagName).toBe("H1");
    expect(parts[0].textContent).toBe("Guandan");
    expect(parts[1].textContent).toBe("掼 蛋");
    expect(parts[2].textContent).toBe("A partnership card game. Play from two to ace with three bots at your table.");
    const column = parts[3] as HTMLElement;
    expect(column.className).toContain("hero-controls");
    const links = within(column).getAllByRole("link");
    expect(links.map((a) => [a.textContent, a.getAttribute("href"), a.className])).toEqual([
      ["Sign in", "/signin", "button-gold"],
      ["Sign up", "/signup", "underlined"],
    ]);
    const cards = panel.querySelector(".hero-cards") as HTMLElement;
    expect(cards.getAttribute("aria-hidden")).toBe("true");
    expect(Array.from(cards.querySelectorAll(".hero-card")).map((c) => c.textContent!.slice(0, 2))).toEqual(["K♠", "2♥", "A♣"]);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Guandan");

    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(parts[0].textContent).toBe("掼蛋");
    expect(text.children[1].textContent).toBe("Guandan");
    expect(text.children[2].textContent).toBe("四人两队的升级牌局。与三位机器人同桌，从2一路打到A。");
  });

  it("signed in: Start a table with three bots, Room voice, then Create private table; the invitations below the panel", async () => {
    setAuth({ token: "tok", userId: "u1" });
    vi.stubGlobal("fetch", vi.fn(async (path: string) => {
      if (path === "/api/users/u1") return new Response(JSON.stringify({ userId: "u1", displayName: "Mei", rating: 1500 }));
      return new Response("[]");
    }));
    const { container } = show("/");
    await settle();
    const column = container.querySelector(".hero .hero-controls") as HTMLElement;
    const controls = Array.from(column.querySelectorAll("button, input"));
    expect(controls.map((c) => c.textContent || c.getAttribute("type"))).toEqual([
      "Start a table with three bots",
      "checkbox",
      "Create private table",
    ]);
    expect(controls[0].className).toContain("button-gold");
    expect(controls[2].className).toContain("button-outline");
    // The checkbox's box comes just before its label.
    const label = controls[1].closest("label")!;
    expect(label.firstElementChild).toBe(controls[1]);
    expect(label.textContent).toBe("Room voice");

    const invitations = container.querySelector(".invitations") as HTMLElement;
    expect(invitations.closest(".hero")).toBeNull();
    expect(invitations.previousElementSibling).toBe(container.querySelector(".hero"));
    expect(within(invitations).getByRole("heading", { level: 2 }).textContent).toBe("Invitations");
    const none = within(invitations).getByText("No invitations yet.");
    expect(none.closest("li")).toBeNull();
    expect(none.closest("ul")).toBeNull();
  });
});

describe("the page /about (R75)", () => {
  it("is one column: the heading About Guandan, then three sections that each start with their heading", async () => {
    const { container } = show("/about");
    const main = container.querySelector("main")!;
    expect(main.className).toBe("page-about");
    expect(main.firstElementChild!.tagName).toBe("H1");
    expect(main.firstElementChild!.textContent).toBe("About Guandan");
    const sections = Array.from(main.children).filter((el) => el.tagName === "SECTION");
    expect(sections.map((el) => [el.firstElementChild!.tagName, el.firstElementChild!.textContent])).toEqual([
      ["H2", "What is Guandan"],
      ["H2", "How to play"],
      ["H2", "The rules"],
    ]);
  });
});

describe("the sheets of the sign-up, sign-in and password reset pages (R76)", () => {
  const cases: [string, string, string, string[], string, string[]][] = [
    ["/signup", "Sign up", "注册", ["Email", "Password", "Display name"], "Sign up", ["Sign in", "Forgot password?"]],
    ["/signin", "Sign in", "登录", ["Email", "Password"], "Sign in", ["Sign up", "Forgot password?"]],
    ["/forgot-password", "Reset password", "重置密码", ["Email"], "Send code", ["Sign in", "Sign up"]],
  ];
  for (const [path, heading, zh, fields, button, links] of cases) {
    it(path + ": the heading first, labels above their boxes, the gold button, then the links in one row", async () => {
      const { container } = show(path);
      await settle();
      const main = container.querySelector("main")!;
      expect(main.children).toHaveLength(1);
      const sheet = main.firstElementChild as HTMLElement;
      expect(sheet.className).toBe("sheet");
      expect(sheet.firstElementChild!.tagName).toBe("H1");
      expect(sheet.firstElementChild!.textContent).toBe(heading);
      const form = sheet.querySelector("form")!;
      expect(within(form).getAllByRole("textbox").map((box) => {
        const label = box.closest("label")!;
        expect(label.firstChild!.nodeType).toBe(3);
        return label.firstChild!.textContent;
      })).toEqual(fields);
      const submit = within(form).getByRole("button", { name: button });
      expect(submit.className).toBe("button-gold");
      expect(form.lastElementChild).toBe(submit);
      const row = sheet.querySelector(".form-links")!;
      expect(row.previousElementSibling).toBe(form);
      expect(within(row as HTMLElement).getAllByRole("link").map((a) => a.textContent)).toEqual(links);
      expect(row.textContent).toBe(links.join(""));
      fireEvent.click(screen.getByRole("button", { name: "中文" }));
      expect(sheet.firstElementChild!.textContent).toBe(zh);
    });
  }

  it("with Turnstile, its widget sits just above the main button", async () => {
    window.turnstile = { render: () => "w1", remove: () => {} };
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ email: true, turnstileSiteKey: "site" }))));
    for (const [path, button] of [["/signup", "Sign up"], ["/signin", "Sign in"], ["/forgot-password", "Send code"]]) {
      show(path);
      await settle();
      const submit = screen.getByRole("button", { name: button });
      expect(submit.previousElementSibling!.className).toBe("turnstile");
      cleanup();
    }
    delete window.turnstile;
  });

  it("a refusal shows in the sheet, below the form", async () => {
    vi.stubGlobal("fetch", vi.fn(async (path: string) =>
      path === "/api/config"
        ? new Response(JSON.stringify({ email: false, turnstileSiteKey: null }))
        : new Response(JSON.stringify({ error: "unauthorized" }), { status: 401 }),
    ));
    const { container } = show("/signin");
    await settle();
    const sheet = container.querySelector(".sheet") as HTMLElement;
    // Without an email provider the only link is Sign up.
    expect(within(sheet.querySelector(".form-links") as HTMLElement).getAllByRole("link").map((a) => a.textContent)).toEqual(["Sign up"]);
    fireEvent.change(screen.getByRole("textbox", { name: "Email" }), { target: { value: "a@example.com" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Password" }), { target: { value: "password-1" } });
    await act(async () => fireEvent.submit(sheet.querySelector("form")!));
    await settle();
    const alert = within(sheet).getByRole("alert");
    expect(alert.className).toBe("error");
    expect(alert.previousElementSibling).toBe(sheet.querySelector("form"));
  });
});

describe("the private table's sheet (R76)", () => {
  const seats = [
    { kind: "user", userId: "u1", name: "Mei" },
    { kind: "empty", userId: null, name: null },
    { kind: "model", userId: null, name: null },
    { kind: "bot", userId: null, name: null },
  ];
  function serve(you: object, roomVoice = false) {
    setAuth({ token: "tok", userId: "u1" });
    const view = { tableId: "t1", private: true, started: false, roomVoice, seats, you };
    vi.stubGlobal("fetch", vi.fn(async (path: string) =>
      path === "/api/tables/t1"
        ? new Response(JSON.stringify(view))
        : new Response(JSON.stringify({ email: false, turnstileSiteKey: null })),
    ));
  }

  it("the creator sees the heading, the seats as boxes, the invite form, the buttons that fill a seat, then Start match", async () => {
    serve({ seat: 0, seatToken: "s0", creator: true, invited: false });
    const { container } = show("/tables/t1");
    await settle();
    const sheet = container.querySelector("main > .sheet") as HTMLElement;
    const parts = Array.from(sheet.children);
    expect(parts[0].tagName).toBe("H1");
    expect(parts[0].textContent).toBe("Private table");
    const list = within(sheet).getByRole("list", { name: "seats" });
    expect(parts[1]).toBe(list);
    expect(list.className).toBe("seat-grid");
    const items = within(list).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual(["Mei (you)", "empty", "AI player", "bot"]);
    // "Seat 1" to "Seat 4" sit in each box, above who sits there.
    expect(items.map((li) => li.previousElementSibling!.textContent)).toEqual(["Seat 1", "Seat 2", "Seat 3", "Seat 4"]);
    expect(items.map((li) => li.parentElement!.className)).toEqual(Array(4).fill("seat-cell"));

    const form = parts[2] as HTMLElement;
    expect(form.tagName).toBe("FORM");
    const box = within(form).getByRole("textbox", { name: "Invite by email" });
    expect(box.closest("label")!.firstChild!.textContent).toBe("Invite by email");
    const invite = within(form).getByRole("button", { name: "Invite" });
    expect(invite.className).toBe("button-light");
    expect(form.lastElementChild).toBe(invite);
    const fill = parts[3] as HTMLElement;
    expect(fill.className).toBe("fill-buttons");
    expect(within(fill).getAllByRole("button").map((b) => [b.textContent, b.className])).toEqual([
      ["Add AI player", "button-light"],
      ["Add bot", "button-light"],
    ]);
    const start = within(parts[4] as HTMLElement).getByRole("button", { name: "Start match" });
    expect(start.className).toBe("button-gold");

    fireEvent.click(screen.getByRole("button", { name: "中文" }));
    expect(parts[0].textContent).toBe("私人牌桌");
    expect(items.map((li) => li.previousElementSibling!.textContent)).toEqual(["1号座位", "2号座位", "3号座位", "4号座位"]);
  });

  it("room voice's controls sit between the seats and the invite form", async () => {
    serve({ seat: 0, seatToken: "s0", creator: true, invited: false }, true);
    const { container } = show("/tables/t1");
    await settle();
    const sheet = container.querySelector(".sheet") as HTMLElement;
    const list = within(sheet).getByRole("list", { name: "seats" });
    expect(list.nextElementSibling!.className).toBe("voice-bar");
    expect(list.nextElementSibling!.nextElementSibling!.tagName).toBe("FORM");
  });

  it("an invited person who hasn't joined sees Join in gold", async () => {
    serve({ seat: null, seatToken: null, creator: false, invited: true });
    const { container } = show("/tables/t1");
    await settle();
    const sheet = container.querySelector(".sheet") as HTMLElement;
    expect(within(sheet).getByRole("button", { name: "Join" }).className).toBe("button-gold");
    expect(within(sheet).queryByRole("textbox")).toBeNull();
  });

  it("a signed-out visitor sees the sheet too, with a link to sign in", async () => {
    const { container } = show("/tables/t1");
    await settle();
    const sheet = container.querySelector("main > .sheet") as HTMLElement;
    expect(sheet.firstElementChild!.textContent).toBe("Private table");
    expect(within(sheet).getByRole("link", { name: "Sign in" }).getAttribute("href")).toBe("/signin?next=%2Ftables%2Ft1");
  });
});
