import { useEffect, useState } from "react";
import gsap from "gsap";
import { Menu, X, ArrowUpRight } from "lucide-react";
import "../styles/Navbar.css";

const navLinks = [
  { name: "Home", href: "#home" },
  { name: "About", href: "#about" },
  { name: "Work", href: "#work" },
  { name: "Experience", href: "#experience" },
  { name: "Contact", href: "#contact" },
];

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [active, setActive] = useState("#home");

  useEffect(() => {
    // slide in once (only y — centering is done in CSS, not with transform)
    gsap.fromTo(
      ".navbar",
      { y: -80, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 1,
        ease: "power3.out",
        clearProps: "transform",
      },
    );

    // ACTIVE LINK
    // The old version needed 35% of a section on screen. The About section is
    // very tall (pinned 3D scroll), so it never reached 35% and "Home" stayed active.
    // Now: a section is active when it crosses the middle line of the screen,
    // which works for sections of any height.
    const sections = navLinks
      .map((link) => document.querySelector(link.href))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        });
      },
      { rootMargin: "-50% 0px -50% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));

    return () => observer.disconnect();
  }, []);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="navbar">
      <a href="#home" className="navbar-logo" onClick={closeMenu}>
        AHMED<span>.</span>
      </a>

      <nav className={`navbar-links ${menuOpen ? "open" : ""}`}>
        {navLinks.map((link) => (
          <a
            key={link.name}
            href={link.href}
            className={active === link.href ? "active" : ""}
            onClick={closeMenu}
          >
            {link.name}
          </a>
        ))}
      </nav>

      <a href="#contact" className="navbar-contact">
        <span>Let's Talk</span>
        <ArrowUpRight size={17} />
      </a>

      <button
        className="navbar-menu"
        onClick={() => setMenuOpen(!menuOpen)}
        aria-label={menuOpen ? "Close menu" : "Open menu"}
        aria-expanded={menuOpen}
      >
        {menuOpen ? <X size={23} /> : <Menu size={23} />}
      </button>
    </header>
  );
}
