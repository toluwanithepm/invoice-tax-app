'use client';
import * as D from '@radix-ui/react-dialog';
import { Check, Link2, Mail, X } from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/lib/hooks';
import { cn } from '@/lib/utils';

/* ---------- Small product previews, one per slide ---------- */

function Paper({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('rounded-lg border border-line bg-surface p-3 text-[11px] leading-tight', className)}>{children}</div>;
}

function ApprovedPill() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-medium text-brand-700 ring-1 ring-brand-200">
      <Check className="size-3" strokeWidth={2.5} aria-hidden />
      Approved by NRS
    </span>
  );
}

function IntroPreview() {
  return (
    <Paper className="w-60">
      <div className="flex items-start justify-between">
        <div>
          <div className="font-mono text-subtle">INV-0042</div>
          <div className="mt-0.5 font-medium text-ink">Adebayo Foods Ltd</div>
        </div>
        <ApprovedPill />
      </div>
      <div className="mt-3 flex items-end justify-between border-t border-line pt-2">
        <span className="text-subtle">Total</span>
        <span className="text-sm font-semibold tabular-nums text-ink">₦215,000.00</span>
      </div>
    </Paper>
  );
}

function CreatePreview() {
  const rows = [
    ['Rice, 50kg bag × 4', '₦160,000'],
    ['Delivery', '₦40,000'],
  ];
  return (
    <Paper className="w-64">
      {rows.map(([a, b]) => (
        <div key={a} className="flex justify-between py-1 text-muted">
          <span>{a}</span>
          <span className="tabular-nums">{b}</span>
        </div>
      ))}
      <div className="flex justify-between border-t border-dashed border-line-strong py-1 text-muted">
        <span>VAT 7.5%</span>
        <span className="tabular-nums">₦15,000</span>
      </div>
      <div className="flex justify-between pt-1 font-semibold text-ink">
        <span>Total</span>
        <span className="tabular-nums">₦215,000</span>
      </div>
    </Paper>
  );
}

function QrMark() {
  // A fixed, QR-ish pattern; decorative only.
  const on = '1110111 1010101 1110111 0001000 1101011 0110110 1011101'.split(' ');
  return (
    <div className="grid grid-cols-7 gap-px rounded-sm border border-line p-1" aria-hidden>
      {on.join('').split('').map((c, n) => (
        <span key={n} className={cn('size-1.5', c === '1' ? 'bg-ink' : 'bg-transparent')} />
      ))}
    </div>
  );
}

function ApprovePreview() {
  return (
    <Paper className="flex w-64 items-center gap-3">
      <QrMark />
      <div className="min-w-0 flex-1">
        <ApprovedPill />
        <div className="mt-2 text-subtle">IRN</div>
        <div className="truncate font-mono text-ink">INV0042-94F1A2C7</div>
      </div>
    </Paper>
  );
}

