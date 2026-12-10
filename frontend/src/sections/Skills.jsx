import { useEffect, useRef, useState } from "react";
import { createSkillsScene } from "./skillsScene";
import { SKILL_GROUPS } from "./skillsData";
import "../styles/Skills.css";

const TICKER = [
  ...SKILL_GROUPS.flatMap((g) => g.skills.map((s) => s.name.toUpperCase())),
  "CURRENTLY LEARNING: NEXT.JS",
  "OPEN TO FREELANCE",
];

export default function Skills() {
  const stageRef = useRef(null);
  const sceneRef = useRef(null);
  const cardRef = useRef(null);
  const coordL = useRef(null);
  const coordR = useRef(null);
  const [hover, setHover] = useState(null);
  const [filter, setFilter] = useState(null);

  // build / tear down the WebGL scene
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const scene = createSkillsScene(stage, {
      groups: SKILL_GROUPS,
      onHover: setHover,
      onCoords: (x, y) => {
        if (coordL.current)
          coordL.current.textContent = (-67.463867 + y).toFixed(6);
        if (coordR.current)
          coordR.current.textContent = (-71.985113 + x).toFixed(6);
      },
    });
    sceneRef.current = scene;

    // hover card follows the cursor (no re-render per move)
    const move = (e) => {
      const r = stage.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      const flip = x > r.width - 300;
      if (cardRef.current)
        cardRef.current.style.transform = `translate(${flip ? x - 276 : x + 22}px, ${y + 18}px)`;
    };
    stage.addEventListener("pointermove", move);

    return () => {
      stage.removeEventListener("pointermove", move);
      scene.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setFilter(filter);
  }, [filter]);

  const total = SKILL_GROUPS.reduce((n, g) => n + g.skills.length, 0);
  const s = hover?.skill;
  const g = hover?.group;

  return (
    <section className="skills-page" id="Skill">
      <div className="skills-stage" ref={stageRef} aria-hidden="true" />

      {/* top bar */}
      <div className="skills-top">
        <span className="skills-coord" ref={coordL}>
          -67.463867
        </span>

        <div className="skills-head">
          <p className="skills-kicker">( 04 ) — SKILLS / TOOLKIT</p>
          <h2 className="skills-title">
            {total}+ tools. <span>One stack.</span>
          </h2>
        </div>

        <span className="skills-coord" ref={coordR}>
          -71.985113
        </span>
      </div>

      {/* category filter */}
      <div className="skills-filters" role="toolbar" aria-label="Filter skills">
        <button
          className={!filter ? "active" : ""}
          onClick={() => setFilter(null)}
        >
          ALL
        </button>
        {SKILL_GROUPS.map((grp) => (
          <button
            key={grp.id}
            className={filter === grp.id ? "active" : ""}
            style={{ "--chip": grp.color }}
            onClick={() => setFilter(filter === grp.id ? null : grp.id)}
          >
            <i />
            {grp.title.toUpperCase()}
          </button>
        ))}
      </div>

      {/* hover card */}
      <div className={`skills-card ${hover ? "show" : ""}`} ref={cardRef}>
        {hover && hover.kind === "title" && (
          <>
            <p className="skills-card-kicker" style={{ color: g.color }}>
              /{String(g.order).padStart(2, "0")} — CATEGORY
            </p>
            <h3>{g.title}</h3>
            <p className="skills-card-note">
              {g.skills.map((k) => k.name).join(" · ")}
            </p>
            <span className="skills-card-hint">CLICK A CHIP TO ISOLATE</span>
          </>
        )}
        {hover && s && (
          <>
            <p className="skills-card-kicker" style={{ color: g.color }}>
              {g.title.toUpperCase()}
              {s.since ? ` · SINCE ${s.since}` : ""}
            </p>
            <h3>{s.name}</h3>
            {s.note && <p className="skills-card-note">{s.note}</p>}
            <div className="skills-card-bar">
              <span
                style={{ width: `${s.level}%`, background: s.color || g.color }}
              />
            </div>
            <div className="skills-card-meta">
              <span>PROFICIENCY</span>
              <span>{s.level}%</span>
            </div>
          </>
        )}
      </div>

      {/* bottom ticker (like the reference) */}
      <div className="skills-ticker" aria-label="Skills list">
        <div className="skills-ticker-track">
          {[0, 1].map((k) => (
            <span key={k} aria-hidden={k === 1}>
              {TICKER.map((t) => (
                <em key={t}>• {t} </em>
              ))}
            </span>
          ))}
        </div>
      </div>

      <p className="skills-hint">DRAG TO EXPLORE · HOVER FOR DETAILS</p>

      {/* plain list for screen readers / SEO */}
      <ul className="skills-sr">
        {SKILL_GROUPS.map((grp) => (
          <li key={grp.id}>
            {grp.title}: {grp.skills.map((k) => k.name).join(", ")}
          </li>
        ))}
      </ul>
    </section>
  );
}
