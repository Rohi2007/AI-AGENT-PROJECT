import fs from 'node:fs';
import path from 'node:path';
import type { CalendarSlotStatus, ConfirmedDeal, DeliverableItem } from './types';

interface CalendarEntry {
  date: string;
  eventType: string;
  clientLabel: string;
  crewsUsed: number;
}

interface StudioDatabase {
  calendar: CalendarEntry[];
  deals: ConfirmedDeal[];
}

const DATA_FILE = path.join('/tmp', 'rudra-studios-ledger.json');
const MAX_CREWS_PER_DAY = 2;

const INITIAL_DB: StudioDatabase = {
  calendar: [
    {
      date: '2026-12-13',
      eventType: 'Muhurtham Wedding',
      clientLabel: 'Srinivas & Kavya',
      crewsUsed: 1,
    },
    {
      date: '2027-01-24',
      eventType: '2-Day Wedding',
      clientLabel: 'Prashanth & Divya',
      crewsUsed: 2,
    },
    {
      date: '2027-02-14',
      eventType: 'Destination Wedding',
      clientLabel: 'Harsha & Meghana',
      crewsUsed: 1,
    },
    {
      date: '2027-02-21',
      eventType: 'Full Muhurtham Coverage',
      clientLabel: 'Karthik & Ananya',
      crewsUsed: 2,
    },
  ],
  deals: [
    {
      dealId: 'RS-2026-4108',
      clientName: 'Srinivas Rao',
      phone: '+91 98480 41209',
      eventType: 'Telugu Wedding & Reception',
      eventDates: ['2026-12-13'],
      venue: 'Shelton Rajamahendri, Rajahmundry',
      deliverables: [
        { item: 'Candid Photography', detail: 'Full day coverage · 600+ edited stills' },
        { item: 'Traditional Video & 4K Film', detail: '3-5 min cinema highlight + full coverage' },
        { item: 'Aerial Drone', detail: 'Ceremony & baraat aerial shots' },
        { item: 'Canvera Photobook', detail: '40-sheet layflat album' },
      ],
      standardValueInr: 92000,
      negotiatedPriceInr: 78000,
      complimentaryExtras: ['Complimentary Save-the-Date Instagram Reel'],
      advancePercent: 30,
      advanceAmountInr: 23400,
      summaryNote: 'Custom single-day wedding bundle agreed after trimming LED wall.',
      createdAt: '2026-11-28T11:20:00.000Z',
    },
  ],
};

let memoryDb: StudioDatabase | null = null;

function readDb(): StudioDatabase {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as StudioDatabase;
      if (parsed && Array.isArray(parsed.calendar) && Array.isArray(parsed.deals)) {
        memoryDb = parsed;
        return memoryDb;
      }
    }
  } catch {
    // Fall back to initial seeded state if temp storage is unavailable
  }
  memoryDb = structuredClone(INITIAL_DB);
  writeDb(memoryDb);
  return memoryDb;
}

function writeDb(db: StudioDatabase): void {
  memoryDb = db;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch {
    // Keep operating cleanly in memory if filesystem writes are restricted
  }
}

export function checkDateAvailability(dates: string[]): CalendarSlotStatus[] {
  const db = readDb();
  return dates.map((rawDate) => {
    const cleanDate = rawDate.trim();
    const entries = db.calendar.filter((entry) => entry.date === cleanDate);
    const bookedCrews = entries.reduce((sum, entry) => sum + entry.crewsUsed, 0);

    if (bookedCrews >= MAX_CREWS_PER_DAY) {
      return {
        date: cleanDate,
        bookedCrews,
        maxCrews: MAX_CREWS_PER_DAY,
        status: 'BOOKED',
        note: `All ${MAX_CREWS_PER_DAY} Rudra Studios crews are already booked on ${cleanDate}. Suggest an adjacent date or a call with Koushik (+91 9281152223) for freelance senior crew arrangement.`,
      };
    }

    if (bookedCrews === 1) {
      return {
        date: cleanDate,
        bookedCrews,
        maxCrews: MAX_CREWS_PER_DAY,
        status: 'LIMITED',
        note: `1 crew is already booked on ${cleanDate}, leaving 1 senior crew unit available. Encourage locking the deal soon with a booking advance.`,
      };
    }

    return {
      date: cleanDate,
      bookedCrews: 0,
      maxCrews: MAX_CREWS_PER_DAY,
      status: 'OPEN',
      note: `${cleanDate} is completely open with full crew availability.`,
    };
  });
}

export interface FinalizeDealInput {
  clientName: string;
  phone: string;
  eventType: string;
  eventDates: string[];
  venue: string;
  deliverables: DeliverableItem[];
  standardValueInr: number;
  negotiatedPriceInr: number;
  complimentaryExtras: string[];
  advancePercent: number;
  summaryNote: string;
}

export function finalizeStudioDeal(input: FinalizeDealInput): {
  deal: ConfirmedDeal;
  calendarWarnings: string[];
} {
  const db = readDb();
  const suffix = Math.floor(1000 + Math.random() * 9000);
  const year = (input.eventDates[0] || '').slice(0, 4) || String(new Date().getFullYear());
  const dealId = `RS-${year}-${suffix}`;
  const advancePercent = input.advancePercent > 0 ? input.advancePercent : 30;
  const advanceAmountInr = Math.round((input.negotiatedPriceInr * advancePercent) / 100);

  const deal: ConfirmedDeal = {
    dealId,
    clientName: input.clientName.trim(),
    phone: input.phone.trim(),
    eventType: input.eventType.trim(),
    eventDates: input.eventDates.map((d) => d.trim()).filter(Boolean),
    venue: input.venue.trim() || 'Rajahmundry & Surroundings',
    deliverables: input.deliverables,
    standardValueInr: Math.max(input.standardValueInr, input.negotiatedPriceInr),
    negotiatedPriceInr: input.negotiatedPriceInr,
    complimentaryExtras: input.complimentaryExtras || [],
    advancePercent,
    advanceAmountInr,
    summaryNote: input.summaryNote || 'Custom deal negotiated directly via Rudra Studios AI Concierge.',
    createdAt: new Date().toISOString(),
  };

  const calendarWarnings: string[] = [];
  for (const date of deal.eventDates) {
    const bookedCrews = db.calendar
      .filter((entry) => entry.date === date)
      .reduce((sum, entry) => sum + entry.crewsUsed, 0);
    if (bookedCrews >= MAX_CREWS_PER_DAY) {
      calendarWarnings.push(`${date} is at capacity and requires Koushik's crew confirmation.`);
    }
    db.calendar.push({
      date,
      eventType: deal.eventType,
      clientLabel: deal.clientName,
      crewsUsed: 1,
    });
  }

  db.deals.unshift(deal);
  writeDb(db);

  return { deal, calendarWarnings };
}

export function listStudioLedger(): {
  deals: ConfirmedDeal[];
  calendar: CalendarEntry[];
} {
  const db = readDb();
  return {
    deals: db.deals,
    calendar: db.calendar,
  };
}
