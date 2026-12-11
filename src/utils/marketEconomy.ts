import {
  GiftRecord,
  MarketListing,
  NegotiationOffer,
  SkillCardData,
} from '../types';

export const MARKET_FEE_RATE = 0.05;
export const MIN_DECK_SIZE = 3;

export const SEED_MARKET_LISTINGS: MarketListing[] = [
  {
    id: 'mkt-seed-1',
    price: 160,
    status: 'active',
    sellerId: 'npc-yoo-joonghyuk',
    seller: 'Yoo_Joonghyuk',
    card: {
      id: 'mkt-card-1',
      name: 'Azure Slash',
      cost: 2,
      effect: '+6 DMG next hit',
      type: 'attack',
      rarity: 'Rare',
      bonusDamage: 6,
      lore: 'Slices along a sapphire crescent arc that pierces trembling stances.',
      mathBreakdown: 'Total Attack DMG = Base Strike + 6.',
    },
  },
  {
    id: 'mkt-seed-2',
    price: 220,
    status: 'active',
    sellerId: 'npc-han-sooyoung',
    seller: 'Han_Sooyoung',
    card: {
      id: 'mkt-card-2',
      name: 'Black Flame',
      cost: 3,
      effect: '+7 DMG next hit',
      type: 'attack',
      rarity: 'Mythic',
      bonusDamage: 7,
      lore: 'Abyssal ignition forged inside ruined subway scenarios.',
      mathBreakdown: 'Total Attack DMG = Base Strike + 7.',
    },
  },
  {
    id: 'mkt-seed-3',
    price: 140,
    status: 'active',
    sellerId: 'npc-lee-hyunsung',
    seller: 'Lee_Hyunsung',
    card: {
      id: 'mkt-card-3',
      name: 'Steel Bastion',
      cost: 2,
      effect: 'Block +8 DMG',
      type: 'guard',
      rarity: 'Rare',
      bonusBlock: 8,
      lore: 'Hardens posture into unyielding fortress steel.',
      mathBreakdown: 'Blocked Attack DMG = max(0, floor(Incoming / 2) - 13).',
    },
  },
  {
    id: 'mkt-seed-4',
    price: 185,
    status: 'active',
    sellerId: 'npc-jung-heewon',
    seller: 'Jung_Heewon',
    card: {
      id: 'mkt-card-4',
      name: 'Judgement Ember',
      cost: 2,
      effect: '+6 Power boost',
      type: 'utility',
      rarity: 'Epic',
      bonusDamage: 6,
      lore: 'Kindles judgment flames that empower the next strike.',
      mathBreakdown: 'Total Attack DMG = Base Strike + 6.',
    },
  },
];

export function calculateMarketFee(
  price: number,
  feeRate: number = MARKET_FEE_RATE
): number {
  const safePrice = Math.max(0, Math.round(price));
  const safeRate = Math.max(0, Math.min(0.5, Number.isFinite(feeRate) ? feeRate : MARKET_FEE_RATE));
  if (safePrice <= 1 || safeRate === 0) return 0;
  return Math.max(1, Math.floor(safePrice * safeRate));
}

function removeCardFromInventoryAndKeepMinDeck(params: {
  cardId: string;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
}):
  | {
      ok: true;
      card: SkillCardData;
      nextInventory: SkillCardData[];
      nextActiveDeckIds: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const card = params.inventoryCards.find((c) => c.id === params.cardId);
  if (!card) {
    return { ok: false, error: 'Skill card not found in your vault.' };
  }
  if (params.inventoryCards.length <= MIN_DECK_SIZE) {
    return {
      ok: false,
      error: `You must keep at least ${MIN_DECK_SIZE} Skill Cards in your vault to enter combat.`,
    };
  }

  const nextInventory = params.inventoryCards.filter((c) => c.id !== params.cardId);
  let nextActiveDeckIds = params.activeDeckIds.filter((id) => id !== params.cardId);

  if (nextActiveDeckIds.length < MIN_DECK_SIZE) {
    const reserveFill = nextInventory
      .filter((c) => !nextActiveDeckIds.includes(c.id))
      .slice(0, MIN_DECK_SIZE - nextActiveDeckIds.length)
      .map((c) => c.id);
    nextActiveDeckIds = [...nextActiveDeckIds, ...reserveFill];
  }

  return {
    ok: true,
    card,
    nextInventory,
    nextActiveDeckIds,
  };
}

