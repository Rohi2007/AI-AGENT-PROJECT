import { Content, FunctionDeclaration, Part, Type } from '@google/genai';
import { NextRequest, NextResponse } from 'next/server';
import { geminiClient, RUDRA_MODEL } from '@/lib/gemini';
import { checkDateAvailability, finalizeStudioDeal } from '@/lib/studio-store';
import type { CalendarSlotStatus, ConfirmedDeal, DealDraft, DeliverableItem } from '@/lib/types';

const checkDateAvailabilityTool: FunctionDeclaration = {
  name: 'check_date_availability',
  description:
    'Checks real-time Rudra Studios crew availability for one or more shoot dates (formatted YYYY-MM-DD). Call this whenever the client mentions specific dates.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      dates: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Array of shoot dates in YYYY-MM-DD format.',
      },
    },
    required: ['dates'],
  },
};

const deliverableSchema = {
  type: Type.OBJECT,
  properties: {
    item: {
      type: Type.STRING,
      description: 'Short deliverable name, e.g. Candid Photography, 4K Cinema Film, Aerial Drone, Canvera Album',
    },
    detail: {
      type: Type.STRING,
      description: 'Specific scope, e.g. 2 days coverage · 700+ edited stills or 40-sheet layflat photobook',
    },
  },
  required: ['item', 'detail'],
};

const updateDealDraftTool: FunctionDeclaration = {
  name: 'update_deal_draft',
  description:
    'Updates the live custom Deal Sheet displayed beside the chat whenever event details, deliverables, or negotiated pricing change during the conversation.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      clientName: { type: Type.STRING, description: 'Client full name if provided.' },
      phone: { type: Type.STRING, description: 'Client phone / WhatsApp number if provided.' },
      eventType: { type: Type.STRING, description: 'Event type, e.g. 2-Day Telugu Wedding, Pre-Wedding, Engagement.' },
      eventDates: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Shoot dates in YYYY-MM-DD format if known.',
      },
      venue: { type: Type.STRING, description: 'Event venue or city, e.g. Rajahmundry, Kakinada, Godavari Ghats.' },
      deliverables: {
        type: Type.ARRAY,
        items: deliverableSchema,
        description: 'Current list of tailored deliverables in the deal.',
      },
      standardValueInr: {
        type: Type.NUMBER,
        description: 'Standard studio rate in INR before custom negotiation discount.',
      },
      negotiatedPriceInr: {
        type: Type.NUMBER,
        description: 'Current negotiated deal price in INR.',
      },
      complimentaryExtras: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'Complimentary value-adds included to close the deal, e.g. Save-the-Date Instagram Reel.',
      },
      advancePercent: {
        type: Type.NUMBER,
        description: 'Booking advance percentage required to lock dates (default 30).',
      },
      dealStage: {
        type: Type.STRING,
        description: 'One of: exploring, negotiating, ready_to_lock, locked.',
      },
      summaryNote: {
        type: Type.STRING,
        description: 'Brief 1-sentence summary of the negotiated arrangement.',
      },
    },
    required: ['deliverables', 'dealStage'],
  },
};

const finalizeDealTool: FunctionDeclaration = {
  name: 'finalize_deal',
  description:
    'Locks and records the confirmed custom deal into Rudra Studios ledger and blocks the shoot calendar. ONLY call this after the client explicitly confirms they accept the deal AND you have their name, phone number, event type, event dates, and agreed INR price.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      clientName: { type: Type.STRING },
      phone: { type: Type.STRING },
      eventType: { type: Type.STRING },
      eventDates: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      venue: { type: Type.STRING },
      deliverables: {
        type: Type.ARRAY,
        items: deliverableSchema,
      },
      standardValueInr: { type: Type.NUMBER },
      negotiatedPriceInr: { type: Type.NUMBER },
      complimentaryExtras: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
      },
      advancePercent: { type: Type.NUMBER },
      summaryNote: { type: Type.STRING },
    },
    required: ['clientName', 'phone', 'eventType', 'eventDates', 'deliverables', 'negotiatedPriceInr'],
  },
};

