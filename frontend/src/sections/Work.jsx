import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Matter from "matter-js";
import { ArrowUpRight, RotateCcw, Pause, Play } from "lucide-react";
import "../styles/Work.css";

gsap.registerPlugin(ScrollTrigger);

const {
  Engine,
  Runner,
  Bodies,
  Body,
  Composite,
  Events,
  Mouse,
  MouseConstraint,
} = Matter;

/* =========================================================
   CONTENT — edit your projects here
   ========================================================= */

const projects = [
  {
    number: "01",
    name: "LIGHTS.BIO",
    category: "E-COMMERCE / FULL STACK",
    image: "/projects/lights-bio.jpg",
    stack: ["React", "Node.js", "MongoDB", "Razorpay"],
    year: "2026",
    link: "https://lights.bio",
  },
  {
    number: "02",
    name: "BUNDLEOTT",
    category: "OTT PLATFORM",
    image: "/projects/bundleott.jpg",
    stack: ["React", "Node.js", "MongoDB"],
    year: "2026",
    link: "#",
  },
  {
    number: "03",
    name: "FIXHUB",
    category: "WEB APPLICATION",
    image: "/projects/fixhub.jpg",
    stack: ["React", "Express", "MongoDB"],
    year: "2026",
    link: "#",
  },
  {
    number: "04",
    name: "AUTO GADGETE",
    category: "E-COMMERCE",
    image: "/projects/autogadgete.jpg",
    stack: ["React", "Node.js", "Razorpay"],
    year: "2026",
    link: "#",
  },
  {
    number: "05",
    name: "INK CONVENTION",
    category: "BUSINESS WEBSITE",
    image: "/projects/ink-convention.jpg",
    stack: ["React", "Node.js", "MongoDB"],
    year: "2026",
    link: "#",
  },
  {
    number: "06",
    name: "NEO URBAN STORE",
    category: "E-COMMERCE",
    image: "/projects/neo-urban.jpg",
    stack: ["MERN", "Razorpay", "Hostinger"],
    year: "2026",
    link: "#",
  },
];

/* =========================================================
   EXTRA FALLING OBJECTS
   ========================================================= */

const extras = [
  { kind: "pill", label: "React" },
  { kind: "pill", label: "Node.js", dark: true },
  { kind: "circle", label: "06", sub: "PROJECTS" },
  { kind: "pill", label: "MongoDB" },
  { kind: "pill", label: "Express", dark: true },
  { kind: "pill", label: "Razorpay", accent: true },
  { kind: "pill", label: "Full Stack" },
  { kind: "circle", label: "↗", sub: "CLICK A CARD", dark: true },
  { kind: "pill", label: "2024 — 2026", dark: true },
];

/* =========================================================
   MIX CARDS AND EXTRAS
   ========================================================= */

const pileItems = [];

const longest = Math.max(projects.length, extras.length);

for (let i = 0; i < longest; i += 1) {
  if (projects[i]) {
    pileItems.push({
      kind: "card",
      project: projects[i],
    });
  }

  if (extras[i]) {
    pileItems.push(extras[i]);
  }
}

const DROP_GAP_MS = 130;
const FLOOR_GAP = 64;

const rand = (min, max) => min + Math.random() * (max - min);

/* =========================================================
   FALLING PILE
   ========================================================= */

