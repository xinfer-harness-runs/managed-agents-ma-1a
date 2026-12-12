// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within, act } from "@testing-library/react";
import { App } from "../../src/web/App.js";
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
