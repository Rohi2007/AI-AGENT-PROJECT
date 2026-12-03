'use client';

import { useEffect, useState } from 'react';
import Image, { StaticImageData } from 'next/image';
import { ArrowUpRight, X } from 'lucide-react';

import heroWeddingImg from '@/src/assets/images/rudra_hero_wedding_1796283926223.jpg';
import preweddingImg from '@/src/assets/images/rudra_prewedding_godavari_1796283926385.jpg';
import candidCinemaImg from '@/src/assets/images/rudra_candid_cinema_1796283927741.jpg';
import bridalPortraitImg from '@/src/assets/images/rudra_bridal_portrait_1796283927894.jpg';

export interface PortfolioWork {
  id: string;
  title: string;
  category: string;
  location: string;
  cameraSpec: string;
  aspectClass: string;
  image: StaticImageData;
  promptStarter: string;
}

export const PORTFOLIO_WORKS: PortfolioWork[] = [
  {
    id: 'godavari-muhurtham',
    title: 'Godavari Evening Muhurtham',
    category: 'Wedding Cinema & Stills',
    location: 'Rajahmundry Riverfront',
    cameraSpec: '35mm f/1.4 · ISO 640 · 1/250s',
    aspectClass: 'md:col-span-7 aspect-[16/10]',
    image: heroWeddingImg,
    promptStarter:
      'We are planning a traditional Telugu wedding near Rajahmundry and want candid stills plus a 4K cinema film like your Godavari Muhurtham work.',
  },
  {
    id: 'mist-prewedding',
    title: 'Dawn on the Godavari Banks',
    category: 'Pre-Wedding Editorial',
    location: 'Kovvur & Rajahmundry Ghats',
    cameraSpec: '50mm f/1.2 · ISO 200 · 1/1000s',
    aspectClass: 'md:col-span-5 aspect-[4/3]',
    image: preweddingImg,
    promptStarter:
      'We want a sunrise pre-wedding shoot along the Godavari banks. Can we work out a custom budget deal?',
  },
  {
    id: 'cinema-rig',
    title: 'Live Reception Direction',
    category: '4K Gimbal Cinematography',
    location: 'East Godavari',
    cameraSpec: 'Cinema 24fps · S-Log3 · 24mm f/1.8',
    aspectClass: 'md:col-span-6 aspect-[4/3]',
    image: candidCinemaImg,
    promptStarter:
      'We need multi-cam reception coverage with a cinema highlight film and drone. Let us discuss a budget.',
  },
  {
    id: 'kanjeevaram-portrait',
    title: 'Kanjeevaram Window Light',
    category: 'Bridal Portraiture',
    location: 'Seshayya Metta Studio',
    cameraSpec: '85mm f/1.4 · ISO 160 · 1/320s',
    aspectClass: 'md:col-span-6 aspect-[4/3]',
    image: bridalPortraitImg,
    promptStarter:
      'Looking for editorial bridal portraits and morning muhurtham candid photography in Rajahmundry.',
  },
];

interface PortfolioGalleryProps {
  onSelectForChat: (starterText: string) => void;
}

export default function PortfolioGallery({ onSelectForChat }: PortfolioGalleryProps) {
  const [activeWork, setActiveWork] = useState<PortfolioWork | null>(null);

  useEffect(() => {
    if (!activeWork) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveWork(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeWork]);

  return (
    <section id="portfolio" className="py-20 border-t border-neutral-200">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <p className="text-xs font-medium tracking-wide text-[#C81E1E] mb-2">
              Selected Frames · Rajahmundry & East Godavari
            </p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-neutral-900">
              Visual craft behind every negotiated shoot
            </h2>
          </div>
          <p className="text-sm text-neutral-600 max-w-md leading-relaxed">
            Click any frame to inspect camera notes or bring its coverage style straight into your chat negotiation.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {PORTFOLIO_WORKS.map((work) => (
            <button
              key={work.id}
              type="button"
              onClick={() => setActiveWork(work)}
              className={`group text-left rounded-2xl overflow-hidden bg-neutral-100 relative focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C81E1E] ${work.aspectClass}`}
            >
              <Image
                src={work.image}
                alt={`${work.title} — ${work.category}`}
                fill
                sizes="(max-width: 768px) 100vw, 55vw"
                referrerPolicy="no-referrer"
                className="object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white">
                <div className="text-xs text-white/80 mb-1 flex items-center gap-2">
                  <span>{work.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{work.location}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-2xl font-semibold tracking-tight">
                    {work.title}
                  </h3>
                  <ArrowUpRight className="w-5 h-5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity" />
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {activeWork && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 md:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={activeWork.title}
          onClick={() => setActiveWork(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/10] w-full bg-neutral-950">
              <Image
                src={activeWork.image}
                alt={activeWork.title}
                fill
                sizes="(max-width: 1024px) 100vw, 900px"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
              <button
                type="button"
                onClick={() => setActiveWork(null)}
                aria-label="Close lightbox"
                className="absolute top-4 right-4 w-10 h-10 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div>
                <div className="text-xs text-neutral-500 mb-1 flex flex-wrap items-center gap-2">
                  <span>{activeWork.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeWork.location}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{activeWork.cameraSpec}</span>
                </div>
                <h3 className="font-display text-2xl font-semibold text-neutral-900">
                  {activeWork.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  const starter = activeWork.promptStarter;
                  setActiveWork(null);
                  onSelectForChat(starter);
                }}
                className="px-5 py-2.5 bg-[#C81E1E] text-white text-sm font-medium rounded-lg hover:bg-[#A81616] transition-colors whitespace-nowrap shrink-0"
              >
                Negotiate Similar Coverage
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
