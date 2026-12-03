'use client';

import { RefObject, useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Download,
  FileCheck2,
  Phone,
  RotateCcw,
  Send,
} from 'lucide-react';
import type {
  CalendarSlotStatus,
  ChatTurnMessage,
  ConfirmedDeal,
  DealDraft,
} from '@/lib/types';

function formatInr(amount?: number): string {
  if (typeof amount !== 'number' || Number.isNaN(amount) || amount <= 0) return '—';
  return `₹${amount.toLocaleString('en-IN')}`;
}

const STAGE_LABEL: Record<DealDraft['dealStage'], string> = {
  exploring: 'Exploring Scope',
  negotiating: 'Negotiating Deal',
  ready_to_lock: 'Ready to Lock',
  locked: 'Deal Locked',
};

const INITIAL_GREETING: ChatTurnMessage = {
  id: 'welcome',
  role: 'model',
  text: 'Namaskaram! Welcome to Rudra Studios. Skip static packages—tell me about your upcoming wedding, pre-wedding, or event, the dates you have in mind, and your comfortable budget. We will craft and negotiate a custom shoot deal right here.',
  timestamp: '',
};

const STARTER_PROMPTS = [
  'My sister’s wedding is on 2027-02-14 in Rajahmundry. Budget is ₹80,000—can we include candid + drone?',
  'Bro next month pre-wedding shoot ki Godavari riverbank lo entha avuthundi? Around ₹26k lo cheyyandi.',
  'Need 2-day Telugu wedding coverage on 2027-03-06 and 2027-03-07. Let’s work out a custom deal.',
];

