import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Coins,
  Gift,
  Handshake,
  RefreshCw,
  Tag,
} from 'lucide-react';
import {
  GiftRecord,
  MarketListing,
  SkillCardData,
} from '../types';
import { playSoundEffect } from '../utils/audioEngine';
import { triggerHapticImpact } from '../utils/haptics';
import { calculateMarketFee } from '../utils/marketEconomy';
import { SkillCard } from './SkillCard';

interface ExchangeSectionProps {
  coins: number;
  marketFeeRate: number;
  inventoryCards: SkillCardData[];
  marketListings: MarketListing[];
  recentGifts: GiftRecord[];
  isLoadingListings: boolean;
  buyingListingId: string | null;
  marketNotice: string | null;
  allyNames: string[];
  onBack: () => void;
  onRefreshListings: () => void;
  onBuyListing: (listingId: string) => void;
  onNegotiateListing: (listingId: string, offerPrice: number) => void;
  onAcceptIncomingOffer: (listingId: string, offerId: string) => void;
  onDeclineIncomingOffer: (listingId: string, offerId: string) => void;
  onCancelPlayerListing: (listingId: string) => void;
  onSellCardToMarket: (
    cardId: string,
    askingPrice: number
  ) => { ok: boolean; message: string };
  onGiftCardToAlly: (
    cardId: string,
    recipientName: string
  ) => { ok: boolean; message: string };
}

function getListingAuraGradient(card: SkillCardData): {
  frameClass: string;
  glowStyle: string;
  badgeTextClass: string;
} {
  if (card.isCursed) {
    return {
      frameClass:
        'bg-gradient-to-b from-fuchsia-950/90 via-[#1A0B2E]/95 to-rose-950/90 border-fuchsia-400/60',
      glowStyle: '0 18px 42px rgba(217,70,239,0.28), 0 0 24px rgba(244,63,94,0.22)',
      badgeTextClass: 'text-fuchsia-300',
    };
  }
  if (card.type === 'attack') {
    return {
      frameClass:
        'bg-gradient-to-b from-rose-950/85 via-[#1A0B2E]/95 to-amber-950/75 border-rose-400/55',
      glowStyle: '0 18px 42px rgba(244,63,94,0.26), 0 0 22px rgba(251,146,60,0.18)',
      badgeTextClass: 'text-rose-300',
    };
  }
  if (card.type === 'guard') {
    return {
      frameClass:
        'bg-gradient-to-b from-cyan-950/85 via-[#1A0B2E]/95 to-indigo-950/85 border-cyan-400/55',
      glowStyle: '0 18px 42px rgba(34,211,238,0.28), 0 0 22px rgba(59,130,246,0.22)',
      badgeTextClass: 'text-cyan-300',
    };
  }
  return {
    frameClass:
      'bg-gradient-to-b from-emerald-950/85 via-[#1A0B2E]/95 to-teal-950/80 border-emerald-400/55',
    glowStyle: '0 18px 42px rgba(16,185,129,0.26), 0 0 22px rgba(251,191,36,0.18)',
    badgeTextClass: 'text-emerald-300',
  };
}

