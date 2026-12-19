import { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { WISHES_COPY, WISH_CARDS } from '../data/christmasContent';
import { WishCard3D } from './WishCard3D';

function readUrlRecipient(): string {
  if (typeof window === 'undefined') return '';
  return (new URLSearchParams(window.location.search).get('to') ?? '').trim().slice(0, 24);
}

/**
 * Staggered gallery of 4 handcrafted 3D hinged Christmas wishing cards.
 */
export function ChristmasWishes() {
  const [openCardIds, setOpenCardIds] = useState<string[]>([]);
  const recipientName = useMemo(() => readUrlRecipient(), []);

  const toggleCard = (id: string) => {
    setOpenCardIds((prev) => (prev.includes(id) ? [] : [id]));
  };

  return (
    <section
      id="wishes"
      aria-label="Christmas Wishes"
      className="relative z-30 mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-28"
    >
      <div className="mx-auto max-w-3xl text-center">
        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#D4AF37]">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
          <span>{WISHES_COPY.eyebrow}</span>
          <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
        </div>

        <h2 className="mt-3 font-display text-2xl font-semibold tracking-[0.1em] text-gold-foil sm:text-4xl">
          {WISHES_COPY.heading}
        </h2>

        <p className="mx-auto mt-5 max-w-2xl text-sm font-light leading-relaxed text-[#FFFDF7]/85 sm:text-base">
          {WISHES_COPY.introVi}
        </p>
      </div>

      {/* Staggered asymmetric 2-column showcase of hanging Christmas stockings & envelopes */}
      <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-x-10 md:gap-y-16 md:pb-14">
        {WISH_CARDS.map((card, index) => {
          const isOpen = openCardIds.includes(card.id);
          return (
            <WishCard3D
              key={card.id}
              card={card}
              isOpen={isOpen}
              onToggle={toggleCard}
              recipientName={recipientName}
              dimmed={openCardIds.length > 0 && !isOpen}
              offsetClass={index % 2 === 1 ? 'md:translate-y-10' : ''}
            />
          );
        })}
      </div>
    </section>
  );
}
