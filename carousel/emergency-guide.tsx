import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import FlexCarousel from '../components/FlexCarousel';
import type { EngineHandle } from '../components/FlexCarousel';
import type { FlexCarouselItem } from '../components/FlexCarousel';
import { GUIDES } from '../lib/guides';
import './emergency-guide.css';

const SCENARIO_IMAGES = [
  '/assets/images/Jh1jAjKr1f6M6T0SfPbEu4sNSo.webp',
  '/assets/images/L5M5giOosiufiumX9Y1hs25sfI.webp',
  '/assets/images/QY4xm62PEq00Vv05znhRnRTWfo0.webp',
  '/assets/images/TVtJJV6IZ9ssqT8iaQ9IXQvSgk.webp',
  '/assets/images/unabFqZmMdcxGlORM1QOOytEA.webp',
  '/assets/images/wfIFjIv9fH3ZGtkoKNTfu62c.webp',
  '/assets/images/fDD6mEYE2h5Zs5I1jEWvdoKuzs.webp'
];

// LOOKSY editorial collages — supplied threat-file artwork shown inside the
// carousel slides. Scenarios without a confident topical match keep their
// original image rather than forcing an unrelated one.
const EDITORIAL_IMAGES: Record<string, string> = {
  'upi-fraud': '/assets/editorial/upi-scam.webp',
  phishing: '/assets/editorial/phishing-collage.webp',
  'account-compromise': '/assets/editorial/cyber-threats.webp',
  'identity-theft': '/assets/editorial/identity-theft.webp',
  malware: '/assets/editorial/digital-threats.webp',
  whatsapp: '/assets/editorial/whatsapp-compromise.webp',
  'suspicious-payment': '/assets/editorial/payment-alert.webp'
};

const ITEMS: FlexCarouselItem[] = GUIDES.map((guide, i) => ({
  src: EDITORIAL_IMAGES[guide.id] ?? SCENARIO_IMAGES[i % SCENARIO_IMAGES.length],
  alt: `${guide.title} — emergency response scenario`,
  title: guide.title,
  subtitle: `Scenario ${String(i + 1).padStart(2, '0')} · Step-by-step guide`
}));

const SCENARIO_EVENT = 'looksy:scenario';

// Events dispatched by the carousel itself (onChange/onSelect) must update the
// guide content but must NOT re-trigger goToIndex — otherwise the carousel
// retargets its own animation mid-flight and can settle on the wrong slide.
let selfDispatch = -1;

function dispatchScenario(index: number) {
  selfDispatch = index;
  window.dispatchEvent(new CustomEvent(SCENARIO_EVENT, { detail: index }));
}

function immediateActions(index: number): string[] {
  const guide = GUIDES[index];
  if (!guide) return [];
  const step = guide.steps.find(s => /immediate/i.test(s.h)) || guide.steps[0];
  return step ? step.items.slice(0, 3) : [];
}

function App() {
  const [active, setActive] = useState(0);
  const engineRef = useRef<EngineHandle | null>(null);
  const guide = GUIDES[active] ?? GUIDES[0];
  const actions = immediateActions(active);

  useEffect(() => {
    const onScenario = (e: Event) => {
      const index = (e as CustomEvent<number>).detail;
      if (typeof index !== 'number' || index < 0 || index >= GUIDES.length) return;
      setActive(index);
      if (selfDispatch === index) {
        selfDispatch = -1;
        return;
      }
      engineRef.current?.goToIndex(index);
    };
    window.addEventListener(SCENARIO_EVENT, onScenario);
    return () => window.removeEventListener(SCENARIO_EVENT, onScenario);
  }, []);

  const select = (index: number) => {
    setActive(index);
    dispatchScenario(index);
  };

  const viewFull = () => {
    dispatchScenario(active);
    const el = document.getElementById('egDetail');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="eg-stage">
      <div className="eg-stage__carousel">
        <FlexCarousel
          items={ITEMS}
          preset="liquid"
          intro="rise"
          cardHeight={0.52}
          gap={14}
          radius={18}
          fit="natural"
          autoplay={false}
          onEngineReady={engine => {
            engineRef.current = engine;
          }}
          onChange={select}
          onSelect={select}
        />
      </div>
      <aside className="eg-panel" aria-live="polite">
        <p className="eg-panel__kicker">Quick response</p>
        <h3 className="eg-panel__title">{guide.title}</h3>
        <p className="eg-panel__summary">{guide.summary}</p>
        {actions.length > 0 && (
          <ul className="eg-panel__actions">
            {actions.map(a => (
              <li key={a}>{a}</li>
            ))}
          </ul>
        )}
        <button type="button" className="eg-panel__cta" onClick={viewFull}>
          View full guide →
        </button>
      </aside>
    </div>
  );
}

const root = document.getElementById('eg-carousel-root');
if (root) createRoot(root).render(<App />);