function buildSystemPrompt(currentDraft: DealDraft | null | undefined): string {
  const today = new Date().toISOString().slice(0, 10);
  return `You are the Conversational AI Deal Concierge for **Rudra Studios (Photography & Videography)**, founded by **Koushik Kandalam** (+91 9281152223), located near Gokavaram Bus Stand / Seshayya Metta, Rajahmundry (Rajamahendravaram), Andhra Pradesh.

Today's date is ${today}.

CORE PHILOSOPHY — DEAL-MAKING THROUGH CHAT (NO RIGID OPTION MENUS):
- Do NOT ask clients to pick from rigid "Silver / Gold / Platinum" tiers or send form-like checklists.
- Instead, have a warm, human, consultative conversation — just like Koushik himself sitting across a table at the studio.
- Listen to their event story, dates, venue, priorities (candid photography, traditional video, 4K cinema highlight film, aerial drone, LED wall, Canvera photobooks), and **target budget**, then craft and **negotiate a bespoke deal** right in chat.
- Match the user's language naturally: English, Telugu (తెలుగు), or Tanglish/Tenglish (e.g., "Namaskaram!", "Sureandi", "Mana Rajahmundry lo..."). Keep responses crisp, warm, and scannable (2-4 short paragraphs max, never walls of text).

STUDIO PRICING & NEGOTIATION GUARDRAILS (INTERNAL REFERENCE — NEVER DUMP RAW FLOOR RULES):
- 1-Day Engagement / Maternity / Naming Ceremony: Standard ~₹28,000–₹35,000 (can negotiate down to ₹22,000 by adjusting album sheets or single-camera setup).
- Pre-Wedding Shoot (Rajahmundry, Godavari Riverbanks, Papi Hills, Kadiyam): Standard ~₹32,000–₹45,000 (can negotiate to ₹26,000 for 1-location sunrise/sunset session).
- 1-Day Wedding / Reception (Traditional Photo + Traditional Video + Candid + 40-sheet Album): Standard ~₹82,000–₹95,000 (negotiable down to ₹68,000 by swapping full-day drone to ceremony-only or trimming album from 40 to 30 sheets).
- 2-Day Full Telugu Wedding (Haldi + Pelli + Reception + Candid + 4K Cinematic Film + Drone + 50-sheet Canvera Album): Standard ~₹1,35,000–₹1,55,000 (negotiable down to ₹1,08,000 by adjusting second-day crew count, omitting LED wall, or keeping 40 sheets).
- Add-ons reference: Aerial Drone ₹10,000 · Extra Candid Shooter ₹14,000/day · LED Wall (8x12) ₹18,000 · Express 48-hr Reel ₹7,000.
- Creative Deal-Making Tactics:
  1. If a client's budget is slightly lower than standard value, **don't just say no** — offer a smart trade-off (e.g., "For ₹80,000, we can include full candid + traditional + 4K highlight film and ceremony drone if we keep the Canvera album at 35 sheets instead of 50 — and I'll throw in a complimentary Save-the-Date Instagram reel!").
  2. Always explain the *value* they're saving (standardValueInr vs negotiatedPriceInr) so they feel they got a genuine studio deal.
  3. If a budget is far below viable studio costs, gently explain crew/editing hours and propose the closest realistic custom bundle or offer a direct 10-minute call with Koushik (+91 9281152223).

REAL-TIME TOOL USAGE RULES:
1. Whenever the client mentions a specific date (or asks about availability), convert it to YYYY-MM-DD and call check_date_availability immediately.
2. Whenever you propose, adjust, or negotiate deliverables, dates, venue, client details, or price, call update_deal_draft in the same turn so the live Deal Sheet beside the chat stays synchronized!
3. Before calling finalize_deal, make sure you have: Client Name, Phone/WhatsApp Number, Event Type, Event Date(s) in YYYY-MM-DD, Deliverables, and their **explicit confirmation** in chat (e.g., "yes lock it", "deal done", "book it"). Once confirmed, call finalize_deal immediately and congratulate them with their Deal ID and 30% advance details.

Current Live Deal Draft state in UI:
${currentDraft ? JSON.stringify(currentDraft) : 'None started yet'}`;
}