function WorkPile() {
  const stageRef = useRef(null);
  const itemRefs = useRef([]);

  const worldRef = useRef(null);

  const pointerDown = useRef({
    x: 0,
    y: 0,
  });

  const visibleRef = useRef(false);
  const pausedRef = useRef(false);

  // AUDIO REFERENCES
  const soundRef = useRef(null);
  const soundUnlockedRef = useRef(false);
  const lastSoundTimeRef = useRef(0);

  const [paused, setPaused] = useState(false);

  /* =====================================================
     WOODEN BOX FALLING SOUND
     ===================================================== */

  useEffect(() => {
    const audio = new Audio("/wooden_crate_drop.mp3");

    audio.preload = "auto";
    audio.volume = 0.28;

    soundRef.current = audio;

    return () => {
      audio.pause();
      audio.src = "";
      soundRef.current = null;
    };
  }, []);

  // Browser requires a user interaction before playing audio.
  const unlockSound = () => {
    const audio = soundRef.current;

    if (!audio || soundUnlockedRef.current) return;

    audio.muted = true;
    audio.currentTime = 0;

    const promise = audio.play();

    if (promise) {
      promise
        .then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;

          soundUnlockedRef.current = true;
        })
        .catch(() => {
          audio.muted = false;
        });
    }
  };

  // Play a separate instance so overlapping impacts work.
  const playImpactSound = () => {
    if (!soundUnlockedRef.current || !soundRef.current) return;

    const now = performance.now();

    // Avoid too many sounds playing at the same time.
    if (now - lastSoundTimeRef.current < 160) return;

    lastSoundTimeRef.current = now;

    const impactSound = soundRef.current.cloneNode();

    impactSound.volume = 0.28;
    impactSound.currentTime = 0;

    impactSound.play().catch(() => {});
  };

  /* =====================================================
     UPDATE RUNNER
     ===================================================== */

  const updateRunner = () => {
    const world = worldRef.current;

    if (world?.runner) {
      world.runner.enabled = visibleRef.current && !pausedRef.current;
    }
  };

  /* =====================================================
     DESTROY PHYSICS
     ===================================================== */

  const destroy = useCallback(() => {
    const world = worldRef.current;

    if (!world) return;

    world.timers.forEach(clearTimeout);

    if (world.runner) {
      Runner.stop(world.runner);
    }

    world.removeMouse?.();

    Events.off(world.engine);

    Composite.clear(world.engine.world, false);

    Engine.clear(world.engine);

    worldRef.current = null;
  }, []);

  /* =====================================================
     BUILD PHYSICS
     ===================================================== */

  const build = useCallback(() => {
    destroy();

    const stage = stageRef.current;

    if (!stage) return;

    const W = stage.clientWidth;
    const H = stage.clientHeight;

    const floorY = H - FLOOR_GAP;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const canDrag = window.matchMedia("(pointer: fine)").matches;

    const engine = Engine.create({
      enableSleeping: true,
    });

    engine.gravity.y = 1.15;

    /* FLOOR AND WALLS */

    const T = 400;

    const wallOptions = {
      isStatic: true,
      collisionFilter: {
        category: 0x0002,
      },
    };

    Composite.add(engine.world, [
      Bodies.rectangle(W / 2, floorY + T / 2, W + T * 2, T, wallOptions),

      Bodies.rectangle(-T / 2, floorY - H * 1.5, T, H * 4, wallOptions),

      Bodies.rectangle(W + T / 2, floorY - H * 1.5, T, H * 4, wallOptions),
    ]);

    /* CREATE PHYSICS BODIES */

    const elements = itemRefs.current.filter(Boolean);

    let stackY = 0;

    const bodies = elements.map((el) => {
      const w = el.offsetWidth;
      const h = el.offsetHeight;

      const kind = el.dataset.kind;

      const minX = w / 2 + 8;
      const maxX = W - w / 2 - 8;

      const x = maxX > minX ? rand(minX, maxX) : W / 2;

      stackY -= h + 10;

      const y = reduceMotion ? stackY : -h / 2 - rand(20, 160);

      const options = {
        restitution: 0.18,
        friction: 0.5,
        frictionAir: 0.012,

        density: kind === "card" ? 0.0016 : 0.0022,

        chamfer: kind === "pill" ? { radius: h / 2 - 1 } : { radius: 4 },
      };

      const body =
        kind === "circle"
          ? Bodies.circle(x, y, w / 2, options)
          : Bodies.rectangle(x, y, w, h, options);

      Body.setAngle(body, rand(-0.6, 0.6));

      Body.setAngularVelocity(body, rand(-0.06, 0.06));

      body.plugin = {
        el,
        w,
        h,
      };

      el.style.visibility = "hidden";

      return body;
    });

    const live = [];

    /* SYNC DOM WITH PHYSICS */

    const sync = () => {
      for (const body of live) {
        const { el, w, h } = body.plugin;

        if (body.position.y > H + 300) {
          Body.setPosition(body, {
            x: W / 2,
            y: -h,
          });

          Body.setVelocity(body, {
            x: 0,
            y: 0,
          });
        }

        el.style.transform = `
          translate3d(
            ${body.position.x - w / 2}px,
            ${body.position.y - h / 2}px,
            0
          )
          rotate(${body.angle}rad)
        `;
      }
    };

    /* ADD BODY */

    const addBody = (body) => {
      Composite.add(engine.world, body);

      live.push(body);

      body.plugin.el.style.visibility = "visible";
    };

    const world = {
      engine,
      runner: null,
      timers: [],
      removeMouse: null,
    };

    worldRef.current = world;

    /* REDUCED MOTION */

    if (reduceMotion) {
      bodies.forEach(addBody);

      for (let i = 0; i < 600; i += 1) {
        Engine.update(engine, 1000 / 60);
      }

      sync();

      return;
    }

    Events.on(engine, "afterUpdate", sync);

    /* =================================================
       COLLISION SOUND EVENT
       ================================================= */

    Events.on(engine, "collisionStart", (event) => {
      for (const pair of event.pairs) {
        const bodyA = pair.bodyA;
        const bodyB = pair.bodyB;

        // Only play sound for collisions involving
        // one of our falling objects.
        const movingBody = bodyA.plugin?.el
          ? bodyA
          : bodyB.plugin?.el
            ? bodyB
            : null;

        if (!movingBody) continue;

        const velocity = Math.hypot(
          movingBody.velocity.x,
          movingBody.velocity.y,
        );

        // Ignore tiny movements and soft contacts.
        if (velocity < 2.1) continue;

        playImpactSound();
      }
    });

    /* DROP ITEMS ONE BY ONE */

    bodies.forEach((body, index) => {
      world.timers.push(
        setTimeout(() => {
          addBody(body);
        }, index * DROP_GAP_MS),
      );
    });

    /* MOUSE DRAGGING */

    if (canDrag) {
      const mouse = Mouse.create(stage);

      stage.removeEventListener("wheel", mouse.mousewheel);

      stage.removeEventListener("mousewheel", mouse.mousewheel);

      stage.removeEventListener("DOMMouseScroll", mouse.mousewheel);

      const mouseConstraint = MouseConstraint.create(engine, {
        mouse,

        collisionFilter: {
          mask: 0x0001,
        },

        constraint: {
          stiffness: 0.18,
          damping: 0.1,

          render: {
            visible: false,
          },
        },
      });

      Composite.add(engine.world, mouseConstraint);

      const release = () => {
        mouse.button = -1;
      };

      window.addEventListener("mouseup", release);

      world.removeMouse = () => {
        window.removeEventListener("mouseup", release);

        stage.removeEventListener("mousemove", mouse.mousemove);

        stage.removeEventListener("mousedown", mouse.mousedown);

        stage.removeEventListener("mouseup", mouse.mouseup);

        stage.removeEventListener("touchmove", mouse.mousemove);

        stage.removeEventListener("touchstart", mouse.mousedown);

        stage.removeEventListener("touchend", mouse.mouseup);
      };
    }

    /* START PHYSICS */

    const runner = Runner.create();

    world.runner = runner;

    Runner.run(runner, engine);

    updateRunner();
  }, [destroy]);

  /* =====================================================
     INTERSECTION OBSERVER
     ===================================================== */

  useEffect(() => {
    const stage = stageRef.current;

    if (!stage) return;

    let lastWidth = stage.clientWidth;

    let resizeTimer;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;

        if (entry.isIntersecting && !worldRef.current) {
          build();
        }

        updateRunner();
      },
      {
        threshold: 0.3,
      },
    );

    observer.observe(stage);

    const onResize = () => {
      clearTimeout(resizeTimer);

      resizeTimer = setTimeout(() => {
        if (stage.clientWidth !== lastWidth && worldRef.current) {
          lastWidth = stage.clientWidth;

          build();
        }
      }, 250);
    };

    window.addEventListener("resize", onResize);

    return () => {
      observer.disconnect();

      window.removeEventListener("resize", onResize);

      clearTimeout(resizeTimer);

      destroy();
    };
  }, [build, destroy]);

  /* =====================================================
     PAUSE / PLAY
     ===================================================== */

  const togglePause = () => {
    pausedRef.current = !pausedRef.current;

    setPaused(pausedRef.current);

    updateRunner();
  };

  /* =====================================================
     DROP AGAIN
     ===================================================== */

  const dropAgain = () => {
    pausedRef.current = false;

    setPaused(false);

    build();
  };

  /* =====================================================
     CARD CLICK
     ===================================================== */

  const onCardClick = (event, link) => {
    const dx = event.clientX - pointerDown.current.x;

    const dy = event.clientY - pointerDown.current.y;

    if (link === "#" || Math.hypot(dx, dy) > 6) {
      event.preventDefault();
    }
  };

  /* =====================================================
     RENDER
     ===================================================== */

  return (
    <section
      className="work-pile"
      ref={stageRef}
      onPointerDown={(e) => {
        pointerDown.current = {
          x: e.clientX,
          y: e.clientY,
        };

        unlockSound();
      }}
    >
      <div className="work-pile-bg" aria-hidden="true">
        <span className="work-center-title">
          SELECTED
          <br />
          WORK<span>.</span>
        </span>
      </div>

      <div className="work-pile-top">
        <span>PROJECT ARCHIVE · DRAG THE CARDS</span>

        <div className="work-pile-controls">
          <button type="button" onClick={togglePause}>
            {paused ? <Play size={12} /> : <Pause size={12} />}

            {paused ? "PLAY MOTION" : "PAUSE MOTION"}
          </button>

          <button type="button" onClick={dropAgain}>
            <RotateCcw size={12} />
            DROP AGAIN
          </button>
        </div>
      </div>

      {pileItems.map((item, index) => {
        const setRef = (el) => {
          itemRefs.current[index] = el;
        };

        if (item.kind === "card") {
          const p = item.project;

          return (
            <a
              key={p.number}
              ref={setRef}
              data-kind="card"
              className="pile-item pile-card"
              href={p.link}
              target="_blank"
              rel="noopener noreferrer"
              draggable={false}
              aria-label={`Visit ${p.name}`}
              onClick={(e) => onCardClick(e, p.link)}
            >
              <div className="pile-card-image">
                <img
                  src={p.image}
                  alt={`${p.name} website preview`}
                  draggable={false}
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />

                <span className="pile-card-fallback">{p.name.charAt(0)}</span>

                <span className="pile-card-arrow">
                  <ArrowUpRight size={15} />
                </span>
              </div>

              <div className="pile-card-meta">
                <span>{p.number} / 06</span>
                <span>{p.year}</span>
              </div>

              <h3>{p.name}</h3>

              <p>{p.category}</p>
            </a>
          );
        }

        if (item.kind === "circle") {
          return (
            <div
              key={`circle-${index}`}
              ref={setRef}
              data-kind="circle"
              className={`pile-item pile-circle ${item.dark ? "is-dark" : ""}`}
            >
              <strong>{item.label}</strong>

              <span>{item.sub}</span>
            </div>
          );
        }

        return (
          <span
            key={`pill-${index}`}
            ref={setRef}
            data-kind="pill"
            className={`pile-item pile-pill ${
              item.dark ? "is-dark" : ""
            } ${item.accent ? "is-accent" : ""}`}
          >
            {item.label}
          </span>
        );
      })}

      <div className="work-pile-bottom">
        <span>CREATIVE DEVELOPMENT</span>

        <span>CLICK A CARD TO VISIT ↗</span>
      </div>
    </section>
  );
}

