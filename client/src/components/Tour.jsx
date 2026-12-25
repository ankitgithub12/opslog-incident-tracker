import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const GAP = 16;
const WIDE_SCREEN = 769;

// A step whose `target` isn't on screen is left out, such as Services for engineers or on-call on phones.
const STEPS = [
  {
    title: 'Welcome to OpsLog',
    text: 'This is where your team records what broke, who is fixing it and why it happened. Here is a quick look around.',
  },
  {
    target: '.sidebar nav a[href="/"]',
    title: 'Start with the dashboard',
    text: 'See what is broken right now, how fast things get fixed and which services fail most.',
  },
  {
    target: '.sidebar nav a[href="/incidents"]',
    title: 'Report and follow incidents',
    text: 'Report a problem here, give it to someone, then move it from open to closed. The number shows how many still need fixing.',
  },
  {
    target: '.sidebar nav a[href="/services"]',
    title: 'Manage your services',
    text: 'As an admin, you choose which services people can report incidents against.',
  },
  {
    target: '.sidebar nav a[href="/on-call"]',
    title: 'Know who to call',
    text: 'The schedule shows who is on call now and for the next two weeks.',
  },
  {
    target: '.bell',
    title: 'Watch the bell',
    text: 'It tells you when something changes on your incidents, and about every new SEV1.',
  },
  {
    target: '.account-link',
    title: 'Your profile',
    text: 'Change your name or password here. You can also take this tour again.',
  },
];

const findTarget = (step) => {
  const element = step.target && document.querySelector(step.target);
  return element?.getClientRects().length > 0 ? element : null;
};

/** A short walk around the app. Opens by itself the first time someone logs in. */
export function Tour({ onClose }) {
  const dialog = useRef(null);
  const card = useRef(null);
  const heading = useRef(null);
  const [steps, setSteps] = useState([STEPS[0]]);
  const [index, setIndex] = useState(0);
  // Where the highlight and the card go. Null puts the card in the middle.
  const [place, setPlace] = useState(null);
  const step = steps[index];
  const isLast = index === steps.length - 1;

  useEffect(() => {
    dialog.current.showModal();
    setSteps(STEPS.filter((item) => !item.target || findTarget(item)));
  }, []);

  useLayoutEffect(() => {
    function measure() {
      const target = findTarget(step);
      if (!target) return setPlace(null);
      target.scrollIntoView?.({ block: 'nearest' });
      const { left, top, right, width, height } = target.getBoundingClientRect();
      const lowest = window.innerHeight - card.current.offsetHeight - GAP;
      return setPlace({
        spot: { left, top, width, height },
        card:
          window.innerWidth >= WIDE_SCREEN
            ? { left: right + GAP, top: Math.max(GAP, Math.min(top, lowest)), position: 'fixed' }
            : undefined,
      });
    }

    measure();
    // Moving focus makes screen readers read each new step.
    heading.current.focus();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [step]);

  return (
    <dialog
      ref={dialog}
      className={place ? 'tour tour-pointing' : 'tour'}
      aria-labelledby="tour-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {place && <div className="tour-spot" style={place.spot} />}
      <div ref={card} className="tour-card" style={place?.card}>
        <h2 id="tour-title" ref={heading} tabIndex={-1}>
          {step.title}
        </h2>
        <p>{step.text}</p>
        <div className="tour-actions">
          <span className="detail">
            {index + 1} of {steps.length}
          </span>
          {!isLast && (
            <button type="button" className="link" onClick={onClose}>
              Skip tour
            </button>
          )}
          {index > 0 && (
            <button type="button" className="button-outline" onClick={() => setIndex(index - 1)}>
              Back
            </button>
          )}
          <button type="button" onClick={() => (isLast ? onClose() : setIndex(index + 1))}>
            {isLast ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </dialog>
  );
}
