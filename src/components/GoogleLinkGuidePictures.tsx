import { Check, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { GUIDE_WORDS, guidePictureWords } from "@/lib/googleLinkGuide";

/**
 * The four simplified, drawn Google screens inside the link guide. Plain and
 * grey on purpose: no Google logo, placeholder people only. Rings and number
 * tags show what to press. Decorative (aria-hidden): the step text says it all.
 */

const RING = "rounded-lg outline outline-[3px] outline-offset-2 outline-accent";

function Frame({ children }: { children: ReactNode }) {
  return (
    <div aria-hidden="true" className="relative rounded-xl border border-line bg-surface-2 p-3 text-xs text-fg">
      <p className="mb-1 text-[0.6875rem] uppercase tracking-wider text-muted">{GUIDE_WORDS.frameLabel}</p>
      {children}
    </div>
  );
}

function Tag({ children, className }: { children: ReactNode; className: string }) {
  return (
    <span className={`absolute rounded-full bg-accent px-2 py-0.5 text-[0.6875rem] font-extrabold text-accent-fg ${className}`}>
      {children}
    </span>
  );
}

function Avatar({ letter }: { letter: string }) {
  return (
    <span className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-line text-xs font-bold text-fg">
      {letter}
    </span>
  );
}

export function GoogleLinkGuidePicture({ step, address }: { step: number; address: string }) {
  const words = guidePictureWords(address);

  if (step === 0) {
    return (
      <Frame>
        <p className="mb-1 text-[0.9375rem] font-bold">{words.chooseAccount}</p>
        <div className={`flex items-center gap-2 border-t border-line p-2 ${RING}`}>
          <Avatar letter="J" />
          <span>
            {words.accountName}
            <br />
            <span className="text-muted">{words.accountEmail}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 border-t border-line p-2">
          <Avatar letter="W" />
          <span>
            {words.workName}
            <br />
            <span className="text-muted">{words.workEmail}</span>
          </span>
        </div>
        <p className="border-t border-line p-2 text-muted">{words.another}</p>
        <Tag className="right-3 top-12">{words.tap}</Tag>
      </Frame>
    );
  }

  if (step === 1) {
    return (
      <Frame>
        <p className="mb-1 text-[0.9375rem] font-bold">{words.warnTitle}</p>
        <p className="mb-2 text-muted">{words.warnBody}</p>
        <div className="flex items-center justify-between">
          <span className={`px-1 py-0.5 font-bold text-accent ${RING}`}>{words.advanced}</span>
          <span className="rounded-full bg-fg px-3 py-1.5 font-bold text-bg">{words.backToSafety}</span>
        </div>
        <div className="mt-2 border-t border-line pt-2">
          <span className={`inline-block px-1 py-0.5 font-bold text-accent ${RING}`}>{words.goUnsafe}</span>
        </div>
        <Tag className="left-24 top-[4.75rem]">1</Tag>
        <Tag className="bottom-2 right-3">2</Tag>
      </Frame>
    );
  }

  if (step === 2) {
    return (
      <Frame>
        <p className="mb-1 text-[0.9375rem] font-bold">{words.wantsAccess}</p>
        {[words.boxCalendars, words.boxEvents].map((label) => (
          <div key={label} className="flex items-start gap-2 py-1">
            <span className="mt-0.5 flex h-4 w-4 flex-none items-center justify-center rounded bg-accent text-accent-fg">
              <Check size={12} strokeWidth={3} />
            </span>
            <span>{label}</span>
          </div>
        ))}
        <div className="mt-1 text-right">
          <span className={`inline-block rounded-full bg-fg px-3 py-1.5 font-bold text-bg ${RING}`}>{words.continueLabel}</span>
        </div>
        <Tag className="bottom-3 left-3">{words.tapContinue}</Tag>
      </Frame>
    );
  }

  return (
    <div aria-hidden="true" className="rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-fg">
      <p className="py-1.5 font-bold">{words.accountEmail}</p>
      {[words.calendarOne, words.calendarTwo].map((name) => (
        <div key={name} className="flex min-h-12 items-center justify-between border-t border-line">
          <b>{name}</b>
          <span className="flex items-center text-muted">
            {words.notSynced}
            <ChevronRight size={16} />
          </span>
        </div>
      ))}
    </div>
  );
}