export function listSkillCardForSale(params: {
  cardId: string;
  askingPrice: number;
  sellerId: string;
  sellerName: string;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
  listingIdOverride?: string;
}):
  | {
      ok: true;
      listing: MarketListing;
      nextInventory: SkillCardData[];
      nextActiveDeckIds: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const cleanPrice = Math.round(params.askingPrice);
  if (!Number.isFinite(cleanPrice) || cleanPrice < 5) {
    return { ok: false, error: 'Minimum listing price is 5 coins.' };
  }

  const removal = removeCardFromInventoryAndKeepMinDeck({
    cardId: params.cardId,
    inventoryCards: params.inventoryCards,
    activeDeckIds: params.activeDeckIds,
  });
  if (!removal.ok) return removal;

  const listing: MarketListing = {
    id: params.listingIdOverride ?? `mkt-player-${Date.now()}`,
    price: cleanPrice,
    status: 'active',
    sellerId: params.sellerId,
    seller: params.sellerName,
    card: removal.card,
    isPlayerListing: true,
    offers: [],
  };

  return {
    ok: true,
    listing,
    nextInventory: removal.nextInventory,
    nextActiveDeckIds: removal.nextActiveDeckIds,
  };
}

export function giftSkillCardToAlly(params: {
  cardId: string;
  recipientName: string;
  inventoryCards: SkillCardData[];
  activeDeckIds: string[];
}):
  | {
      ok: true;
      giftedCard: SkillCardData;
      giftRecord: GiftRecord;
      nextInventory: SkillCardData[];
      nextActiveDeckIds: string[];
    }
  | {
      ok: false;
      error: string;
    } {
  const cleanRecipient = params.recipientName.trim().replace(/^@/, '');
  if (cleanRecipient.length < 2) {
    return {
      ok: false,
      error: 'Enter a valid Contender handle to gift this card.',
    };
  }

  const removal = removeCardFromInventoryAndKeepMinDeck({
    cardId: params.cardId,
    inventoryCards: params.inventoryCards,
    activeDeckIds: params.activeDeckIds,
  });
  if (!removal.ok) return removal;

  return {
    ok: true,
    giftedCard: removal.card,
    giftRecord: {
      id: `gift-${Date.now()}`,
      cardName: removal.card.name,
      recipientName: cleanRecipient,
      sentAt: new Date().toISOString(),
    },
    nextInventory: removal.nextInventory,
    nextActiveDeckIds: removal.nextActiveDeckIds,
  };
}

export function buyListingDirect(params: {
  listing: MarketListing;
  buyerCoins: number;
  ownedCardIdOverride?: string;
}):
  | {
      ok: true;
      nextBuyerCoins: number;
      feeAmount: number;
      sellerPayout: number;
      acquiredCard: SkillCardData;
    }
  | {
      ok: false;
      error: string;
    } {
  if (params.listing.isPlayerListing) {
    return { ok: false, error: 'You cannot buy your own listing.' };
  }
  if (params.buyerCoins < params.listing.price) {
    return {
      ok: false,
      error: `Not enough coins. Need ${params.listing.price} coins.`,
    };
  }

  const feeAmount = calculateMarketFee(params.listing.price);
  const sellerPayout = params.listing.price - feeAmount;

  return {
    ok: true,
    nextBuyerCoins: params.buyerCoins - params.listing.price,
    feeAmount,
    sellerPayout,
    acquiredCard: {
      ...params.listing.card,
      id:
        params.ownedCardIdOverride ??
        `${params.listing.card.id}-owned-${Date.now()}`,
    },
  };
}

