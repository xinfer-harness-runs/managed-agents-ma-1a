import { LangButton, useLang } from "./lang.js";
import { t } from "./lib/i18n.js";

/** The bar every page starts with (R75): the brand, the link About and the language button, and nothing else. */
export function NavBar() {
  const { lang } = useLang();
  return (
    <header className="navbar">
      <a className="brand" href="/">
        <span className="brand-mark" aria-hidden="true">
          ♣
        </span>
        <span className="brand-name">{t(lang, "title")}</span>
      </a>
      <span className="navbar-end">
        <a className="navbar-about" href="/about">
          {t(lang, "about")}
        </a>
        <LangButton />
      </span>
    </header>
  );
}
