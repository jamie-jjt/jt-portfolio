import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Glyph } from './Glyph';

const chapters = [
  ['About', 'about'],
  ['What I do', 'services'],
  ['Work', 'work'],
  ['Range', 'capabilities'],
  ['Journey', 'experience'],
  ['Toolkit', 'skills'],
  ['Credentials', 'certifications'],
] as const;

export default function Nav() {
  const [active, setActive] = useState('home');
  const [open, setOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.3 });

  useEffect(() => {
    const elements = ['home', ...chapters.map(([, id]) => id), 'contact']
      .map((id) => document.getElementById(id))
      .filter(Boolean) as HTMLElement[];
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: '-30% 0px -55%', threshold: [0, 0.15, 0.4] },
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return (
    <header className="site-header">
      <motion.div className="header-progress" style={{ scaleX }} />
      <a className="brand" href="#home" aria-label="Jamie Teus, back to top" data-jump-label="00 / Introduction">
        <svg className="brand-mark" viewBox="0 0 46 34" aria-hidden="true">
          <path d="M3 3h18v18c0 7-4 10-11 10H4v-7h5c3 0 4-1 4-4V10H3V3Z" />
          <path d="M23 3h20v7h-6v21h-8V10h-6V3Z" />
          <path className="brand-cut" d="M7 29 39 5" />
        </svg>
        <span className="brand-word"><strong>Jamie</strong><small>Teus</small></span>
      </a>
      <div className="chapter-indicator" aria-live="polite">
        <span>Now viewing</span>
        <strong>{active === 'home' ? 'Introduction' : chapters.find(([, id]) => id === active)?.[0] ?? active}</strong>
      </div>
      <nav className="desktop-nav" aria-label="Main navigation">
        {chapters.slice(0, 4).map(([label, id], index) => (
          <a
            key={id}
            href={`#${id}`}
            className={active === id ? 'active' : ''}
            data-jump-label={`0${index + 1} / ${label}`}
          >
            {label}
          </a>
        ))}
        <a className="nav-cta" href="#contact" data-jump-label="08 / Contact">
          Let’s talk
          <Glyph name="arrow" size={14} />
        </a>
      </nav>
      <button
        className="menu-toggle"
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? 'Close' : 'Index'}</span>
        <i aria-hidden="true" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-menu"
            className="mobile-nav"
            aria-label="Mobile navigation"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.55, ease: [0.76, 0, 0.24, 1] }}
          >
            {chapters.map(([label, id], index) => (
              <a
                key={id}
                href={`#${id}`}
                data-jump-label={`0${index + 1} / ${label}`}
                onClick={() => setOpen(false)}
              >
                <span>0{index + 1}</span>
                {label}
              </a>
            ))}
            <a href="#contact" data-jump-label="08 / Contact" onClick={() => setOpen(false)}>
              <span>08</span>Contact
            </a>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