export const ExchangeSection: React.FC<ExchangeSectionProps> = ({
  coins,
  marketFeeRate,
  inventoryCards,
  marketListings,
  recentGifts,
  isLoadingListings,
  buyingListingId,
  marketNotice,
  allyNames,
  onBack,
  onRefreshListings,
  onBuyListing,
  onNegotiateListing,
  onAcceptIncomingOffer,
  onDeclineIncomingOffer,
  onCancelPlayerListing,
  onSellCardToMarket,
  onGiftCardToAlly,
}) => {
  const [negotiatingListingId, setNegotiatingListingId] = useState<string | null>(
    null
  );
  const [negotiatePriceInput, setNegotiatePriceInput] = useState('');
  const [tradeMode, setTradeMode] = useState<'browse' | 'sell' | 'gift'>('browse');
  const [selectedCardId, setSelectedCardId] = useState<string>(
    () => inventoryCards[0]?.id ?? ''
  );
  const [sellPrice, setSellPrice] = useState('160');
  const [giftHandle, setGiftHandle] = useState(allyNames[0] ?? 'Yoo_Joonghyuk');
  const [localActionNotice, setLocalActionNotice] = useState<string | null>(null);

  const feePctLabel = Math.round(marketFeeRate * 100);
  const resolvedSelectedCardId = inventoryCards.some((c) => c.id === selectedCardId)
    ? selectedCardId
    : (inventoryCards[0]?.id ?? '');

  const peerListings = marketListings.filter((l) => !l.isPlayerListing);

  return (
    <div className="flex-1 flex flex-col gap-3 py-1 overflow-y-auto no-scrollbar pb-4">
      {/* Sticky Top Violet Glass Back Bar */}
      <div className="sticky top-0 z-20 -mx-0.5 px-3 py-2.5 rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-md flex items-center justify-between gap-2 border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.8)]">
        <motion.button
          type="button"
          whileTap={{ scale: 0.94 }}
          onClick={() => {
            triggerHapticImpact('light');
            onBack();
          }}
          aria-label="Back to Packs"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[11px] font-bold uppercase tracking-wider text-white cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back
        </motion.button>
        <div className="text-center">
          <h2 className="font-crest text-sm font-black tracking-[0.18em] uppercase text-amber-200">
            PLAYER EXCHANGE
          </h2>
          <p className="font-mono text-[10px] text-cyan-200/75 tabular-nums">
            P2P Trading · {feePctLabel}% Levy
          </p>
        </div>
        <motion.button
          type="button"
          whileTap={{ scale: 0.92 }}
          onClick={() => {
            triggerHapticImpact('light');
            onRefreshListings();
          }}
          aria-label="Refresh exchange listings"
          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 flex items-center justify-center text-cyan-200 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
        </motion.button>
      </div>

      {/* Mode Switcher: Browse / Sell Card / Gift Card */}
      <div
        role="tablist"
        aria-label="Exchange sections"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 shrink-0 shadow-[0_12px_32px_rgba(0,0,0,0.65)]"
      >
        {(
          [
            { id: 'browse', label: 'Browse P2P' },
            { id: 'sell', label: 'Sell Card' },
            { id: 'gift', label: 'Gift Card' },
          ] as const
        ).map(({ id, label }) => {
          const active = tradeMode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                triggerHapticImpact('light');
                setTradeMode(id);
                setLocalActionNotice(null);
              }}
              className={`min-h-[34px] px-2 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 shadow-[0_0_18px_rgba(34,211,238,0.45)]'
                  : 'text-white/75 hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {(marketNotice || localActionNotice) && (
        <div
          role="status"
          className="rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-md border border-cyan-300/40 px-3.5 py-2 text-[11px] font-semibold text-cyan-200 shadow-[0_8px_24px_rgba(0,0,0,0.5)]"
        >
          {localActionNotice ?? marketNotice}
        </div>
      )}

      {tradeMode === 'sell' && (
        <section className="rounded-3xl bg-[#1A0B2E]/80 backdrop-blur-md border border-amber-300/35 shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-crest text-xs font-black uppercase tracking-wider text-amber-300">
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              List Skill Card for Sale
            </span>
            <span className="text-[10px] text-white/65">Min 3 cards in vault</span>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="exchange-sell-card"
              className="block text-[11px] font-semibold text-white/80"
            >
              Select Card to Sell
            </label>
            <select
              id="exchange-sell-card"
              value={resolvedSelectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full rounded-xl bg-black/70 border border-white/25 px-3 py-2.5 text-xs font-bold text-white"
            >
              {inventoryCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (Lv.{card.level ?? 1} · {card.effect})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              value={sellPrice}
              onChange={(e) => setSellPrice(e.target.value)}
              aria-label="Asking price in coins"
              className="w-28 rounded-xl bg-black/70 border border-white/25 px-3 py-2 text-xs font-bold text-white tabular-nums"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={!resolvedSelectedCardId}
              onClick={() => {
                triggerHapticImpact('medium');
                const res = onSellCardToMarket(
                  resolvedSelectedCardId,
                  Number(sellPrice) || 0
                );
                setLocalActionNotice(res.message);
                if (res.ok) setTradeMode('browse');
              }}
              className="flex-1 py-2.5 px-3 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-black text-xs font-black uppercase tracking-wider shadow-[0_0_20px_rgba(251,191,36,0.45)] cursor-pointer disabled:opacity-40"
            >
              List on Exchange
            </motion.button>
          </div>

          <p className="text-[10px] text-white/65 tabular-nums">
            {feePctLabel}% Exchange Fee:{' '}
            {calculateMarketFee(Number(sellPrice) || 0, marketFeeRate)} coins · You receive{' '}
            {Math.max(
              0,
              Math.round(Number(sellPrice) || 0) -
                calculateMarketFee(Number(sellPrice) || 0, marketFeeRate)
            )}{' '}
            coins when sold.
          </p>
        </section>
      )}

      {tradeMode === 'gift' && (
        <section className="rounded-3xl bg-[#1A0B2E]/80 backdrop-blur-md border border-cyan-300/35 shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-4 space-y-3">
          <span className="inline-flex items-center gap-1.5 font-crest text-xs font-black uppercase tracking-wider text-cyan-300">
            <Gift className="w-3.5 h-3.5" aria-hidden="true" />
            Gift Skill Card to Contender
          </span>

          <div className="space-y-2">
            <label
              htmlFor="exchange-gift-card"
              className="block text-[11px] font-semibold text-white/80"
            >
              Select Card to Gift
            </label>
            <select
              id="exchange-gift-card"
              value={resolvedSelectedCardId}
              onChange={(e) => setSelectedCardId(e.target.value)}
              className="w-full rounded-xl bg-black/70 border border-white/25 px-3 py-2.5 text-xs font-bold text-white"
            >
              {inventoryCards.map((card) => (
                <option key={card.id} value={card.id}>
                  {card.name} (Lv.{card.level ?? 1} · {card.effect})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {allyNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => {
                  triggerHapticImpact('light');
                  setGiftHandle(name);
                }}
                className={`shrink-0 px-3 py-1 rounded-full text-[10px] font-bold border cursor-pointer ${
                  giftHandle === name
                    ? 'bg-cyan-400 text-black border-cyan-200'
                    : 'bg-white/10 border-white/20 text-white/80'
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={giftHandle}
              onChange={(e) => setGiftHandle(e.target.value)}
              placeholder="Recipient handle"
              aria-label="Recipient contender handle"
              className="flex-1 min-w-0 rounded-xl bg-black/70 border border-white/25 px-3 py-2 text-xs text-white"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.94 }}
              disabled={!resolvedSelectedCardId}
              onClick={() => {
                triggerHapticImpact('medium');
                const res = onGiftCardToAlly(resolvedSelectedCardId, giftHandle);
                setLocalActionNotice(res.message);
              }}
              className="py-2.5 px-4 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 text-xs font-black uppercase tracking-wider shadow-[0_0_18px_rgba(34,211,238,0.45)] cursor-pointer shrink-0 disabled:opacity-40"
            >
              Send Gift
            </motion.button>
          </div>

          {recentGifts.length > 0 && (
            <div className="pt-2 border-t border-white/15 space-y-1">
              <p className="text-[10px] font-black uppercase tracking-wider text-white/60">
                Recent Sent Gifts
              </p>
              {recentGifts.slice(0, 4).map((g) => (
                <p key={g.id} className="text-[11px] text-white/80">
                  Sent <strong>{g.cardName}</strong> to {g.recipientName}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {tradeMode === 'browse' && (
        <>
          {/* Player's Own Listings & Incoming Buyer Offers */}
          {marketListings.some((l) => l.isPlayerListing) && (
            <div className="space-y-2">
              <h3 className="px-1 font-crest text-[11px] font-black uppercase tracking-[0.18em] text-amber-300">
                Your Listed Cards &amp; Buyer Offers
              </h3>
              {marketListings
                .filter((l) => l.isPlayerListing)
                .map((listing) => {
                  const pendingOffers = (listing.offers ?? []).filter(
                    (o) => o.status === 'pending'
                  );
                  return (
                    <div
                      key={listing.id}
                      className="rounded-2xl bg-[#1A0B2E]/85 backdrop-blur-md border border-amber-300/40 p-3.5 space-y-2 shadow-[0_14px_34px_rgba(0,0,0,0.65)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block font-crest text-sm font-black uppercase text-white truncate">
                            {listing.card.name}
                          </span>
                          <span className="block text-[11px] text-amber-200/85">
                            Asking {listing.price} coins · {listing.card.effect}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onCancelPlayerListing(listing.id)}
                          className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-[10px] font-bold text-white cursor-pointer shrink-0"
                        >
                          Cancel
                        </button>
                      </div>

                      {pendingOffers.length === 0 ? (
                        <p className="text-[10px] text-white/60">
                          Listed on Player Exchange. Awaiting buyer offers...
                        </p>
                      ) : (
                        <div className="space-y-1.5 pt-1 border-t border-white/15">
                          {pendingOffers.map((offer) => (
                            <div
                              key={offer.id}
                              className="rounded-xl bg-black/55 border border-white/15 p-2 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <p className="text-[11px] font-bold text-white truncate">
                                  {offer.buyerName} offers {offer.offerPrice} coins
                                </p>
                                <p className="text-[10px] text-emerald-300 tabular-nums">
                                  You get {offer.sellerPayout} coins (-{offer.feeAmount} fee)
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onAcceptIncomingOffer(listing.id, offer.id)
                                  }
                                  className="px-2.5 py-1 rounded-full bg-emerald-400 text-black text-[10px] font-black uppercase cursor-pointer hover:bg-emerald-300"
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeclineIncomingOffer(listing.id, offer.id)
                                  }
                                  className="px-2 py-1 rounded-full bg-white/10 text-white/80 text-[10px] font-bold cursor-pointer hover:bg-white/20"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          )}

          {/* HORIZONTAL SNAP-SCROLLING MARKET CAROUSEL */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="font-crest text-[11px] font-black uppercase tracking-[0.18em] text-cyan-200">
                Featured Relic Bazaar
              </span>
              <span className="font-mono text-[10px] text-white/60 tabular-nums">
                Swipe {peerListings.length} Listings →
              </span>
            </div>

            {isLoadingListings ? (
              <div className="rounded-3xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 p-6 text-center text-xs text-white/65">
                Loading active Player Exchange listings...
              </div>
            ) : peerListings.length === 0 ? (
              <div className="rounded-3xl bg-[#1A0B2E]/80 backdrop-blur-md border border-white/20 p-6 text-center text-xs text-white/65">
                No active contender listings available right now.
              </div>
            ) : (
              <div
                data-testid="exchange-snap-carousel"
                className="flex flex-row overflow-x-auto snap-x snap-mandatory gap-4 px-5 sm:px-8 pt-5 pb-4 no-scrollbar items-stretch"
              >
                {peerListings.map((listing) => {
                  const canAfford = coins >= listing.price;
                  const isBuying = buyingListingId === listing.id;
                  const isNegotiating = negotiatingListingId === listing.id;
                  const parsedOffer = Math.round(Number(negotiatePriceInput) || 0);
                  const previewFee = calculateMarketFee(parsedOffer, marketFeeRate);
                  const aura = getListingAuraGradient(listing.card);

                  return (
                    <article
                      key={listing.id}
                      data-testid="exchange-carousel-card"
                      style={{ boxShadow: aura.glowStyle }}
                      className={`relative snap-center shrink-0 w-[244px] sm:w-[258px] rounded-3xl border ${aura.frameClass} backdrop-blur-md p-4 pt-6 flex flex-col justify-between gap-3 transition-transform`}
                    >
                      {/* Glowing Gold Coins Price Tag Hovering Above Card */}
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 z-20 px-3.5 py-1 rounded-full bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 border border-amber-100/80 shadow-[0_0_24px_rgba(251,191,36,0.75)] flex items-center gap-1.5 whitespace-nowrap">
                        <Coins className="w-3.5 h-3.5 text-amber-950 shrink-0" aria-hidden="true" />
                        <span className="font-crest text-xs font-black text-black tabular-nums">
                          {listing.price.toLocaleString()} Coins
                        </span>
                      </div>

                      {/* Vibrant Item Card Showcase */}
                      <div className="flex flex-col items-center">
                        <div className="pointer-events-none">
                          <SkillCard
                            skill={listing.card}
                            interactiveMode="showcase"
                            showReflection={false}
                          />
                        </div>

                        <div className="mt-2.5 w-full text-center space-y-0.5">
                          <h3 className="font-crest text-sm font-black uppercase tracking-wider text-white truncate">
                            {listing.card.name}
                          </h3>
                          <p className={`text-[10px] font-bold uppercase tracking-wider ${aura.badgeTextClass} truncate`}>
                            {listing.card.isCursed ? 'CURSED · ' : ''}
                            {listing.card.rarity ?? 'Standard'} · {listing.card.type}
                          </p>
                          <p className="text-[11px] text-white/85 font-medium line-clamp-1">
                            {listing.card.effect}
                          </p>
                          <p className="font-mono text-[10px] text-white/55 truncate pt-0.5">
                            Seller: {listing.seller}
                          </p>
                        </div>
                      </div>

                      {/* Luminous BUY CTA + Negotiate Trigger */}
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.92 }}
                            onClick={() => {
                              triggerHapticImpact('light');
                              if (isNegotiating) {
                                setNegotiatingListingId(null);
                              } else {
                                setNegotiatingListingId(listing.id);
                                setNegotiatePriceInput(
                                  String(Math.max(5, Math.round(listing.price * 0.85)))
                                );
                              }
                            }}
                            className="px-3 py-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/25 text-[10px] font-bold uppercase tracking-wider text-white inline-flex items-center justify-center gap-1 cursor-pointer shrink-0"
                          >
                            <Handshake className="w-3 h-3 text-cyan-300" aria-hidden="true" />
                            Bid
                          </motion.button>

                          <motion.button
                            type="button"
                            whileHover={canAfford ? { scale: 1.03 } : undefined}
                            whileTap={{ scale: 0.94 }}
                            disabled={!canAfford || isBuying}
                            onClick={() => {
                              triggerHapticImpact('medium');
                              playSoundEffect('chime');
                              onBuyListing(listing.id);
                            }}
                            className={`flex-1 py-2 px-4 rounded-full font-crest text-xs font-black uppercase tracking-[0.16em] transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                              canAfford
                                ? 'bg-gradient-to-r from-amber-300 via-yellow-400 to-amber-500 text-black shadow-[0_0_24px_rgba(251,191,36,0.5)] hover:shadow-[0_0_30px_rgba(34,211,238,0.8)] hover:from-cyan-300 hover:via-sky-400 hover:to-cyan-300'
                                : 'bg-white/10 border border-white/20 text-white/60'
                            }`}
                          >
                            {isBuying ? 'BUYING...' : 'BUY'}
                          </motion.button>
                        </div>

                        {isNegotiating && (
                          <div className="rounded-2xl bg-black/65 border border-cyan-300/35 p-2.5 space-y-2">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="number"
                                min={5}
                                max={coins}
                                value={negotiatePriceInput}
                                onChange={(e) => setNegotiatePriceInput(e.target.value)}
                                aria-label={`Offer price for ${listing.card.name}`}
                                className="w-20 rounded-xl bg-black/80 border border-white/25 px-2 py-1.5 text-xs font-bold text-white tabular-nums focus:outline-none focus:border-cyan-300"
                              />
                              <button
                                type="button"
                                disabled={parsedOffer < 5 || parsedOffer > coins}
                                onClick={() => {
                                  triggerHapticImpact('light');
                                  onNegotiateListing(listing.id, parsedOffer);
                                  setNegotiatingListingId(null);
                                }}
                                className="flex-1 py-1.5 px-2.5 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950 text-[10px] font-black uppercase tracking-wider hover:brightness-110 disabled:opacity-40 cursor-pointer"
                              >
                                Send Offer
                              </button>
                            </div>
                            <p className="text-[9px] text-white/65 tabular-nums leading-snug">
                              {parsedOffer}C offer · {Math.max(0, parsedOffer - previewFee)}C to seller ({previewFee}C fee)
                            </p>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