interface DealConciergeWorkbenchProps {
  input: string;
  onInputChange: (nextValue: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  onDealLocked?: (deal: ConfirmedDeal) => void;
}

export default function DealConciergeWorkbench({
  input,
  onInputChange,
  inputRef,
  onDealLocked,
}: DealConciergeWorkbenchProps) {
  const [messages, setMessages] = useState<ChatTurnMessage[]>([INITIAL_GREETING]);
  const [dealDraft, setDealDraft] = useState<DealDraft | null>(null);
  const [confirmedDeal, setConfirmedDeal] = useState<ConfirmedDeal | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(1);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isSending]);

  async function sendMessage(overrideText?: string) {
    const text = (overrideText ?? input).trim();
    if (!text || isSending) return;

    setErrorMessage(null);
    seqRef.current += 1;
    const userTurn: ChatTurnMessage = {
      id: `u_${seqRef.current}`,
      role: 'user',
      text,
      timestamp: '',
    };

    const nextMessages = [...messages, userTurn];
    setMessages(nextMessages);
    if (!overrideText) onInputChange('');
    setIsSending(true);

    try {
      const apiMessages = nextMessages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, text: m.text }));

      const res = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: apiMessages,
          currentDraft: dealDraft,
        }),
      });

      const data = (await res.json()) as {
        reply?: string;
        dealDraft?: DealDraft | null;
        confirmedDeal?: ConfirmedDeal | null;
        checkedDates?: CalendarSlotStatus[];
        error?: string;
      };

      if (!res.ok || data.error) {
        throw new Error(data.error || 'Could not reach Rudra Studios Concierge.');
      }

      if (data.dealDraft) {
        setDealDraft(data.dealDraft);
      }

      if (data.confirmedDeal) {
        setConfirmedDeal(data.confirmedDeal);
        onDealLocked?.(data.confirmedDeal);
      }

      seqRef.current += 1;
      const botTurn: ChatTurnMessage = {
        id: `m_${seqRef.current}`,
        role: 'model',
        text: data.reply || 'Let us refine those shoot details together.',
        timestamp: '',
        confirmedDeal: data.confirmedDeal || undefined,
        checkedDates: data.checkedDates && data.checkedDates.length > 0 ? data.checkedDates : undefined,
      };

      setMessages((prev) => [...prev, botTurn]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Network error communicating with concierge.';
      setErrorMessage(msg);
    } finally {
      setIsSending(false);
    }
  }

  function handleReset() {
    setMessages([INITIAL_GREETING]);
    setDealDraft(null);
    setConfirmedDeal(null);
    setErrorMessage(null);
    onInputChange('');
    inputRef.current?.focus();
  }

  function handleDownloadDealSummary() {
    const deal = confirmedDeal;
    if (!deal) return;

    const lines = [
      'RUDRA STUDIOS — CONFIRMED SHOOT DEAL AGREEMENT',
      'Near Gokavaram Bus Stand, Rajahmundry · +91 9281152223',
      '================================================',
      `Deal ID: ${deal.dealId}`,
      `Client: ${deal.clientName} (${deal.phone})`,
      `Event: ${deal.eventType}`,
      `Shoot Dates: ${deal.eventDates.join(', ')}`,
      `Venue: ${deal.venue}`,
      '',
      'NEGOTIATED DELIVERABLES:',
      ...deal.deliverables.map((d) => `- ${d.item}: ${d.detail}`),
      '',
      ...(deal.complimentaryExtras.length > 0
        ? ['COMPLIMENTARY VALUE-ADDS:', ...deal.complimentaryExtras.map((e) => `+ ${e}`), '']
        : []),
      `Standard Value: ${formatInr(deal.standardValueInr)}`,
      `Final Negotiated Deal: ${formatInr(deal.negotiatedPriceInr)}`,
      `Booking Advance (${deal.advancePercent}%): ${formatInr(deal.advanceAmountInr)}`,
      '',
      `Notes: ${deal.summaryNote}`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${deal.dealId}-Rudra-Studios-Deal.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const savings =
    dealDraft?.standardValueInr &&
    dealDraft?.negotiatedPriceInr &&
    dealDraft.standardValueInr > dealDraft.negotiatedPriceInr
      ? dealDraft.standardValueInr - dealDraft.negotiatedPriceInr
      : 0;

  const advanceAmount =
    dealDraft?.negotiatedPriceInr && dealDraft.negotiatedPriceInr > 0
      ? Math.round((dealDraft.negotiatedPriceInr * (dealDraft.advancePercent || 30)) / 100)
      : 0;

  return (
    <section id="deal-desk" className="py-16 border-t border-neutral-200 bg-white">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#C81E1E] mb-2">
              Conversational Deal Desk
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-neutral-900">
              Negotiate directly in chat — watch your deal build live
            </h2>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 hover:text-neutral-900 transition-colors self-start md:self-auto py-2 px-3 rounded-lg border border-neutral-200 hover:border-neutral-300 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Negotiation
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Column: Conversational Chat Thread */}
          <div className="lg:col-span-7 flex flex-col border border-neutral-200 rounded-2xl bg-[#FAF9F7] overflow-hidden min-h-[580px] max-h-[680px]">
            <div className="px-6 py-4 bg-[#C81E1E] text-white flex items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold tracking-tight">
                  Rudra Studios AI Concierge
                </h3>
                <p className="text-xs text-white/85">
                  English · తెలుగు · Tanglish · Live Date & Budget Negotiation
                </p>
              </div>
              <a
                href="tel:+919281152223"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-white/95 hover:text-white underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                <Phone className="w-3.5 h-3.5" />
                Koushik
              </a>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-[#C81E1E] text-white'
                        : 'bg-white text-neutral-900 border border-neutral-200'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {msg.checkedDates && msg.checkedDates.length > 0 && (
                    <div className="mt-2 max-w-[85%] bg-white border border-neutral-200 rounded-xl px-4 py-2.5 text-xs text-neutral-700 space-y-1">
                      <div className="flex items-center gap-1.5 font-medium text-neutral-900">
                        <CalendarCheck className="w-3.5 h-3.5 text-[#C81E1E]" />
                        Studio Calendar Check
                      </div>
                      {msg.checkedDates.map((slot) => (
                        <div key={slot.date} className="flex items-center gap-2 font-mono">
                          <span>{slot.date}</span>
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              slot.status === 'OPEN'
                                ? 'text-emerald-700 font-semibold'
                                : slot.status === 'LIMITED'
                                  ? 'text-amber-700 font-semibold'
                                  : 'text-[#C81E1E] font-semibold'
                            }
                          >
                            {slot.status}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-neutral-500">
                            {slot.maxCrews - slot.bookedCrews} of {slot.maxCrews} crews free
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {msg.confirmedDeal && (
                    <div className="mt-2 max-w-[85%] bg-white border border-emerald-200 rounded-xl px-4 py-3 text-xs text-neutral-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4" />
                        Deal Locked · {msg.confirmedDeal.dealId}
                      </div>
                      <p className="text-neutral-600">
                        Dates blocked for {msg.confirmedDeal.clientName} at{' '}
                        <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                          {formatInr(msg.confirmedDeal.negotiatedPriceInr)}
                        </span>
                        . Advance due: {formatInr(msg.confirmedDeal.advanceAmountInr)}.
                      </p>
                    </div>
                  )}
                </div>
              ))}

              {isSending && (
                <div className="flex items-start">
                  <div className="bg-white border border-neutral-200 rounded-2xl px-4 py-3 text-sm text-neutral-500">
                    Reviewing calendar and tailoring deal terms...
                  </div>
                </div>
              )}

              {errorMessage && (
                <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-xs text-[#C81E1E]">
                  {errorMessage}
                </div>
              )}

              <div ref={threadEndRef} />
            </div>

            {messages.length === 1 && (
              <div className="px-6 pb-3 flex flex-col gap-2">
                <p className="text-xs text-neutral-500">Try negotiating naturally:</p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="text-left text-xs text-neutral-700 bg-white border border-neutral-200 hover:border-[#C81E1E] hover:text-neutral-900 rounded-lg px-3 py-2 transition-colors"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
              className="p-4 bg-white border-t border-neutral-200 flex items-center gap-3"
            >
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => onInputChange(e.target.value)}
                placeholder="Tell us your event, dates, and target budget (English / Telugu)..."
                disabled={isSending}
                className="flex-1 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none px-2 py-2"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#C81E1E] text-white text-sm font-medium rounded-lg hover:bg-[#A81616] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
              >
                <span>Send</span>
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Right Column: Live Negotiated Deal Sheet */}
          <div className="lg:col-span-5 border border-neutral-200 rounded-2xl bg-white p-6 md:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-neutral-200">
                <div>
                  <p className="text-xs text-neutral-500 mb-1">Live Custom Proposal</p>
                  <h3 className="font-display text-2xl font-semibold text-neutral-900">
                    {confirmedDeal
                      ? `Deal ${confirmedDeal.dealId}`
                      : dealDraft?.eventType || 'Your Custom Shoot Deal'}
                  </h3>
                </div>
                <span
                  className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                    dealDraft?.dealStage === 'locked'
                      ? 'text-emerald-700'
                      : dealDraft?.dealStage === 'ready_to_lock' || dealDraft?.dealStage === 'negotiating'
                        ? 'text-[#C81E1E]'
                        : 'text-neutral-500'
                  }`}
                >
                  {dealDraft ? STAGE_LABEL[dealDraft.dealStage] : 'Awaiting Chat'}
                </span>
              </div>

              {!dealDraft ? (
                <div className="py-12 space-y-4">
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Nothing to select from static menus. As you chat with our studio concierge about your dates, priorities, and budget, this sheet fills in automatically with:
                  </p>
                  <ul className="space-y-3 text-sm text-neutral-700 pt-2">
                    <li className="flex items-start gap-2.5">
                      <FileCheck2 className="w-4 h-4 text-[#C81E1E] mt-0.5 shrink-0" />
                      <span>Tailored crew & camera deliverables matched to your event</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileCheck2 className="w-4 h-4 text-[#C81E1E] mt-0.5 shrink-0" />
                      <span>Real-time Rajahmundry muhurtham crew availability</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <FileCheck2 className="w-4 h-4 text-[#C81E1E] mt-0.5 shrink-0" />
                      <span>Live negotiated pricing, savings & complimentary extras</span>
                    </li>
                  </ul>
                </div>
              ) : (
                <div className="py-6 space-y-6">
                  <div className="grid grid-cols-2 gap-y-4 gap-x-6 text-sm pb-5 border-b border-neutral-100">
                    <div>
                      <p className="text-xs text-neutral-500 mb-0.5">Client</p>
                      <p className="font-medium text-neutral-900">
                        {dealDraft.clientName || 'Confirm in chat'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500 mb-0.5">Phone / WhatsApp</p>
                      <p className="font-mono text-xs text-neutral-900 tabular-nums pt-0.5">
                        {dealDraft.phone || 'Pending'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500 mb-0.5">Shoot Date(s)</p>
                      <p className="font-mono text-xs text-neutral-900 tabular-nums pt-0.5">
                        {dealDraft.eventDates.length > 0
                          ? dealDraft.eventDates.join(', ')
                          : 'Discussing'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-neutral-500 mb-0.5">Venue / City</p>
                      <p className="font-medium text-neutral-900">
                        {dealDraft.venue || 'Rajahmundry'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs text-neutral-500 mb-3">Negotiated Deliverables</p>
                    <ul className="space-y-3">
                      {dealDraft.deliverables.map((item, idx) => (
                        <li key={`${item.item}-${idx}`} className="text-sm">
                          <p className="font-medium text-neutral-900">{item.item}</p>
                          {item.detail && (
                            <p className="text-xs text-neutral-500 mt-0.5">{item.detail}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {dealDraft.complimentaryExtras.length > 0 && (
                    <div className="pt-4 border-t border-neutral-100">
                      <p className="text-xs text-[#C81E1E] font-medium mb-2">
                        Complimentary Studio Extras
                      </p>
                      <ul className="space-y-1.5 text-xs text-neutral-700">
                        {dealDraft.complimentaryExtras.map((extra) => (
                          <li key={extra}>+ {extra}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {dealDraft && (
              <div className="pt-5 border-t border-neutral-200 space-y-4">
                <div className="space-y-2 text-sm">
                  {dealDraft.standardValueInr && dealDraft.standardValueInr > 0 && (
                    <div className="flex items-center justify-between text-neutral-500">
                      <span>Standard Studio Value</span>
                      <span className="font-mono tabular-nums line-through">
                        {formatInr(dealDraft.standardValueInr)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline justify-between">
                    <span className="font-medium text-neutral-900">Negotiated Deal Total</span>
                    <span className="font-mono text-2xl font-semibold text-[#C81E1E] tabular-nums">
                      {formatInr(dealDraft.negotiatedPriceInr)}
                    </span>
                  </div>
                  {savings > 0 && (
                    <div className="flex items-center justify-between text-xs text-emerald-700">
                      <span>Custom Negotiation Savings</span>
                      <span className="font-mono tabular-nums">-{formatInr(savings)}</span>
                    </div>
                  )}
                  {advanceAmount > 0 && (
                    <div className="flex items-center justify-between text-xs text-neutral-600 pt-1">
                      <span>{dealDraft.advancePercent || 30}% Advance to Lock Dates</span>
                      <span className="font-mono tabular-nums font-medium text-neutral-900">
                        {formatInr(advanceAmount)}
                      </span>
                    </div>
                  )}
                </div>

                {confirmedDeal ? (
                  <button
                    type="button"
                    onClick={handleDownloadDealSummary}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    Download Deal Confirmation
                  </button>
                ) : (
                  <p className="text-xs text-neutral-500 leading-relaxed">
                    Happy with these terms? Simply confirm in chat with your name and phone number to lock your dates.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
