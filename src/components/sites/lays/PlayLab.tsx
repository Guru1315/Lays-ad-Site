"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { castFlavorVote, getFlavorVotes, type FlavorVoteResult } from "@/lib/crunchLabApi";
import { FLAVORS } from "./flavors";
import { crunch } from "./sound";
import { getVoterToken, readEngagement, updateEngagement } from "./engagement";
import { useLays } from "./store";

type CustomBag = { name: string; color: string; base: string };
type Mood = "classic" | "tangy" | "sweet" | "bold";

const QUIZ_FLAVOR: Record<string, number> = {
  "mild-classic": 0,
  "mild-tangy": 1,
  "mild-sweet": 7,
  "bold-classic": 2,
  "bold-tangy": 3,
  "bold-sweet": 7,
  "fire-classic": 4,
  "fire-tangy": 4,
  "fire-sweet": 8,
};
const CUSTOM_KEY = "crunch-lab:custom-bags:v1";

export function PlayLab() {
  const { addToBox, toast, setActive } = useLays();
  const [heat, setHeat] = useState<"mild" | "bold" | "fire">("bold");
  const [mood, setMood] = useState<Mood>("classic");
  const [quizResult, setQuizResult] = useState<number | null>(null);
  const [bag, setBag] = useState<CustomBag>({ name: "MY CRUNCH", color: "#7b3fa8", base: "all-dressed" });
  const [savedBags, setSavedBags] = useState<CustomBag[]>([]);
  const [votes, setVotes] = useState<FlavorVoteResult | null>(null);
  const [voteLoading, setVoteLoading] = useState(true);
  const [voting, setVoting] = useState(false);
  const [voterToken, setVoterToken] = useState("");
  const [playing, setPlaying] = useState(false);
  const [seconds, setSeconds] = useState(15);
  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);
  const [best, setBest] = useState(0);
  const [chip, setChip] = useState(0);
  const [chipX, setChipX] = useState(38);
  const baseFlavor = useMemo(() => FLAVORS.find((f) => f.id === bag.base) ?? FLAVORS[0]!, [bag.base]);

  useEffect(() => {
    const token = getVoterToken();
    setVoterToken(token);
    setBest(readEngagement().bestCrunchRun);
    try {
      setSavedBags(JSON.parse(window.localStorage.getItem(CUSTOM_KEY) ?? "[]") as CustomBag[]);
    } catch {
      setSavedBags([]);
    }
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("bag");
    const matchId = params.get("match");
    const matchIndex = FLAVORS.findIndex((flavor) => flavor.id === matchId);
    if (matchIndex >= 0) setQuizResult(matchIndex);
    if (shared) {
      try {
        const parsed = JSON.parse(shared) as Partial<CustomBag>;
        const base = FLAVORS.some((f) => f.id === parsed.base) ? parsed.base! : "all-dressed";
        const color = typeof parsed.color === "string" && /^#[0-9a-f]{6}$/i.test(parsed.color) ? parsed.color : "#7b3fa8";
        const name = typeof parsed.name === "string" ? parsed.name.slice(0, 22) : "MY CRUNCH";
        setBag({ name, color, base });
      } catch {
        /* Ignore malformed shared bag links. */
      }
    }
    const ctrl = new AbortController();
    getFlavorVotes(token, ctrl.signal).then((res) => {
      if (ctrl.signal.aborted) return;
      if (res.ok) setVotes(res.data);
      setVoteLoading(false);
    });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setSeconds((n) => {
        if (n <= 1) {
          window.clearInterval(id);
          setPlaying(false);
          setBest((old) => {
            const next = Math.max(old, scoreRef.current);
            updateEngagement({ bestCrunchRun: next });
            return next;
          });
          return 0;
        }
        return n - 1;
      });
      setChip((n) => n + 1);
      setChipX(6 + Math.floor(Math.random() * 78));
    }, 1000);
    return () => window.clearInterval(id);
  }, [playing]);

  function getPick() {
    const result = QUIZ_FLAVOR[`${heat}-${mood}`] ?? 0;
    setQuizResult(result);
    updateEngagement({ quizCompletions: readEngagement().quizCompletions + 1 });
    setActive(result);
  }

  async function shareMatch() {
    if (quizResult === null) return;
    const flavor = FLAVORS[quizResult]!;
    const url = new URL(window.location.href);
    url.searchParams.delete("bag");
    url.searchParams.set("match", flavor.id);
    url.hash = "play-lab";
    const shareData = {
      title: `My Crunch Lab match: ${flavor.name}`,
      text: `My Flavor Finder match is ${flavor.name}. Find your crunch match!`,
      url: url.toString(),
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(shareData);
        toast("Flavor match shared!");
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(url.toString());
      toast("Flavor match link copied.");
    } catch {
      toast("Sharing isn't available here. Copy the link from your address bar.");
    }
  }

  function saveBag() {
    const custom = { name: bag.name.trim().slice(0, 22) || "MY CRUNCH", color: bag.color, base: bag.base };
    try {
      const saved = JSON.parse(window.localStorage.getItem(CUSTOM_KEY) ?? "[]") as CustomBag[];
      const next = [custom, ...saved].slice(0, 8);
      window.localStorage.setItem(CUSTOM_KEY, JSON.stringify(next));
      setSavedBags(next);
    } catch {
      toast("This browser couldn't save the bag on this device.");
      return;
    }
    updateEngagement({ customBagsSaved: readEngagement().customBagsSaved + 1 });
    toast("Custom bag saved on this device.");
  }

  async function shareBag() {
    const url = new URL(window.location.href);
    url.searchParams.set("bag", JSON.stringify({ ...bag, name: bag.name.trim().slice(0, 22) || "MY CRUNCH" }));
    url.hash = "play-lab";
    try {
      await navigator.clipboard.writeText(url.toString());
      toast("Share link copied.");
    } catch {
      toast("Clipboard unavailable. Copy the link from your address bar.");
    }
  }

  const vote = useCallback(async (flavorId: string) => {
    if (!voterToken || voting) return;
    setVoting(true);
    const res = await castFlavorVote(flavorId, voterToken);
    setVoting(false);
    if (!res.ok) {
      toast(res.error.message);
      return;
    }
    setVotes(res.data);
    updateEngagement({ votesCast: readEngagement().votesCast + 1 });
    toast("Vote saved. Thanks for weighing in!");
  }, [voterToken, voting, toast]);

  const catchChip = () => {
    if (!playing) return;
    scoreRef.current += 1;
    setScore(scoreRef.current);
    setChip((n) => n + 1);
    setChipX(6 + Math.floor(Math.random() * 78));
    crunch(0.6);
  };

  const startGame = () => {
    scoreRef.current = 0;
    setScore(0);
    setSeconds(15);
    setPlaying(true);
    setChip((n) => n + 1);
    setChipX(6 + Math.floor(Math.random() * 78));
  };

  return (
    <section id="play-lab" className="playlab" data-nav="play-lab" data-theme-section="play-lab">
      <div className="playlab-head">
        <div>
          <p className="kicker mono">THE CRUNCH LAB — YOUR TURN</p>
          <h2 className="playlab-title display-x"><span>MAKE A LITTLE</span><span>CRUNCH HISTORY</span></h2>
        </div>
        <p className="playlab-intro">Find your flavor, build a bag, cast a vote and chase the crunch.</p>
      </div>

      <div className="playlab-grid">
        <article className="lab-card lab-quiz">
          <p className="lab-kicker mono">01 / FLAVOR FINDER</p>
          <h3>What sounds good?</h3>
          <p className="lab-copy">Pick a heat level and a flavor mood. We’ll find your crunch match.</p>
          <fieldset className="lab-choice-group">
            <legend>Heat level</legend>
            {(["mild", "bold", "fire"] as const).map((item) => (
              <button key={item} type="button" className={heat === item ? "is-selected" : ""} aria-pressed={heat === item} onClick={() => setHeat(item)}>
                {item === "fire" ? "Bring the heat" : item === "bold" ? "A little kick" : "Keep it mellow"}
              </button>
            ))}
          </fieldset>
          <fieldset className="lab-choice-group">
            <legend>Flavor mood</legend>
            {(["classic", "tangy", "sweet"] as const).map((item) => (
              <button key={item} type="button" className={mood === item ? "is-selected" : ""} aria-pressed={mood === item} onClick={() => setMood(item)}>
                {item === "classic" ? "Classic" : item === "tangy" ? "Tangy" : "Sweet & smoky"}
              </button>
            ))}
          </fieldset>
          <button type="button" className="lab-primary" onClick={getPick}>Find my flavor →</button>
          {quizResult !== null && (
            <div className="lab-result" aria-live="polite">
              <span className="mono">YOUR MATCH</span>
              <strong>{FLAVORS[quizResult]!.name}</strong>
              <button type="button" className="lab-primary lab-result-add" onClick={() => addToBox(FLAVORS[quizResult]!.id)}>Add to my 3-pack +</button>
              <button type="button" className="lab-secondary" onClick={shareMatch}>Share my match</button>
            </div>
          )}
        </article>

        <article className="lab-card lab-custom">
          <p className="lab-kicker mono">02 / CUSTOM BAG LAB</p>
          <h3>Design your own crunch.</h3>
          <div className="lab-custom-layout">
            <div className="lab-custom-controls">
              <label htmlFor="custom-name">Bag name</label>
              <input id="custom-name" maxLength={22} value={bag.name} onChange={(e) => setBag((b) => ({ ...b, name: e.target.value }))} />
              <label htmlFor="custom-base">Flavor base</label>
              <select id="custom-base" value={bag.base} onChange={(e) => {
                const flavor = FLAVORS.find((f) => f.id === e.target.value);
                if (flavor) setBag((b) => ({ ...b, base: flavor.id, color: flavor.color }));
              }}>
                {FLAVORS.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select>
              <label htmlFor="custom-color">Bag color</label>
              <div className="lab-color-row"><input id="custom-color" type="color" value={bag.color} onChange={(e) => setBag((b) => ({ ...b, color: e.target.value }))} /><span className="mono">{bag.color.toUpperCase()}</span></div>
              <div className="lab-actions">
                <button type="button" className="lab-primary" onClick={saveBag}>Save design</button>
                <button type="button" className="lab-secondary" onClick={shareBag}>Share link</button>
              </div>
            </div>
            <div className="lab-preview-wrap" role="img" aria-label={`3D preview of ${bag.name || "custom bag"}`}>
              <div className="lab-bag-shadow" />
              <div className="lab-bag" style={{ ["--bag-color" as string]: bag.color, ["--bag-accent" as string]: baseFlavor.glow }}>
                <div className="lab-bag-seal" />
                <div className="lab-bag-logo">Lay&apos;s</div>
                <div className="lab-bag-name">{bag.name.trim() || "YOUR CRUNCH"}</div>
                <div className="lab-bag-flavor">{baseFlavor.name}</div>
                <div className="lab-bag-chip" aria-hidden="true">✦</div>
                <div className="lab-bag-seal bottom" />
              </div>
              <span className="mono lab-preview-caption">TURN YOUR IDEA INTO A BAG</span>
            </div>
          </div>
          {savedBags.length > 0 && <div className="lab-saved-bags" aria-label="Saved bag designs">
            <span className="lab-muted mono">PICK UP A SAVED DESIGN</span>
            <div>{savedBags.map((saved, i) => <button key={`${saved.name}-${saved.base}-${i}`} type="button" onClick={() => setBag(saved)}><i style={{ background: saved.color }} />{saved.name || "MY CRUNCH"}</button>)}</div>
          </div>}
        </article>

        <article className="lab-card lab-vote">
          <p className="lab-kicker mono">03 / FLAVOR VOTE</p>
          <h3>What should crunch next?</h3>
          <p className="lab-copy">One vote per browser. Results update as the community weighs in.</p>
          {voteLoading ? <p className="lab-muted" role="status">Loading the vote board…</p> : votes ? (
            <div className="lab-vote-list">
              {FLAVORS.slice(0, 5).map((f) => {
                const count = votes.votes.find((v) => v.flavorId === f.id)?.count ?? 0;
                const percent = votes.total ? Math.round((count / votes.total) * 100) : 0;
                return (
                  <div className="lab-vote-row" key={f.id}>
                    <button type="button" onClick={() => vote(f.id)} disabled={voting || !voterToken} aria-pressed={votes.myVote === f.id}>{f.name}<span>{votes.myVote === f.id ? "✓ Your vote" : "Vote"}</span></button>
                    <div className="lab-vote-track" aria-label={`${percent}%`}><i style={{ width: `${percent}%`, ["--vote-color" as string]: f.color }} /></div>
                    <small>{count} · {percent}%</small>
                  </div>
                );
              })}
              <p className="lab-muted mono">{votes.total} COMMUNITY VOTES</p>
            </div>
          ) : <p className="lab-muted" role="status">The vote board is taking a breather. Try again in a moment.</p>}
        </article>

        <article className="lab-card lab-game">
          <p className="lab-kicker mono">04 / CRUNCH RUN</p>
          <h3>Catch the falling crunch.</h3>
          <p className="lab-copy">Catch as many chips as you can in 15 seconds. Sound stays off until you turn it on.</p>
          <div className={`lab-game-stage ${playing ? "is-playing" : ""}`}>
            {playing ? <button key={chip} type="button" className="lab-falling-chip" style={{ ["--chip-x" as string]: `${chipX}%` }} onClick={catchChip} aria-label="Catch the falling chip">✦</button> : <span className="lab-game-spark" aria-hidden="true">✦</span>}
            <div className="lab-game-stats"><span><b>{score}</b> CRUNCHES</span><span><b>{seconds}</b> SEC</span></div>
          </div>
          <div className="lab-actions"><button type="button" className="lab-primary" onClick={startGame} disabled={playing}>{seconds === 0 ? "Run it back ↻" : playing ? "Round in progress…" : "Start crunch run →"}</button><span className="lab-muted mono">BEST {best}</span></div>
          {seconds === 0 && <p className="lab-result-note" role="status">{score >= 10 ? "CRUNCH MASTER — new badge unlocked!" : "Nice run. Try for 10 to unlock Crunch Master."}</p>}
        </article>
      </div>
      <p className="lab-footnote mono">SAVED DESIGNS AND BADGES STAY ON THIS DEVICE · VOTES ARE STORED BY THE CRUNCH LAB API</p>
    </section>
  );
}