function SendPreview() {
  return (
    <div className="w-64 space-y-2">
      <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-[#dcf8c6] px-3 py-2 text-[11px] text-ink">
        Hi, here is invoice INV-0042 for ₦215,000.
        <div className="mt-1 flex items-center gap-1 text-brand-700 underline">
          <Link2 className="size-3" aria-hidden />
          View invoice &amp; PDF
        </div>
      </div>
      <div className="flex gap-2">
        {[
          { label: 'WhatsApp', icon: null },
          { label: 'Email', icon: Mail },
          { label: 'Copy link', icon: Link2 },
        ].map(({ label, icon: I }) => (
          <span key={label} className="inline-flex items-center gap-1 rounded-md border border-line bg-surface px-2 py-1 text-[10px] text-muted">
            {I && <I className="size-3" aria-hidden />}
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

function VatPreview() {
  const bars = [38, 52, 44, 70, 61, 84];
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return (
    <Paper className="w-64">
      <div className="flex items-baseline justify-between">
        <span className="text-subtle">VAT collected · Dec</span>
        <span className="text-sm font-semibold tabular-nums text-ink">₦96,450</span>
      </div>
      <div className="mt-3 flex h-14 items-end gap-2">
        {bars.map((h, n) => (
          <div key={n} className={cn('flex-1 rounded-sm', n === bars.length - 1 ? 'bg-brand-600' : 'bg-line-strong')} style={{ height: `${h}%` }} />
        ))}
      </div>
      <div className="mt-1 flex gap-2 text-[9px] text-subtle">
        {months.map((m) => (
          <span key={m} className="flex-1 text-center">
            {m}
          </span>
        ))}
      </div>
    </Paper>
  );
}

const SLIDES = [
  {
    preview: IntroPreview,
    title: 'Welcome to E-Invoice',
    body: 'Every business invoice now has to be approved by NRS before it counts for tax. We take care of that for you. Here is how it works.',
  },
  {
    preview: CreatePreview,
    title: 'Create an invoice',
    body: 'Pick a customer and add what you sold. VAT is worked out for you, and your draft saves as you type.',
  },
  {
    preview: ApprovePreview,
    title: 'NRS approves it in seconds',
    body: 'We check for common mistakes, then send it off. Approved invoices get an IRN and QR code that prove they are genuine.',
  },
  {
    preview: SendPreview,
    title: 'Send it and get paid',
    body: 'Share by WhatsApp, email or link. Your customer gets a clean page with a PDF. Mark it paid when the money arrives.',
  },
  {
    preview: VatPreview,
    title: 'Your VAT return, ready',
    body: 'Approved invoices add up in VAT & reports, ready for your monthly return. You can invite your accountant too.',
  },
];

const OPEN_EVENT = 'einv:open-tour';
/** Re-open the tour from anywhere (e.g. the Help centre). */
export const openWelcomeTour = () => window.dispatchEvent(new Event(OPEN_EVENT));

/** Short, skippable, shown once per person; replayable from Help. */
export function WelcomeTour() {
  const me = useMe();
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const key = me.data ? `einv:tour:v1:${me.data.id}` : null;

  useEffect(() => {
    if (!key) return;
    try {
      if (!localStorage.getItem(key)) setOpen(true);
    } catch {
      /* storage unavailable: don't show */
    }
  }, [key]);

  useEffect(() => {
    const h = () => {
      setI(0);
      setOpen(true);
    };
    window.addEventListener(OPEN_EVENT, h);
    return () => window.removeEventListener(OPEN_EVENT, h);
  }, []);

  function close() {
    setOpen(false);
    try {
      if (key) localStorage.setItem(key, '1');
    } catch {
      /* ignore */
    }
  }

  const s = SLIDES[i]!;
  const Preview = s.preview;
  const last = i === SLIDES.length - 1;
  return (
    <D.Root open={open} onOpenChange={(o) => !o && close()}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-40 animate-fade-in bg-ink/40" />
        <D.Content className="fixed inset-x-4 top-1/2 z-50 mx-auto max-w-md -translate-y-1/2 animate-rise overflow-hidden rounded-xl border border-line bg-surface shadow-pop">
          <div className="relative flex h-44 items-center justify-center border-b border-line bg-canvas">
            <D.Close className="absolute right-2 top-2 rounded-md p-1.5 text-subtle hover:bg-line hover:text-ink" aria-label="Close tour">
              <X className="size-4" />
            </D.Close>
            <div key={i} className="animate-rise">
              <Preview />
            </div>
          </div>
          <div className="px-6 pb-5 pt-5">
            {i > 0 && <p className="text-xs text-subtle">Step {i} of {SLIDES.length - 1}</p>}
            <D.Title className={cn('text-lg font-semibold text-ink', i > 0 && 'mt-1')}>{s.title}</D.Title>
            <D.Description className="mt-1.5 text-sm leading-relaxed text-muted">{s.body}</D.Description>
            <div className="mt-6 flex items-center justify-between">
              <div className="flex gap-1" aria-hidden>
                {SLIDES.map((_, n) => (
                  <button
                    key={n}
                    type="button"
                    tabIndex={-1}
                    onClick={() => setI(n)}
                    className={cn('h-1 w-5 rounded-full transition-colors', n <= i ? 'bg-brand-600' : 'bg-line-strong')}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                {i > 0 ? (
                  <Button variant="ghost" size="sm" onClick={() => setI(i - 1)}>
                    Back
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={close}>
                    Skip
                  </Button>
                )}
                <Button size="sm" onClick={() => (last ? close() : setI(i + 1))} autoFocus>
                  {last ? 'Get started' : 'Next'}
                </Button>
              </div>
            </div>
          </div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}
