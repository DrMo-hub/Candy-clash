import React, { useMemo, useState } from 'react';
import { ChevronRight, Lightbulb, RotateCcw, X } from 'lucide-react';

interface NovaGuideProps {
  isBattle?: boolean;
  round?: number;
  movesLeft?: number;
  bestCombo?: number;
}

const GUIDE_STEPS = [
  {
    tag: '01 / FIELD MANUAL',
    title: 'Welcome to the Prismfront, Commander.',
    body: 'I am NOVA, your tactical intelligence companion. The Prism Core is failing and the frontier is fracturing. Your mission is to master the crystal grid, assemble a powerful build, and push back the encroaching void.',
    tip: 'You can reopen this briefing at any time by tapping my hologram.',
  },
  {
    tag: '02 / CORE MECHANIC',
    title: 'Match the spectrum.',
    body: 'Swap two adjacent crystals to align three or more of the same colour. Every move matters: study the board before committing, and look for matches that will set up another match after the pieces fall.',
    tip: 'A move that creates a second match after gravity resolves is a cascade. Cascades are a major source of score and momentum.',
  },
  {
    tag: '03 / SPECIAL WEAPONS',
    title: 'Turn matches into weapons.',
    body: 'Four aligned crystals create a directional Striker. Five aligned crystals create a Prism Core that can clear a colour. L-shaped and T-shaped matches create a powerful area burst. Special pieces become much more dangerous when combined.',
    tip: 'Try to position a special piece so its blast intersects other specials. The strongest turns begin with preparation.',
  },
  {
    tag: '04 / MOMENTUM',
    title: 'Build the chain reaction.',
    body: 'After a match, crystals fall and new ones enter the grid. Any new matches resolve automatically. Each wave increases the combo depth, so a carefully planned move can outperform several ordinary moves.',
    tip: 'Watch the combo ring. Keep the chain alive and look for ways to trigger multiple effects in one turn.',
  },
  {
    tag: '05 / BUILD CRAFT',
    title: 'Forge a coherent upgrade build.',
    body: 'Each level-up offers three upgrades. Some improve score, others reward cascades, special pieces, objectives, or survival. Stack compatible upgrades and hunt for synergies that transform your strategy.',
    tip: 'Do not pick only the highest rarity. A coherent build often beats a collection of unrelated powerful items.',
  },
  {
    tag: '06 / COMMAND DOCTRINE',
    title: 'Choose how your campaign begins.',
    body: 'Before deployment, select one of four doctrines: Vanguard, Artificer, Navigator, or Quartermaster. Each starts with a different pair of upgrades and a distinct move bonus. Your doctrine changes the opening strategy, not the objective rules.',
    tip: 'Vanguard is resilient, Artificer opens aggressively, Navigator favours Star objectives, and Quartermaster builds resources for later sectors.',
  },
  {
    tag: '07 / SIGNAL INTELLIGENCE',
    title: 'Change the crystal probabilities.',
    body: 'Signal Cards alter the weighted crystal feed. Colour arrays make one crystal type appear more often, Starfield Predictor increases rare Star frequency, and Special Fabricator can upgrade fresh crystals into special units.',
    tip: 'Choose a signal card that supports your current mission or build. These are probability weights, not guarantees.',
  },
  {
    tag: '08 / FIELD CONSUMABLES',
    title: 'Keep emergency tools in reserve.',
    body: 'Your field kit begins with a Chrono Charge for three extra moves, Recalibration to reshape the board, and an Orbital Strike to damage an obstacle or boss core. Each charge is single-use for that run.',
    tip: 'Save the Orbital Strike for a boss core or a barrier blocking a valuable lane. Use Recalibration when the board has lost its best opportunities.',
  },
  {
    tag: '09 / REACTOR RISK',
    title: 'Power always has a price.',
    body: 'Between sectors, the reactor can accept one overclock. Stable configurations offer a modest benefit. Unstable configurations trade a strong benefit for a penalty. Experimental configurations can transform a run, but they also increase mission difficulty and reduce your move reserve.',
    tip: 'Read both the positive and negative effects. An overclock should strengthen the build you are already creating, not sabotage your mission plan.',
  },
  {
    tag: '10 / SECTOR OPERATIONS',
    title: 'Read the objective. Respect the threat.',
    body: 'Each sector has a mission and a limited move budget. Frozen crystals, stone barriers, and boss cores change what counts as a good move. Between sectors, use the Quartermaster’s cache to purchase upgrades. Every failed run is useful intelligence: learn, adapt, and redeploy.',
    tip: 'When a boss appears, inspect its mechanic first. Save area attacks for moments when they can hit valuable targets. Your strongest weapon is learning to recognise opportunities before they appear.',
  },
];

