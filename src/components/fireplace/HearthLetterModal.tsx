import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronLeft, ChevronRight, Copy, Sparkles, X } from 'lucide-react';
import type { WishCardData, WishCardTheme } from '../../types/christmas';
import { HEARTH_PALETTE } from './fireplaceConfig';

const SEAL_PALETTE: Record<WishCardTheme, { bg: string; ring: string; ink: string }> = {
  'red-velvet': { bg: '#9e141a', ring: '#d4af37', ink: '#fff7d6' },
  emerald: { bg: '#0c5d41', ring: '#d4af37', ink: '#fff7d6' },
  'champagne-gold': { bg: '#b88824', ring: '#fff3c4', ink: '#291704' },
  'snow-pine': { bg: '#1e4b85', ring: '#93c5fd', ink: '#eff6ff' },
};

interface HearthLetterModalProps {
  cards: WishCardData[];
  activeIndex: number | null;
  openedIds: string[];
  recipientName?: string;
  onClose: () => void;
  onSelectIndex: (index: number) => void;
}

/**
 * Aged cream parchment letter modal with theme wax seal, Playfair heading,
 * Cormorant Garamond ~130-word hearth prose, accompanying gift wish, Prev/Next
 * navigation, progress dots, clipboard copy, and `Người Giữ Lò Sưởi` signature.
 */
