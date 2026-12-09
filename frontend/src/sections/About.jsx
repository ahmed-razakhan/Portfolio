import { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";

import "../styles/About.css";

gsap.registerPlugin(ScrollTrigger);

/* =========================================================
   CONTENT — edit your words here
   ========================================================= */

const NAME = "AHMED KHAN";

// The column on the "screen". serif: true = the thin serif lines (like "20 / 13")
const columnWords = [
  { word: "AHMED" },
  { word: "KHAN" },
  { word: "FULL" },
  { word: "STACK" },
  { word: "FROM" },
  { word: "MUM", serif: true },
  { word: "BAI", serif: true },
  { word: "DESIGNING" },
  { word: "A" },
  { word: "N" },
  { word: "D" },
  { word: "BUILDING" },
  { word: "WEB" },
  { word: "EXPERIENCES" },
  { word: "THAT" },
  { word: "PERFORM" },
];

// Floor stripes: far (next to the screen) -> near (closest to you)
const floorLines = [
  "NEVER GONNA SHIP BROKEN CODE",
  "NEVER GONNA GHOST YOUR EMAILS",
  "NEVER GONNA MISS DEADLINES",
  "NEVER GONNA STOP LEARNING NEW STUFF",
];

const marqueeText = ["GET TO KNOW ME", "WHAT I DO", "HOW I WORK"];

const techStack = [
  "REACT",
  "NODE",
  "MONGO",
  "EXPRESS",
  "NEXT.JS",
  "GSAP",
  "THREE.JS",
  "PYTHON",
  "MYSQL",
];

const services = [
  "FRONT-END DEVELOPER",
  "BACK-END DEVELOPER",
  "FULL-STACK ENGINEER",
  "UI MOTION / GSAP",
  "AI INTEGRATIONS",
];

// Order of the cards on the 3D ribbon
const ribbonCards = [
  "intro",
  "photo",
  "stat",
  "clean",
  "toolkit",
  "services",
  "ideas",
  "years",
  "location",
  "photo2",
  "ai",
  "talk",
  "work",
  "open",
];

const PORTRAIT = "/Hero/portrait-sketch.png";
const SCRAMBLE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/* =========================================================
   SCREEN NAVBAR — an exact copy of your real navbar.
   It sits inside the room's screen; when the camera reaches the
   screen it lines up under the real navbar and fades away.
   ========================================================= */

function ScreenNav() {
  return (
    <div className="screen-nav">
     
    </div>
  );
}

/* =========================================================
   RIBBON CARDS
   ========================================================= */

function Mono({ children, className = "" }) {
  return <span className={`rc-mono ${className}`}>{children}</span>;
}

function RibbonCard({ type, index }) {
  const no = String(index + 1).padStart(2, "0");

  switch (type) {
    case "intro":
      return (
        <div className="rcard rc-black rc-intro">
          <Mono>
            ({no}) {NAME} · PORTFOLIO
          </Mono>
          <span className="rc-strip">FULL STACK DEVELOPER</span>
          <strong className="rc-anton rc-huge">
            MERN <em>+ AI</em>
          </strong>
          <Mono className="rc-foot">DESIGN AND DEVELOPMENT</Mono>
        </div>
      );

    case "photo":
      return (
        <div className="rcard rc-white rc-photo">
          <span className="rc-tear" />
          <img src={PORTRAIT} alt="" />
          <Mono>({no}) THAT'S ME</Mono>
          <strong className="rc-anton rc-photo-name">{NAME}</strong>
        </div>
      );

    case "stat":
      return (
        <div className="rcard rc-split">
          <div className="rc-orange rc-split-top">
            <Mono>({no}) PROJECTS</Mono>
            <strong className="rc-anton rc-giant">05+</strong>
          </div>
          <div className="rc-black rc-split-bottom">
            <Mono>PROJECTS SHIPPED &amp; COUNTING</Mono>
          </div>
        </div>
      );

    case "clean":
      return (
        <div className="rcard rc-black rc-clean">
          <Mono>
            ({no}) {NAME} · INDEPENDENT DEVELOPER
          </Mono>
          <strong className="rc-anton rc-big">
            CLEAN CODE.
            <br />
            FAST SITES.
            <br />
            <em>REAL RESULTS.</em>
          </strong>
          <div className="rc-pills">
            <span>DESIGN</span>
            <span>DEVELOPMENT</span>
            <span>AI</span>
          </div>
          <span className="rc-dot" />
        </div>
      );

    case "toolkit":
      return (
        <div className="rcard rc-white rc-toolkit">
          <Mono>({no}) TOOLKIT</Mono>
          <div className="rc-grid">
            {techStack.map((t, i) => (
              <span key={t} className={`tile-${i % 3}`}>
                {t}
              </span>
            ))}
          </div>
        </div>
      );

    case "services":
      return (
        <div className="rcard rc-black rc-services">
          <div>
            <Mono>({no}) SERVICES</Mono>
            <strong className="rc-anton rc-big">
              WHAT I
              <br />
              <em>DO</em>
            </strong>
          </div>
          <ul>
            {services.map((s, i) => (
              <li key={s} className={i === 2 ? "on" : ""}>
                <small>0{i + 1}</small> {s}
              </li>
            ))}
          </ul>
        </div>
      );

    case "ideas":
      return (
        <div className="rcard rc-black rc-ideas">
          <Mono>({no}) ALWAYS</Mono>
          <strong className="rc-anton rc-big">
            BACK TO
            <br />
            BUILDING
          </strong>
          <div className="rc-ideas-box rc-orange">
            <span className="rc-asterisk">✱</span>
            <strong className="rc-anton">∞ IDEAS</strong>
          </div>
        </div>
      );

    case "years":
      return (
        <div className="rcard rc-white rc-years">
          <Mono>({no}) EXPERIENCE</Mono>
          <strong className="rc-anton rc-giant">
            01<em>+</em>
          </strong>
          <Mono className="rc-foot">YEARS OF BUILDING FOR THE WEB</Mono>
        </div>
      );

    case "location":
      return (
        <div className="rcard rc-black rc-location">
          <span className="rc-dots" />
          <Mono>({no}) LOCATION</Mono>
          <strong className="rc-anton rc-big">
            MUMBAI, <em>IN</em>
          </strong>
          <Mono className="rc-foot">WORKING WORLDWIDE ↗</Mono>
        </div>
      );

    case "photo2":
      return (
        <div className="rcard rc-black rc-photo rc-photo-dark">
          <img src={PORTRAIT} alt="" />
          <Mono>({no}) DEVELOPER</Mono>
          <span className="rc-label-orange">HI, I'M AHMED</span>
        </div>
      );

    case "ai":
      return (
        <div className="rcard rc-white rc-ai">
          <Mono>({no}) CURRENTLY</Mono>
          <strong className="rc-anton rc-giant">
            AI <em>✱</em>
          </strong>
          <strong className="rc-anton rc-mid">EXPLORER &amp; BUILDER</strong>
        </div>
      );

    case "talk":
      return (
        <div className="rcard rc-orange rc-talk">
          <Mono>({no}) CONTACT</Mono>
          <strong className="rc-anton rc-giant">
            LET'S
            <br />
            TALK ↗
          </strong>
        </div>
      );

    case "work":
      return (
        <div className="rcard rc-white rc-work">
          <Mono>({no}) SELECTED WORK</Mono>
          <div className="rc-thumbs">
            <span className="t1" />
            <span className="t2" />
            <span className="t3" />
            <span className="t4" />
          </div>
          <strong className="rc-anton rc-mid">SEE THE PROJECTS →</strong>
        </div>
      );

    case "open":
    default:
      return (
        <div className="rcard rc-black rc-open">
          <Mono>({no}) STATUS</Mono>
          <strong className="rc-anton rc-giant">
            <i className="rc-live" />
            OPEN TO WORK
          </strong>
          <Mono className="rc-foot">FREELANCE &amp; FULL-TIME</Mono>
        </div>
      );
  }
}

/* =========================================================
   SECTION
   ========================================================= */

function About() {
  const sectionRef = useRef(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const timers = [];

    const ctx = gsap.context(() => {
      const room = section.querySelector(".about-room");
      const ribbon = section.querySelector(".about-ribbon");
      const spin = section.querySelector(".ribbon-spin");
      const N = ribbonCards.length;

      const depth = () =>
        parseFloat(getComputedStyle(room).getPropertyValue("--depth")) || 1050;
      const radius = () => {
        const slot = section.querySelector(".ribbon-slot");
        return ((slot?.offsetWidth || 500) * N) / (2 * Math.PI);
      };
      const H = () => window.innerHeight;

      /* ---------- MAIN PINNED TIMELINE ---------- */
      gsap.set(".rcard", { opacity: 0 });

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: ".about-pin",
          start: "top top",
          end: "+=3200",
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: -1,
        },
      });

      // 1. camera flies through the room into the screen
      tl.fromTo(
        room,
        { z: 0 },
        { z: () => depth(), duration: 1, ease: "power2.inOut" },
        0,
      )
        .to(".about-walls", { autoAlpha: 0, duration: 0.02 }, 0.98)
        // the screen's navbar copy is now exactly under the real navbar -> hide it
        .to(".screen-nav", { autoAlpha: 0, duration: 0.02 }, 0.99);

      // 2. the curved card ribbon sweeps from bottom, past you, up and away
      tl.to(".rcard", { opacity: 1, duration: 0.08 }, 1.0)
        .fromTo(
          ribbon,
          {
            y: () => H() * 0.78,
            z: () => -radius() - 300,
            rotationX: -32,
            rotationZ: 8,
          },
          {
            y: () => H() * 0.1,
            z: () => -radius() + 260,
            rotationX: -4,
            rotationZ: 9,
            duration: 0.8,
            ease: "power1.out",
          },
          1.0,
        )
        .to(
          ribbon,
          {
            y: () => -H() * 0.5,
            z: () => -radius() - 1100,
            rotationX: 38,
            rotationZ: -3,
            duration: 0.95,
            ease: "power1.in",
          },
          1.8,
        )
        .to(".rcard", { opacity: 0, duration: 0.15 }, 2.65)
        .fromTo(
          spin,
          { rotationY: 55 },
          { rotationY: -140, duration: 1.8 },
          1.0,
        );

      /* ---------- ghost words: stretch out on the right, then the left (wave) ---------- */
      const echoesR = gsap.utils.toArray(".echo-r", section);
      const echoesL = gsap.utils.toArray(".echo-l", section);
      gsap.set([...echoesR, ...echoesL], {
        scaleX: 0.04,
        opacity: 0.45,
        filter: "blur(2px)",
      });

      const wave = (targets) => {
        const w = gsap.timeline();
        w.to(targets, {
          scaleX: 1,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.5,
          ease: "expo.out",
          stagger: 0.035,
        }).to(
          targets,
          {
            scaleX: 0.04,
            opacity: 0.45,
            filter: "blur(2px)",
            duration: 0.35,
            ease: "expo.in",
            stagger: 0.035,
          },
          "+=1.6",
        );
        return w;
      };

      const echoLoop = gsap.timeline({
        repeat: -1,
        repeatDelay: 0.4,
        delay: 0.6,
      });
      echoLoop.add(wave(echoesR)).add(wave(echoesL), "+=0.5");

      // letters flicker while stretching
      const flicker = (el) => {
        const original = el.dataset.text;
        let n = 0;
        const step = () => {
          n += 1;
          el.textContent =
            n > 5
              ? original
              : original
                  .split("")
                  .map((c) =>
                    c !== " " && Math.random() > 0.5
                      ? SCRAMBLE[Math.floor(Math.random() * SCRAMBLE.length)]
                      : c,
                  )
                  .join("");
          if (n <= 5) timers.push(gsap.delayedCall(0.04, step));
        };
        step();
      };
      echoLoop.eventCallback("onRepeat", () =>
        [...echoesR, ...echoesL].forEach(
          (el) => Math.random() > 0.6 && flicker(el),
        ),
      );

      /* ---------- marquee ---------- */
      const marquee = gsap.to(".marquee-track", {
        xPercent: -50,
        duration: 26,
        ease: "none",
        repeat: -1,
      });
      ScrollTrigger.create({
        trigger: ".about-marquee",
        start: "top bottom",
        end: "bottom top",
        refreshPriority: -2,
        onUpdate: (self) => {
          const v = Math.min(Math.abs(self.getVelocity()) / 500, 4);
          gsap.to(marquee, {
            timeScale: 1 + v,
            duration: 0.2,
            overwrite: true,
          });
          gsap.to(marquee, { timeScale: 1, duration: 1, delay: 0.25 });
        },
      });

      /* ---------- bio reveals ---------- */
      gsap.from(".about-heading span", {
        yPercent: 105,
        stagger: 0.12,
        duration: 1,
        ease: "power4.out",
        scrollTrigger: {
          trigger: ".about-heading",
          start: "top 80%",
          refreshPriority: -2,
        },
      });
      gsap.from(".about-description > *", {
        y: 40,
        opacity: 0,
        stagger: 0.12,
        duration: 0.9,
        scrollTrigger: {
          trigger: ".about-content",
          start: "top 80%",
          refreshPriority: -2,
        },
      });
      gsap.from(".about-stat", {
        y: 40,
        opacity: 0,
        stagger: 0.15,
        duration: 0.8,
        scrollTrigger: {
          trigger: ".about-stats",
          start: "top 85%",
          refreshPriority: -2,
        },
      });

      ScrollTrigger.sort();
    }, section);

    return () => {
      timers.forEach((t) => t.kill());
      ctx.revert();
    };
  }, []);

  return (
    <section className="about-section" id="about" ref={sectionRef}>
      {/* ================= PINNED 3D ROOM ================= */}
      <div className="about-pin">
        <div className="about-viewport">
          <div className="about-room">
            <div className="about-walls">
              {/* LEFT */}
              <div className="wall wall-left">
                <span className="wmono wl-tag">(01) {NAME}</span>
                <span className="wmono wl-far">MUMBAI · IN</span>
                <div className="wl-word">
                  <span>FULL</span>
                  <span>STACK</span>
                </div>
              </div>

              {/* TOP */}
              <div className="wall wall-top">
                <div className="wt-near">
                  <span className="wmono wt-corner-l">{NAME}</span>
                  <span className="wmono wt-corner-r">FULL STACK DEV</span>
                  <strong className="wt-name">AHMED KHAN</strong>
                </div>
                <div className="wt-far">
                  <span className="wmono wt-band-l">WHAT I DO</span>
                  <span className="wmono wt-band-r">
                    AHMED KHAN · WEB DEVELOPER
                  </span>
                  <strong className="wt-band">
                    <span>DESIGN +</span>
                    <span>DEVELOPMENT</span>
                  </strong>
                </div>
              </div>

              {/* FLOOR */}
              <div className="wall wall-bottom">
                {floorLines.map((line, i) => (
                  <div className={`wf wf-${i}`} key={line}>
                    <span>{line}</span>
                  </div>
                ))}
              </div>

              {/* RIGHT */}
              <div className="wall wall-right">
                <div className="wr-far">
                  <span className="wmono wr-rot">AVAILABLE</span>
                  <strong className="wr-title">
                    TOP WEB
                    <br />
                    DEVELOPER
                  </strong>
                  <div className="wr-box">
                    <span className="wmono">MERN STACK</span>
                    <strong>
                      OPEN TO
                      <br />
                      WORK
                    </strong>
                  </div>
                </div>
                <div className="wr-near">
                  <span className="wmono wr-name">{NAME}</span>
                  <span className="wmono wr-ch">CH. 01</span>
                  <strong className="wr-shout">
                    YOU
                    <br />
                    <em>YES</em>
                    <br />
                    YOU
                  </strong>
                  <img src={PORTRAIT} alt="" />
                </div>
              </div>
            </div>

            {/* BACK WALL = SCREEN */}
            <div className="wall wall-back">
              <ScreenNav />

              <div className="scol">
                {columnWords.map((line, i) => (
                  <div
                    className={`scol-line ${line.serif ? "is-serif" : ""}`}
                    key={i}
                  >
                    <span className="scol-word">
                      <span
                        className="echo echo-l"
                        data-text={line.word}
                        aria-hidden="true"
                      >
                        {line.word}
                      </span>
                      {line.word}
                      <span
                        className="echo echo-r"
                        data-text={line.word}
                        aria-hidden="true"
                      >
                        {line.word}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* CURVED CARD RIBBON */}
          <div className="about-ribbon" aria-hidden="true">
            <div className="ribbon-spin">
              {ribbonCards.map((type, i) => (
                <div
                  className="ribbon-slot"
                  key={type}
                  style={{ "--i": i, "--n": ribbonCards.length }}
                >
                  <RibbonCard type={type} index={i} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ================= MARQUEE ================= */}
      <div className="about-marquee">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-group" key={copy} aria-hidden={copy === 1}>
              {marqueeText.map((t) => (
                <span key={t}>
                  {t} <i>✱</i>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="about-marquee-meta">
        <span>
          <b>(02)</b> ABOUT ME
        </span>
        <span>SCROLL TO READ</span>
      </div>

      {/* ================= BIO ================= */}
      <div className="about-container">
        <h2 className="about-heading">
          <span>I BUILD DIGITAL</span>
          <span>
            <em>EXPERIENCES.</em>
          </span>
        </h2>

        <div className="about-content">
          <div className="about-small-label">(03) A LITTLE INTRODUCTION</div>

          <div className="about-description">
            <p>
              Hey, I'm <strong>Ahmed Khan</strong> — a developer passionate
              about creating meaningful digital experiences through technology,
              creativity, and innovation.
            </p>
            <p>
              I enjoy turning complex ideas into simple, functional, and
              visually engaging products. From building full-stack applications
              to exploring artificial intelligence, I'm always looking for new
              ways to create something impactful.
            </p>
            <p>
              For me, development isn't just about writing code. It's about
              solving problems, experimenting with ideas, and building products
              that people love to use.
            </p>
            <a href="#work" className="about-link">
              EXPLORE MY WORK
              <ArrowUpRight size={18} />
            </a>
          </div>
        </div>

        <div className="about-stats">
          <div className="about-stat">
            <h3>
              01<span>+</span>
            </h3>
            <p>YEARS OF BUILDING</p>
          </div>
          <div className="about-stat">
            <h3>
              05<span>+</span>
            </h3>
            <p>PROJECTS CREATED</p>
          </div>
          <div className="about-stat">
            <h3>∞</h3>
            <p>IDEAS TO EXPLORE</p>
          </div>
        </div>

        <div className="about-bottom">
          <span>CURIOUS BY NATURE.</span>
          <span>CREATING WITH PURPOSE.</span>
        </div>
      </div>
    </section>
  );
}

export default About;