export const NovaGuide: React.FC<NovaGuideProps> = ({
  isBattle = false,
  round = 1,
  movesLeft = 0,
  bestCombo = 0,
}) => {
  const storageKey = 'prismfront_nova_briefing_complete_v1';
  const [open, setOpen] = useState(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(storageKey) !== 'complete';
    } catch {
      return true;
    }
  });
  const [step, setStep] = useState(0);
  const [tipOpen, setTipOpen] = useState(false);

  const fieldTip = useMemo(() => {
    if (!isBattle) {
      return 'Open the Field Manual for your first deployment briefing. Then choose a doctrine and enter the frontier.';
    }
    if (movesLeft > 0 && movesLeft <= 3) {
      return 'Low move reserve. Prioritise the objective over raw score, and check whether a special can complete several tasks at once.';
    }
    if (bestCombo >= 4) {
      return 'Excellent chain, Commander. Look for special-to-special interactions to turn that momentum into a breakthrough.';
    }
    if (round > 1) {
      return `Sector ${round}: inspect the mission and threats before spending your first move. Build around what this sector asks of you.`;
    }
    return 'Start with a move that creates a follow-up opportunity. A cascade can turn one move into several waves of progress.';
  }, [isBattle, round, movesLeft, bestCombo]);

  const closeBriefing = () => {
    setOpen(false);
    try {
      localStorage.setItem(storageKey, 'complete');
    } catch {
      // The guide remains usable if storage is unavailable.
    }
  };

  const reopenBriefing = () => {
    setStep(0);
    setOpen(true);
  };

  return (
    <>
      <div className="nova-guide-dock" aria-live="polite">
        {tipOpen && <div className="nova-tip-bubble">
          <span className="nova-tip-label"><Lightbulb size={12} /> NOVA / FIELD TIP</span>
          <span>{fieldTip}</span>
        </div>}
        <button
          type="button"
          className="nova-orb-button"
          onClick={() => { setTipOpen((value) => !value); reopenBriefing(); }}
          aria-expanded={tipOpen}
          aria-label="Open NOVA tactical guide"
          title="Ask NOVA for guidance"
        >
          <span className="nova-orb-core"><span /></span>
          <span className="nova-orb-label">NOVA</span>
        </button>
      </div>

      {open && (
        <div className="nova-modal-backdrop" role="presentation">
          <section className="nova-modal" role="dialog" aria-modal="true" aria-labelledby="nova-title">
            <button type="button" className="nova-close" onClick={closeBriefing} aria-label="Close briefing">
              <X size={18} />
            </button>
            <div className="nova-modal-topline">
              <div className="nova-avatar-large"><span className="nova-orb-core"><span /></span></div>
              <div>
                <div className="nova-kicker">PRISMFRONT COMMAND NETWORK</div>
                <div className="nova-name">NOVA <span>TACTICAL AI</span></div>
                <div className="nova-status"><i /> CONNECTION SECURE · FIELD SUPPORT ONLINE</div>
              </div>
            </div>
            <div className="nova-progress" aria-label={`Briefing step ${step + 1} of ${GUIDE_STEPS.length}`}>
              {GUIDE_STEPS.map((item, index) => (
                <span key={item.tag} className={index <= step ? 'is-active' : ''} />
              ))}
            </div>
            <div className="nova-step-tag">{GUIDE_STEPS[step].tag}</div>
            <h2 id="nova-title">{GUIDE_STEPS[step].title}</h2>
            <p className="nova-step-body">{GUIDE_STEPS[step].body}</p>
            <div className="nova-advice">
              <Lightbulb size={16} />
              <p><strong>TACTICAL ADVICE</strong>{GUIDE_STEPS[step].tip}</p>
            </div>
            <div className="nova-modal-footer">
              <button type="button" className="nova-skip" onClick={closeBriefing}>SKIP BRIEFING</button>
              <div className="nova-step-count">{String(step + 1).padStart(2, '0')} / {String(GUIDE_STEPS.length).padStart(2, '0')}</div>
              <button
                type="button"
                className="nova-next"
                onClick={() => step === GUIDE_STEPS.length - 1 ? closeBriefing() : setStep((current) => current + 1)}
              >
                {step === GUIDE_STEPS.length - 1 ? 'DEPLOY' : 'NEXT INTEL'} <ChevronRight size={16} />
              </button>
            </div>
            <button type="button" className="nova-restart" onClick={reopenBriefing}>
              <RotateCcw size={12} /> RESTART FIELD MANUAL
            </button>
          </section>
        </div>
      )}
    </>
  );
};
