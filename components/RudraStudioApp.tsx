'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { motion } from 'motion/react';
import { ArrowRight, MapPin, Phone, Clock } from 'lucide-react';
import heroWeddingImg from '@/src/assets/images/rudra_hero_wedding_1796283926223.jpg';
import DealConciergeWorkbench from '@/components/DealConciergeWorkbench';
import PortfolioGallery from '@/components/PortfolioGallery';
import type { ConfirmedDeal } from '@/lib/types';

export interface CalendarEntry {
  date: string;
  eventType: string;
  clientLabel: string;
  crewsUsed: number;
}

interface RudraStudioAppProps {
  initialDeals: ConfirmedDeal[];
  initialCalendar: CalendarEntry[];
}

export default function RudraStudioApp({
  initialDeals,
  initialCalendar,
}: RudraStudioAppProps) {
  const [chatInput, setChatInput] = useState('');
  const [deals, setDeals] = useState<ConfirmedDeal[]>(initialDeals);
  const [calendar, setCalendar] = useState<CalendarEntry[]>(initialCalendar);
  const chatInputRef = useRef<HTMLInputElement | null>(null);

  async function refreshLedger(lockedDeal: ConfirmedDeal) {
    setDeals((prev) => [lockedDeal, ...prev.filter((d) => d.dealId !== lockedDeal.dealId)]);
    try {
      const res = await fetch('/api/deals');
      if (!res.ok) return;
      const data = (await res.json()) as {
        deals?: ConfirmedDeal[];
        calendar?: CalendarEntry[];
      };
      if (Array.isArray(data.deals)) setDeals(data.deals);
      if (Array.isArray(data.calendar)) setCalendar(data.calendar);
    } catch {
      // Keep optimistic lockedDeal if refresh fails
    }
  }

  function scrollToDealDesk(starterPrompt?: string) {
    if (starterPrompt) {
      setChatInput(starterPrompt);
    }
    const el = document.getElementById('deal-desk');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    setTimeout(() => {
      chatInputRef.current?.focus();
    }, 250);
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7] text-[#141414]">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#"
            className="font-display text-2xl font-semibold tracking-tight text-neutral-900 whitespace-nowrap shrink-0"
          >
            Rudra Studios
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600">
            <a
              href="#deal-desk"
              className="hover:text-neutral-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Deal Desk
            </a>
            <a
              href="#portfolio"
              className="hover:text-neutral-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Portfolio
            </a>
            <a
              href="#closed-deals"
              className="hover:text-neutral-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Closed Deals
            </a>
            <a
              href="#studio-info"
              className="hover:text-neutral-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Studio Info
            </a>
          </nav>

          <button
            type="button"
            onClick={() => scrollToDealDesk()}
            className="px-4 py-2 bg-[#C81E1E] text-white text-xs md:text-sm font-medium rounded-lg hover:bg-[#A81616] transition-colors whitespace-nowrap shrink-0"
          >
            Negotiate Deal
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split */}
        <section className="py-12 md:py-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 flex flex-col justify-center"
              >
                <p className="text-xs font-medium tracking-wide text-[#C81E1E] mb-4">
                  Rajahmundry · Gokavaram Bus Stand · Koushik Kandalam
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-neutral-900 text-balance mb-6">
                  Skip static packages. Negotiate your shoot deal in chat.
                </h1>
                <p className="text-base text-neutral-600 leading-relaxed max-w-xl mb-8">
                  Tell our AI studio concierge about your wedding, pre-wedding, or event—dates, moments that matter, and your budget. We tailor the crew plan, negotiate deliverables live, and lock your shoot dates on the spot.
                </p>
                <div className="flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => scrollToDealDesk()}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#C81E1E] text-white text-sm font-medium rounded-lg hover:bg-[#A81616] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Start Deal Conversation</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <a
                    href="#portfolio"
                    className="text-sm font-medium text-neutral-700 hover:text-neutral-900 underline underline-offset-4 whitespace-nowrap shrink-0"
                  >
                    Explore Studio Work
                  </a>
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-6 relative min-h-[320px] lg:min-h-[440px] rounded-2xl overflow-hidden bg-neutral-200"
              >
                <Image
                  src={heroWeddingImg}
                  alt="Rudra Studios Telugu wedding photography along the Godavari riverbanks"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                  <p className="text-xs text-white/80 mb-1">
                    Wedding Cinema · Godavari Riverfront
                  </p>
                  <p className="font-display text-xl font-medium">
                    Bespoke coverage shaped around your dates and budget
                  </p>
                </div>
              </motion.div>
            </div>

            {/* Full-width 4-column Studio Proof Strip */}
            <div className="mt-14 pt-8 border-t border-neutral-200 grid grid-cols-2 lg:grid-cols-4 gap-8">
              <div>
                <p className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums">
                  &lt; 10 sec
                </p>
                <p className="text-xs text-neutral-600 mt-1">
                  Instant deal & availability response
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums">
                  2 Crews
                </p>
                <p className="text-xs text-neutral-600 mt-1">
                  Concurrent Rajahmundry shoot units
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums">
                  3 Languages
                </p>
                <p className="text-xs text-neutral-600 mt-1">
                  English, తెలుగు, and Tanglish
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-neutral-900 tabular-nums">
                  30% Advance
                </p>
                <p className="text-xs text-neutral-600 mt-1">
                  Locks crew & dates immediately
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Conversational Deal Desk */}
        <DealConciergeWorkbench
          input={chatInput}
          onInputChange={setChatInput}
          inputRef={chatInputRef}
          onDealLocked={refreshLedger}
        />

        {/* Editorial Portfolio */}
        <PortfolioGallery onSelectForChat={(starter) => scrollToDealDesk(starter)} />

        {/* Live Closed Deals & Muhurtham Schedule */}
        <section id="closed-deals" className="py-20 border-t border-neutral-200 bg-white">
          <div className="max-w-6xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
              <div className="lg:col-span-7">
                <p className="text-xs font-medium tracking-wide text-[#C81E1E] mb-2">
                  Live Studio Ledger
                </p>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-neutral-900 mb-6">
                  Recently finalized chat deals
                </h2>

                {deals.length === 0 ? (
                  <p className="text-sm text-neutral-500">
                    No deals locked yet. Start a chat above to finalize your custom booking.
                  </p>
                ) : (
                  <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                    {deals.map((deal) => (
                      <div key={deal.dealId} className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="text-xs text-neutral-500 flex items-center gap-2 mb-1">
                            <span className="font-mono text-neutral-800">{deal.dealId}</span>
                            <span aria-hidden="true">·</span>
                            <span>{deal.eventDates.join(', ')}</span>
                            <span aria-hidden="true">·</span>
                            <span>{deal.venue}</span>
                          </div>
                          <p className="text-base font-medium text-neutral-900">
                            {deal.clientName} — {deal.eventType}
                          </p>
                          <p className="text-xs text-neutral-600 mt-1">
                            {deal.deliverables.map((d) => d.item).join(' · ')}
                          </p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-lg font-semibold text-[#C81E1E] tabular-nums">
                            ₹{deal.negotiatedPriceInr.toLocaleString('en-IN')}
                          </p>
                          <p className="font-mono text-xs text-neutral-500 tabular-nums">
                            Advance ₹{deal.advanceAmountInr.toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-5">
                <p className="text-xs font-medium tracking-wide text-neutral-500 mb-2">
                  Crew Calendar Snapshot
                </p>
                <h3 className="font-display text-2xl font-semibold tracking-tight text-neutral-900 mb-6">
                  Upcoming booked dates
                </h3>
                <div className="divide-y divide-neutral-200 border-t border-b border-neutral-200">
                  {calendar.map((slot, i) => (
                    <div key={`${slot.date}-${i}`} className="py-3.5 flex items-center justify-between gap-4 text-sm">
                      <div>
                        <p className="font-mono text-xs text-neutral-900 tabular-nums">
                          {slot.date}
                        </p>
                        <p className="text-xs text-neutral-600 mt-0.5">
                          {slot.eventType} · {slot.clientLabel}
                        </p>
                      </div>
                      <span className="font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap shrink-0">
                        {slot.crewsUsed >= 2 ? 'FULL (2/2)' : `${slot.crewsUsed}/2 CREW`}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-neutral-500 mt-4 leading-relaxed">
                  Ask the AI concierge about any date—for example <span className="font-mono text-neutral-700">2027-01-24</span> (full) or <span className="font-mono text-neutral-700">2027-02-14</span> (1 crew left)—to see live calendar checks in action.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Studio Info */}
        <section id="studio-info" className="py-16 border-t border-neutral-200 bg-[#FAF9F7]">
          <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="flex items-start gap-3.5">
              <MapPin className="w-5 h-5 text-[#C81E1E] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1">
                  Rajahmundry Studio
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Near Gokavaram Bus Stand, Seshayya Metta, Rajamahendravaram, Andhra Pradesh 533104
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Phone className="w-5 h-5 text-[#C81E1E] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1">
                  Founder & Direct Desk
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Koushik Kandalam ·{' '}
                  <a
                    href="tel:+919281152223"
                    className="font-mono text-neutral-900 underline underline-offset-4"
                  >
                    +91 9281152223
                  </a>
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <Clock className="w-5 h-5 text-[#C81E1E] mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1">
                  Studio Hours
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Open daily 9:00 AM – 9:00 PM IST · AI Deal Concierge available 24/7
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200 bg-white py-6">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>© {new Date().getFullYear()} Rudra Studios · Photography & Videography · Rajahmundry</p>
          <div className="flex items-center gap-6">
            <a href="#deal-desk" className="hover:text-neutral-900 transition-colors">
              Deal Desk
            </a>
            <a href="#portfolio" className="hover:text-neutral-900 transition-colors">
              Portfolio
            </a>
            <a href="#closed-deals" className="hover:text-neutral-900 transition-colors">
              Closed Deals
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
