export interface DeliverableItem {
  item: string;
  detail: string;
}

export type DealStage = 'exploring' | 'negotiating' | 'ready_to_lock' | 'locked';

export interface DealDraft {
  clientName?: string;
  phone?: string;
  eventType?: string;
  eventDates: string[];
  venue?: string;
  deliverables: DeliverableItem[];
  standardValueInr?: number;
  negotiatedPriceInr?: number;
  complimentaryExtras: string[];
  advancePercent: number;
  dealStage: DealStage;
  summaryNote?: string;
}

export interface ConfirmedDeal {
  dealId: string;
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
  advanceAmountInr: number;
  summaryNote: string;
  createdAt: string;
}

export interface CalendarSlotStatus {
  date: string;
  bookedCrews: number;
  maxCrews: number;
  status: 'OPEN' | 'LIMITED' | 'BOOKED';
  note: string;
}

export interface ChatTurnMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  confirmedDeal?: ConfirmedDeal;
  checkedDates?: CalendarSlotStatus[];
}