export function HearthLetterModal({
  cards,
  activeIndex,
  openedIds,
  recipientName = '',
  onClose,
  onSelectIndex,
}: HearthLetterModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isOpen = activeIndex !== null && activeIndex >= 0 && activeIndex < cards.length;
  const card = isOpen ? cards[activeIndex] : null;
  const trimmedRecipient = recipientName.trim();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft') {
        onSelectIndex((activeIndex - 1 + cards.length) % cards.length);
      } else if (e.key === 'ArrowRight') {
        onSelectIndex((activeIndex + 1) % cards.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIndex, cards.length, isOpen, onClose, onSelectIndex]);

  const legacyCopy = (text: string): boolean => {
    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(helper);
      return ok;
    } catch {
      return false;
    }
  };

  const handleCopy = async (target: WishCardData) => {
    const salutation = trimmedRecipient ? `Gửi ${trimmedRecipient},\n` : '';
    const text = `${salutation}${target.wishHeading}\n${target.wishVi}\nĐiều ước: ${target.wishGift}\n"${target.wishEn}"\n— ${target.signature}`;
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        ok = legacyCopy(text);
      }
    } catch {
      ok = legacyCopy(text);
    }
    if (ok) {
      setCopiedId(target.id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const modalContent = (
    <div
      aria-hidden={!isOpen}
      onClick={isOpen ? onClose : undefined}
      className={
        isOpen
          ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md transition-opacity sm:p-6'
          : 'invisible pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4 opacity-0 sm:p-6'
      }
    >
      {card && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Bức thư bên lò sưởi: ${card.wishHeading}`}
          onClick={(e) => e.stopPropagation()}
          style={{ backgroundColor: HEARTH_PALETTE.cream }}
          className="relative max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-[24px] border-2 border-[#d4af37]/75 bg-[radial-gradient(circle_at_85%_12%,rgba(255,212,126,0.28),transparent_48%),linear-gradient(180deg,#fffaf0_0%,#f6e8cf_100%)] p-6 text-[#2b1810] shadow-[0_32px_80px_rgba(0,0,0,0.85),0_0_45px_rgba(255,180,84,0.24)] sm:p-8"
        >
          {/* Decorative Corner Lines */}
          <div className="pointer-events-none absolute inset-3 rounded-[18px] border border-[#b88920]/35" />

          {/* Header: Theme Wax Seal + Playfair Heading + Close */}
          <div className="relative z-10 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 shadow-md"
                style={{
                  backgroundColor: SEAL_PALETTE[card.theme].bg,
                  borderColor: SEAL_PALETTE[card.theme].ring,
                  color: SEAL_PALETTE[card.theme].ink,
                }}
              >
                <span className="text-lg font-bold">{card.symbol}</span>
              </div>
              <div>
                <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[#7c3a28]">
                  {card.label} · {card.coverTitle}
                </span>
                <h3 className="mt-0.5 font-editorial text-2xl font-bold leading-tight text-[#1e110a] sm:text-[1.75rem]">
                  {card.wishHeading}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bức thư"
              className="rounded-full border border-[#7c3a28]/35 bg-[#fffdf7] p-2 text-[#7c3a28] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c3a28]"
            >
              <X className="h-4 w-4" strokeWidth={1.8} />
            </button>
          </div>

          <div className="my-4 h-px bg-gradient-to-r from-[#d4af37]/80 via-[#7c3a28]/25 to-transparent" />

          {trimmedRecipient && (
            <p className="mb-2 font-script text-2xl font-semibold text-[#8b0000]">
              Gửi tặng {trimmedRecipient},
            </p>
          )}

          {/* ~130-Word Hearth Letter Copy in Cormorant Garamond */}
          <p className="font-cormorant text-[18px] font-medium leading-[1.68] text-[#2e1b12] sm:text-[19.5px]">
            {card.wishVi}
          </p>

          {/* Accompanying Wish Callout */}
          <div className="mt-4 rounded-xl border border-[#d4af37]/55 bg-[#fffdf7]/72 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-[#7c3a28]">
              <Sparkles className="h-3 w-3 text-[#d4af37]" />
              <span>Điều ước gửi kèm</span>
            </div>
            <p className="mt-1 font-cormorant text-[16.5px] font-semibold italic leading-snug text-[#4a2614]">
              {card.wishGift}
            </p>
            <p className="mt-1 font-editorial text-xs italic text-[#7a5429]">
              &ldquo;{card.wishEn}&rdquo;
            </p>
          </div>

          {/* Handwritten Signature & Copy Action */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#d4af37]/40 pt-4">
            <div>
              <span className="block font-script text-2xl font-bold leading-none text-[#8b0000]">
                {card.signature}
              </span>
              <span className="mt-1 block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#7c582b]">
                Bên Lò Sưởi Ấm · 2026
              </span>
            </div>

            <button
              type="button"
              tabIndex={isOpen ? 0 : -1}
              onClick={() => void handleCopy(card)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d4af37]/60 bg-gradient-to-r from-[#8b0000] to-[#7c3a28] px-3.5 py-1.5 text-xs font-medium text-[#fffdf7] shadow-sm transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8b0000]"
            >
              {copiedId === card.id ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#3ecf8e]" />
                  <span>Đã sao chép</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#ffd47e]" />
                  <span>Sao chép lời chúc</span>
                </>
              )}
            </button>
          </div>

          {/* Footer Prev/Next Buttons + Progress Dots */}
          <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#d4af37]/30 pt-3.5">
            <button
              type="button"
              onClick={() => onSelectIndex(((activeIndex ?? 0) - 1 + cards.length) % cards.length)}
              className="inline-flex items-center gap-1 rounded-full border border-[#7c3a28]/30 bg-[#fffdf7] px-3 py-1.5 text-xs font-semibold text-[#5a291a] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Thư trước</span>
            </button>

            <div className="flex items-center gap-2" aria-label="Tiến độ đọc 4 lá thư">
              {cards.map((c, idx) => {
                const isActive = idx === activeIndex;
                const done = openedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Chọn ${c.coverTitle}`}
                    onClick={() => onSelectIndex(idx)}
                    className={`h-2.5 rounded-full transition-all ${
                      isActive
                        ? 'w-7 bg-[#7c3a28]'
                        : done
                          ? 'w-2.5 bg-[#3ecf8e]'
                          : 'w-2.5 bg-[#d4af37]/45 hover:bg-[#d4af37]'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onSelectIndex(((activeIndex ?? 0) + 1) % cards.length)}
              className="inline-flex items-center gap-1 rounded-full border border-[#7c3a28]/30 bg-[#fffdf7] px-3 py-1.5 text-xs font-semibold text-[#5a291a] transition-colors hover:bg-[#7c3a28] hover:text-[#fffdf7]"
            >
              <span>Thư sau</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Hidden accessible copy buttons when modal is closed remain compatible with tabIndex=-1 queries
  const hiddenCopyFallback = !isOpen && (
    <div aria-hidden="true" className="hidden">
      {cards.map((c) => (
        <button key={c.id} type="button" tabIndex={-1} onClick={() => void handleCopy(c)}>
          Sao chép lời chúc {c.coverTitle}
        </button>
      ))}
    </div>
  );

  return (
    <>
      {hiddenCopyFallback}
      {typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent}
    </>
  );
}