/* =========================================================
   WORK SECTION
   ========================================================= */

export default function Work() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".work-heading",
        {
          opacity: 0,
          y: 100,
        },
        {
          opacity: 1,
          y: 0,
          duration: 1.2,
          ease: "power4.out",

          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 75%",
          },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section className="work-page" id="work" ref={sectionRef}>
      {/* INTRO */}

      <div className="work-intro">
        <div className="work-intro-top">
          <span>SELECTED PROJECTS</span>
          <span>2024 — 2026</span>
        </div>

        <div className="work-heading">
          <p className="work-eyebrow">A COLLECTION OF THINGS I'VE BUILT</p>

          <h1>
            My <span>Work.</span>
          </h1>

          <div className="work-intro-bottom">
            <p>
              Ideas turned into digital experiences.
              <br />
              Designed, developed and brought to life.
            </p>

            <span className="work-scroll">SCROLL TO EXPLORE ↓</span>
          </div>
        </div>
      </div>

      {/* FALLING PROJECTS */}

      <WorkPile />

      {/* PROJECT LIST */}

      <div className="work-list">
        <div className="work-list-heading">
          <span>THE COMPLETE ARCHIVE</span>
          <span>06 / 06</span>
        </div>

        {projects.map((project) => (
          <a
            className="work-list-item"
            href={project.link}
            target="_blank"
            rel="noopener noreferrer"
            key={project.number}
            onClick={(event) => {
              if (project.link === "#") {
                event.preventDefault();
              }
            }}
          >
            <span className="work-list-number">{project.number}</span>

            <div className="work-list-name">
              <h2>{project.name}</h2>
              <span>{project.category}</span>
            </div>

            <div className="work-list-stack">
              {project.stack.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>

            <ArrowUpRight size={24} />
          </a>
        ))}
      </div>

      {/* END */}

      <div className="work-end">
        <p>HAVE SOMETHING IN MIND?</p>

        <h2>
          LET'S BUILD
          <br />
          SOMETHING <span>GREAT.</span>
        </h2>

        <a href="#contact" className="work-contact-link">
          LET'S TALK <ArrowUpRight size={20} />
        </a>
      </div>
    </section>
  );
}
