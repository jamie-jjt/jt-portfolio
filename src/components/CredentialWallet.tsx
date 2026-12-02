/**
 * CredentialWallet — the certifications as a stack of wallet passes.
 *
 * Every card shows only its top strip (number, name, issuer). The open card
 * shows its full face: issuer initials, a foil band, a check seal and
 * "Verified". Hover, focus or tap a strip to pull that card out: the cards
 * below it slide down to make room, and a glare sweeps across the open card
 * once. The bottom of the stack tucks into a wallet pocket.
 *
 * Positions are pure CSS (custom properties per card), so the motion is a
 * transform transition with no per-frame JS. The foil reads the pointer
 * through two CSS variables written on pointermove.
 */
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { useInView } from 'motion/react';

type Credential = { name: string; issuer: string };

/** Issuer initials for the card face; never a reproduced logo. */
const MARKS: Record<string, string> = {
  'Amazon Web Services': 'AWS',
  'VAST Data': 'VAST',
  SAS: 'SAS',
};

export function CredentialWallet({ items }: { items: readonly Credential[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.35 });
  const [open, setOpen] = useState(0);
  // Bumped on every open so the glare animation restarts.
  const [sweep, setSweep] = useState(0);

  const show = (index: number) => {
    if (index === open) return;
    setOpen(index);
    setSweep((n) => n + 1);
  };

  const foil = (event: PointerEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    el.style.setProperty('--mx', ((event.clientX - box.left) / box.width).toFixed(3));
    el.style.setProperty('--my', ((event.clientY - box.top) / box.height).toFixed(3));
  };

  return (
    <div
      ref={ref}
      className="wallet"
      data-in={seen ? 'true' : 'false'}
      style={{ '--n': items.length } as CSSProperties}
    >
      <ol className="wallet-stack">
        {items.map((item, index) => {
          const isOpen = index === open;
          const no = String(index + 1).padStart(2, '0');
          const initials = MARKS[item.issuer] ?? item.issuer.slice(0, 4).toUpperCase();
          return (
            <li
              key={item.name}
              className="wallet-card"
              data-open={isOpen ? 'true' : 'false'}
              style={{ '--i': index, '--below': index > open ? 1 : 0 } as CSSProperties}
              onPointerEnter={() => show(index)}
              onPointerMove={isOpen ? foil : undefined}
            >
              <button
                type="button"
                className="wallet-tab"
                aria-expanded={isOpen}
                aria-controls={`wallet-face-${index}`}
                onFocus={() => show(index)}
                onClick={() => show(index)}
                data-cursor="none"
              >
                <span className="wallet-no">{no}</span>
                <span className="wallet-name">{item.name}</span>
                <span className="wallet-issuer">{initials}</span>
              </button>

              <div className="wallet-face" id={`wallet-face-${index}`} aria-hidden={!isOpen}>
                <i className="wallet-foil" aria-hidden="true" />
                {isOpen && <i key={sweep} className="wallet-glare" aria-hidden="true" />}
                <div className="wallet-guilloche" aria-hidden="true" />
                <strong className="wallet-mark">{initials}</strong>
                <span className="wallet-full">
                  {item.name}
                  <small>{item.issuer}</small>
                </span>
                <svg className="wallet-seal" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
                  <circle cx="32" cy="32" r="28" />
                  <circle cx="32" cy="32" r="22" strokeDasharray="2 3" />
                  <path d="M21 32l8 8 15-16" />
                </svg>
                <span className="wallet-verified">
                  ✓ Verified <em>C-{no}</em>
                </span>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="wallet-pocket" aria-hidden="true">
        <span>{items.length} credentials</span>
      </div>
    </div>
  );
}
