import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { christmasAudio } from '../audio/christmasAudio';
import type { WishCardData } from '../types/christmas';
import { EnvelopeLetter } from './EnvelopeLetter';
import { OpenedCardPopUpMotif } from './WishCardOrnaments';

interface WishCard3DProps {
  card: WishCardData;
  isOpen: boolean;
  onToggle: (id: string) => void;
  offsetClass?: string;
  recipientName?: string;
  dimmed?: boolean;
}

/**
 * Staggered Christmas wish envelope wrapper connecting `ChristmasWishes` gallery state
 * to the 6-step `EnvelopeLetter` GSAP 3D animation component.
 */
export function WishCard3D({
  card,
  isOpen,
  onToggle,
  offsetClass = '',
  recipientName = '',
  dimmed = false,
}: WishCard3DProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const trimmedRecipient = recipientName.trim();

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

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

  const handleCopy = async () => {
    const salutationLine = trimmedRecipient ? `Gửi ${trimmedRecipient},\n` : '';
    const textToCopy = `${salutationLine}${card.wishHeading}\n${card.wishVi}\n"${card.wishEn}"`;
    let success = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
        success = true;
      } else {
        success = legacyCopy(textToCopy);
      }
    } catch {
      success = legacyCopy(textToCopy);
    }

    if (success) {
      setCopied(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <div className={offsetClass}>
      <EnvelopeLetter
        title={card.wishHeading}
        content={card.wishVi}
        subtitleEn={card.wishEn}
        badgeLabel={card.label}
        coverTitle={card.coverTitle}
        coverSubtitle={card.coverSubtitle}
        signature={card.signature}
        recipientName={recipientName}
        theme={card.theme}
        isOpen={isOpen}
        dimmed={dimmed}
        buttonAriaLabel={`Mở thư · Mở thiệp ${card.label}`}
        closeAriaLabel={`Đóng ${card.label}`}
        onOpenChange={(nextOpen) => {
          if (nextOpen !== isOpen) {
            christmasAudio.playChime('card');
            onToggle(card.id);
          }
        }}
        renderHeaderEmblem={() => <OpenedCardPopUpMotif theme={card.theme} />}
        renderFooterActions={({ isAccessibleOpen }) => (
          <button
            type="button"
            tabIndex={isAccessibleOpen ? 0 : -1}
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/50 bg-gradient-to-r from-[#8B0000] to-[#A81818] px-3 py-1 text-[10px] font-medium text-[#FFFDF7] shadow-sm transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B0000]"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-[#F6E29D]" strokeWidth={1.7} />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#F6E29D]" strokeWidth={1.5} />
                <span>Sao chép lời chúc</span>
              </>
            )}
          </button>
        )}
      />
    </div>
  );
}
