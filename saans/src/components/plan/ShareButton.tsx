'use client';

import { useMemo, useState } from 'react';
import { useCanShare } from '@/hooks/useCanShare';
import { useTransientFlag } from '@/hooks/useTransientFlag';
import { isAbortError } from '@/lib/errors';
import { planToPlainText } from '@/lib/share';
import type { Plan } from '@/lib/schemas';

interface ShareButtonProps {
  plan: Plan;
  locationName: string;
  aqi: number;
}

const BUTTON_BASE = 'flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium';

/** Copy-to-clipboard and native share (WhatsApp, etc.) for a plan. */
export default function ShareButton({ plan, locationName, aqi }: ShareButtonProps) {
  const canShare = useCanShare();
  const [copied, flashCopied] = useTransientFlag();
  const [error, setError] = useState('');
  const text = useMemo(() => planToPlainText(plan, locationName, aqi), [plan, locationName, aqi]);

  const handleCopy = async () => {
    setError('');
    try {
      await navigator.clipboard.writeText(text);
      flashCopied();
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  const handleShare = async () => {
    setError('');
    try {
      await navigator.share({ title: `Saans Air Quality Plan — ${locationName}`, text });
    } catch (err) {
      // The user closing the share sheet is not an error.
      if (!isAbortError(err)) setError('Could not share. Try copying instead.');
    }
  };

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        onClick={handleCopy}
        className={`${BUTTON_BASE} border border-[var(--color-border-strong)] bg-[var(--color-background)] hover:bg-[var(--color-border)]`}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="2" />
          <path
            d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"
            stroke="currentColor"
            strokeWidth="2"
          />
        </svg>
        {copied ? 'Copied!' : 'Copy plain-text summary'}
      </button>

      {canShare && (
        <button
          type="button"
          onClick={handleShare}
          className={`${BUTTON_BASE} bg-green-700 text-white hover:bg-green-800`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="18" cy="5" r="3" stroke="currentColor" strokeWidth="2" />
            <circle cx="6" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            <circle cx="18" cy="19" r="3" stroke="currentColor" strokeWidth="2" />
            <path
              d="M8.59 13.51l6.83 3.98M15.41 6.51l-6.82 3.98"
              stroke="currentColor"
              strokeWidth="2"
            />
          </svg>
          Share with family / WhatsApp
        </button>
      )}

      <p role="status" className="sr-only">
        {copied ? 'Plan copied to clipboard.' : ''}
      </p>
      {error && (
        <p role="alert" className="w-full text-xs text-[var(--color-danger)]">
          {error}
        </p>
      )}
    </div>
  );
}
