import { useEffect, useState, type ReactNode } from "react";
import { useLang } from "./lang.js";
import { t, type Key } from "./lib/i18n.js";
import { api, clearAuth, getAuth } from "./lib/auth.js";
import { errorKey } from "./lib/errors.js";
import { nav } from "./lib/nav.js";
import { voice } from "./lib/voice.js";
import { MicAlert, micProblemKey } from "./VoiceControls.js";

interface Invitation {
  tableId: string;
  creatorId: string;
  creatorName: string;
}

/** R44: the list of invitations is asked for again this often. */
export const INVITATIONS_POLL_MS = 5000;

const HERO_CARDS = [
  { rank: "K", suit: "♠", red: false },
  { rank: "2", suit: "♥", red: true },
  { rank: "A", suit: "♣", red: false },
];

/**
 * The felt-green panel of the home page (R75): the heading, its other-language line, the sentence and the page's
 * controls on the left, and three fanned cards on the right, which screen readers skip.
 */
function Hero({ controls, children }: { controls: ReactNode; children?: ReactNode }) {
  const { lang } = useLang();
  return (
    <section className="hero">
      <div className="hero-cards" aria-hidden="true">
        {HERO_CARDS.map((c) => (
          <div key={c.rank} className={"hero-card" + (c.red ? " red" : "")}>
            <span className="hero-corner">
              {c.rank}
              <br />
              {c.suit}
            </span>
            <span className="hero-pip">{c.suit}</span>
            <span className="hero-corner end">
              {c.rank}
              <br />
              {c.suit}
            </span>
          </div>
        ))}
      </div>
      <div className="hero-text">
        <h1>{t(lang, "title")}</h1>
        <p className="hero-sub">{t(lang, "titleOther")}</p>
        <p className="hero-tagline">{t(lang, "tagline")}</p>
        {controls}
        {children}
      </div>
    </section>
  );
}

function SignedOut() {
  const { lang } = useLang();
  return (
    <main className="page-home">
      <Hero
        controls={
          <div className="hero-controls signed-out">
            <a className="button-gold" href="/signin">
              {t(lang, "signIn")}
            </a>
            <a className="underlined" href="/signup">
              {t(lang, "signUp")}
            </a>
          </div>
        }
      />
    </main>
  );
}

/** The home page (R20, R31, R44): signed out, links to sign in and up; signed in, tables and invitations. */
export function Home() {
  const { lang } = useLang();
  const [auth, setAuthState] = useState(getAuth);
  const [me, setMe] = useState<{ displayName: string; rating: number } | null>(null);
  const [invitations, setInvitations] = useState<Invitation[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Key | null>(null);
  const [roomVoice, setRoomVoice] = useState(true);
  const [micProblem, setMicProblem] = useState<Key | null>(null);

  useEffect(() => {
    if (!auth) return;
    let live = true;
    const signedOut = () => live && setAuthState(null);
    api("GET", "/api/users/" + encodeURIComponent(auth.userId)).then((r) => {
      if (r.status === 401) signedOut();
      else if (r.status === 200 && live) setMe(r.data);
    });
    const load = () =>
      api("GET", "/api/invitations").then((r) => {
        if (r.status === 401) signedOut();
        else if (r.status === 200 && live) setInvitations(r.data);
      });
    void load();
    const id = setInterval(load, INVITATIONS_POLL_MS);
    return () => {
      live = false;
      clearInterval(id);
    };
  }, [auth]);

  if (!auth) return <SignedOut />;

  type Created = { tableId: string; seatToken: string };
  async function start(path: string, body: unknown, to: (data: Created) => string, created?: (data: Created) => void) {
    setBusy(true);
    setError(null);
    const r = await api("POST", path, body);
    if (r.status === 201) {
      created?.(r.data);
      return nav.go(to(r.data));
    }
    voice.release();
    if (r.status === 401) return setAuthState(null);
    setError(r.status === 0 ? "startFailed" : errorKey(r) === "errGeneric" ? "startFailed" : errorKey(r));
    setBusy(false);
  }

  const playUrl = (d: { tableId: string; seatToken: string }) =>
    "/play/" + encodeURIComponent(d.tableId) + "?token=" + encodeURIComponent(d.seatToken);
  const lobbyUrl = (d: { tableId: string }) => "/tables/" + encodeURIComponent(d.tableId);

  /** R55: with room voice, the microphone first; a refusal makes no table. */
  async function createPrivate() {
    setMicProblem(null);
    if (roomVoice) {
      const mic = await voice.prepare();
      if (mic !== "ok") return setMicProblem(micProblemKey(mic));
    }
    await start("/api/tables", { private: true, roomVoice }, lobbyUrl, (d) => {
      if (roomVoice) void voice.attach(d.tableId, d.seatToken, { fresh: true });
    });
  }

  function signOut() {
    clearAuth();
    setAuthState(null);
  }

  return (
    <main className="page-home">
      <Hero
        controls={
          <div className="hero-controls">
            <button type="button" className="button-gold" disabled={busy} onClick={() => start("/api/bot-tables", {}, playUrl)}>
              {t(lang, "startTable")}
            </button>
            <label className="check">
              <input type="checkbox" checked={roomVoice} onChange={(e) => setRoomVoice(e.target.checked)} />
              {t(lang, "roomVoice")}
            </label>
            <button type="button" className="button-outline" disabled={busy} onClick={createPrivate}>
              {t(lang, "createPrivate")}
            </button>
          </div>
        }
      >
        {micProblem && <MicAlert problem={micProblem} />}
        {busy && <p>{t(lang, "starting")}</p>}
        {error && <p className="error">{t(lang, error)}</p>}
        <p className="hero-account">
          {me && (
            <>
              {t(lang, "signedInAs")} <strong>{me.displayName}</strong> · {t(lang, "rating")} {me.rating} ·{" "}
            </>
          )}
          <button type="button" className="link-button" onClick={signOut}>
            {t(lang, "signOut")}
          </button>
        </p>
      </Hero>
      <section className="invitations">
        <h2 id="invitations-heading">{t(lang, "invitations")}</h2>
        <ul aria-label={t(lang, "invitations")}>
          {(invitations ?? []).map((i) => (
            <li key={i.tableId}>
              <a href={lobbyUrl(i)}>
                {t(lang, "invitedBy")}: {i.creatorName}
              </a>
            </li>
          ))}
        </ul>
        {invitations && invitations.length === 0 && <p className="note">{t(lang, "noInvitations")}</p>}
      </section>
    </main>
  );
}