export function submitBuyerNegotiation(params: {
  listing: MarketListing;
  buyerId: string;
  buyerName: string;
  offerPrice: number;
  buyerCoins: number;
  offerIdOverride?: string;
  ownedCardIdOverride?: string;
}):
  | {
      ok: true;
      accepted: boolean;
      offer: NegotiationOffer;
      nextBuyerCoins: number;
      acquiredCard: SkillCardData | null;
      message: string;
    }
  | {
      ok: false;
      error: string;
    } {
  if (params.listing.isPlayerListing) {
    return { ok: false, error: 'Cannot negotiate on your own listing.' };
  }

  const cleanOffer = Math.round(params.offerPrice);
  if (!Number.isFinite(cleanOffer) || cleanOffer < 5) {
    return { ok: false, error: 'Offer must be at least 5 coins.' };
  }
  if (cleanOffer > params.buyerCoins) {
    return {
      ok: false,
      error: `Insufficient coins for a ${cleanOffer}-coin offer.`,
    };
  }

  const feeAmount = calculateMarketFee(cleanOffer);
  const sellerPayout = cleanOffer - feeAmount;
  const minAcceptedOffer = Math.max(5, Math.ceil(params.listing.price * 0.78));
  const accepted = cleanOffer >= minAcceptedOffer;

  const offer: NegotiationOffer = {
    id: params.offerIdOverride ?? `offer-${Date.now()}`,
    listingId: params.listing.id,
    buyerId: params.buyerId,
    buyerName: params.buyerName,
    sellerId: params.listing.sellerId,
    sellerName: params.listing.seller,
    offerPrice: cleanOffer,
    askingPrice: params.listing.price,
    feeAmount,
    sellerPayout,
    status: accepted ? 'accepted' : 'declined',
    createdAt: new Date().toISOString(),
  };

  if (!accepted) {
    return {
      ok: true,
      accepted: false,
      offer,
      nextBuyerCoins: params.buyerCoins,
      acquiredCard: null,
      message: `${params.listing.seller} declined ${cleanOffer} coins (expects at least ${minAcceptedOffer} coins).`,
    };
  }

  return {
    ok: true,
    accepted: true,
    offer,
    nextBuyerCoins: params.buyerCoins - cleanOffer,
    acquiredCard: {
      ...params.listing.card,
      id:
        params.ownedCardIdOverride ??
        `${params.listing.card.id}-neg-${Date.now()}`,
    },
    message: `${params.listing.seller} accepted ${cleanOffer} coins! Debited ${cleanOffer} coins; seller received ${sellerPayout} coins (-${feeAmount} fee).`,
  };
}

const BUYER_HANDLES = [
  'Kim_Dokja',
  'Yoo_Joonghyuk',
  'Han_Sooyoung',
  'Jung_Heewon',
  'Lee_Jihye',
];

export function generateIncomingBuyerOffer(
  listing: MarketListing,
  rng: () => number = Math.random
): NegotiationOffer {
  const factor = 0.82 + Math.max(0, Math.min(0.999, rng())) * 0.14;
  const offerPrice = Math.max(5, Math.round(listing.price * factor));
  const feeAmount = calculateMarketFee(offerPrice);
  const sellerPayout = offerPrice - feeAmount;
  const buyerIdx = Math.floor(
    Math.max(0, Math.min(0.999, rng())) * BUYER_HANDLES.length
  );
  const buyerName = BUYER_HANDLES[buyerIdx];

  return {
    id: `incoming-offer-${Date.now()}-${Math.floor(rng() * 1000)}`,
    listingId: listing.id,
    buyerId: `npc-${buyerName.toLowerCase()}`,
    buyerName,
    sellerId: listing.sellerId,
    sellerName: listing.seller,
    offerPrice,
    askingPrice: listing.price,
    feeAmount,
    sellerPayout,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
}

export function acceptPlayerListingOffer(params: {
  listing: MarketListing;
  offerId: string;
  sellerCoins: number;
}):
  | {
      ok: true;
      acceptedOffer: NegotiationOffer;
      nextSellerCoins: number;
      feeAmount: number;
      sellerPayout: number;
    }
  | {
      ok: false;
      error: string;
    } {
  const offer = params.listing.offers?.find(
    (item) => item.id === params.offerId && item.status === 'pending'
  );
  if (!offer) {
    return { ok: false, error: 'Pending buyer offer not found.' };
  }

  const feeAmount = calculateMarketFee(offer.offerPrice);
  const sellerPayout = offer.offerPrice - feeAmount;

  return {
    ok: true,
    acceptedOffer: { ...offer, status: 'accepted', feeAmount, sellerPayout },
    nextSellerCoins: params.sellerCoins + sellerPayout,
    feeAmount,
    sellerPayout,
  };
}