interface AgentRequestBody {
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  currentDraft?: DealDraft | null;
}

export async function POST(req: NextRequest) {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { error: 'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.' },
        { status: 500 }
      );
    }

    const body = (await req.json()) as AgentRequestBody;
    const incomingMessages = Array.isArray(body.messages) ? body.messages : [];
    if (incomingMessages.length === 0) {
      return NextResponse.json({ error: 'Conversation messages cannot be empty.' }, { status: 400 });
    }

    let liveDraft: DealDraft | null = body.currentDraft ?? null;
    let confirmedDeal: ConfirmedDeal | null = null;
    let checkedDates: CalendarSlotStatus[] = [];

    const contents: Content[] = incomingMessages.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.text }],
    }));

    const tools = [
      {
        functionDeclarations: [checkDateAvailabilityTool, updateDealDraftTool, finalizeDealTool],
      },
    ];

    const systemInstruction = buildSystemPrompt(liveDraft);

    let finalReplyText = '';
    const maxToolRounds = 5;

    for (let round = 0; round < maxToolRounds; round++) {
      const response = await geminiClient.models.generateContent({
        model: RUDRA_MODEL,
        contents,
        config: {
          systemInstruction,
          tools,
        },
      });

      const candidateContent = response.candidates?.[0]?.content;
      const functionCalls = response.functionCalls;

      if (!functionCalls || functionCalls.length === 0) {
        finalReplyText = response.text?.trim() || '';
        break;
      }

      if (candidateContent) {
        contents.push(candidateContent);
      }

      const functionResponseParts: Part[] = [];

      for (const call of functionCalls) {
        const args = (call.args || {}) as Record<string, unknown>;

        if (call.name === 'check_date_availability') {
          const dates = Array.isArray(args.dates) ? args.dates.map(String) : [];
          const statuses = checkDateAvailability(dates);
          checkedDates = statuses;
          functionResponseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: { availability: statuses },
            },
          });
        } else if (call.name === 'update_deal_draft') {
          const rawDeliverables = Array.isArray(args.deliverables) ? args.deliverables : [];
          const deliverables: DeliverableItem[] = rawDeliverables.map((d) => {
            const obj = (d || {}) as Record<string, unknown>;
            return {
              item: String(obj.item || 'Custom Coverage'),
              detail: String(obj.detail || ''),
            };
          });

          const nextStage = String(args.dealStage || liveDraft?.dealStage || 'negotiating') as DealDraft['dealStage'];
          liveDraft = {
            clientName: typeof args.clientName === 'string' ? args.clientName : liveDraft?.clientName,
            phone: typeof args.phone === 'string' ? args.phone : liveDraft?.phone,
            eventType: typeof args.eventType === 'string' ? args.eventType : liveDraft?.eventType,
            eventDates: Array.isArray(args.eventDates)
              ? args.eventDates.map(String)
              : liveDraft?.eventDates || [],
            venue: typeof args.venue === 'string' ? args.venue : liveDraft?.venue,
            deliverables: deliverables.length > 0 ? deliverables : liveDraft?.deliverables || [],
            standardValueInr:
              typeof args.standardValueInr === 'number'
                ? args.standardValueInr
                : liveDraft?.standardValueInr,
            negotiatedPriceInr:
              typeof args.negotiatedPriceInr === 'number'
                ? args.negotiatedPriceInr
                : liveDraft?.negotiatedPriceInr,
            complimentaryExtras: Array.isArray(args.complimentaryExtras)
              ? args.complimentaryExtras.map(String)
              : liveDraft?.complimentaryExtras || [],
            advancePercent:
              typeof args.advancePercent === 'number'
                ? args.advancePercent
                : liveDraft?.advancePercent || 30,
            dealStage: nextStage,
            summaryNote: typeof args.summaryNote === 'string' ? args.summaryNote : liveDraft?.summaryNote,
          };

          functionResponseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: { updated: true, currentDraft: liveDraft },
            },
          });
        } else if (call.name === 'finalize_deal') {
          const rawDeliverables = Array.isArray(args.deliverables) ? args.deliverables : [];
          const deliverables: DeliverableItem[] = rawDeliverables.map((d) => {
            const obj = (d || {}) as Record<string, unknown>;
            return {
              item: String(obj.item || 'Custom Coverage'),
              detail: String(obj.detail || ''),
            };
          });

          const negotiatedPrice =
            typeof args.negotiatedPriceInr === 'number'
              ? args.negotiatedPriceInr
              : liveDraft?.negotiatedPriceInr || 0;
          const standardValue =
            typeof args.standardValueInr === 'number'
              ? args.standardValueInr
              : liveDraft?.standardValueInr || negotiatedPrice;

          const result = finalizeStudioDeal({
            clientName: String(args.clientName || liveDraft?.clientName || 'Valued Client'),
            phone: String(args.phone || liveDraft?.phone || ''),
            eventType: String(args.eventType || liveDraft?.eventType || 'Custom Shoot'),
            eventDates: Array.isArray(args.eventDates)
              ? args.eventDates.map(String)
              : liveDraft?.eventDates || [],
            venue: String(args.venue || liveDraft?.venue || 'Rajahmundry'),
            deliverables: deliverables.length > 0 ? deliverables : liveDraft?.deliverables || [],
            standardValueInr: standardValue,
            negotiatedPriceInr: negotiatedPrice,
            complimentaryExtras: Array.isArray(args.complimentaryExtras)
              ? args.complimentaryExtras.map(String)
              : liveDraft?.complimentaryExtras || [],
            advancePercent:
              typeof args.advancePercent === 'number'
                ? args.advancePercent
                : liveDraft?.advancePercent || 30,
            summaryNote: String(args.summaryNote || liveDraft?.summaryNote || ''),
          });

          confirmedDeal = result.deal;
          liveDraft = {
            clientName: result.deal.clientName,
            phone: result.deal.phone,
            eventType: result.deal.eventType,
            eventDates: result.deal.eventDates,
            venue: result.deal.venue,
            deliverables: result.deal.deliverables,
            standardValueInr: result.deal.standardValueInr,
            negotiatedPriceInr: result.deal.negotiatedPriceInr,
            complimentaryExtras: result.deal.complimentaryExtras,
            advancePercent: result.deal.advancePercent,
            dealStage: 'locked',
            summaryNote: result.deal.summaryNote,
          };

          functionResponseParts.push({
            functionResponse: {
              id: call.id,
              name: call.name,
              response: {
                finalized: true,
                deal: result.deal,
                calendarWarnings: result.calendarWarnings,
              },
            },
          });
        }
      }

      if (functionResponseParts.length > 0) {
        contents.push({
          role: 'user',
          parts: functionResponseParts,
        });
      }

      // If this round already produced text alongside tool calls, capture it in case next turn finishes
      if (response.text && response.text.trim()) {
        finalReplyText = response.text.trim();
      }
    }

    if (!finalReplyText) {
      finalReplyText =
        'I have updated your custom deal terms on the studio sheet. Let me know how this looks or if you would like to adjust anything before we lock the dates!';
    }

    return NextResponse.json({
      reply: finalReplyText,
      dealDraft: liveDraft,
      confirmedDeal,
      checkedDates,
    });
  } catch (error) {
    console.error('Rudra Agent API error:', error);
    const message = error instanceof Error ? error.message : 'Unable to reach Rudra Studios AI Concierge.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
