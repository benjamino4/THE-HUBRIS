import test from 'node:test';
import assert from 'node:assert/strict';
import { STARTER_INVENTORY } from '../data/skills';
import {
  acceptPlayerListingOffer,
  buyListingDirect,
  calculateMarketFee,
  generateIncomingBuyerOffer,
  giftSkillCardToAlly,
  listSkillCardForSale,
  SEED_MARKET_LISTINGS,
  submitBuyerNegotiation,
} from './marketEconomy';

test('listSkillCardForSale and giftSkillCardToAlly enforce min 3 cards and adjust active deck', () => {
  const deckIds = STARTER_INVENTORY.slice(0, 3).map((c) => c.id);
  const listed = listSkillCardForSale({
    cardId: deckIds[0],
    askingPrice: 120,
    sellerId: 'ply-1',
    sellerName: 'Kaelen',
    inventoryCards: STARTER_INVENTORY,
    activeDeckIds: deckIds,
    listingIdOverride: 'lst-1',
  });

  assert.equal(listed.ok, true);
  if (!listed.ok) return;
  assert.equal(listed.nextInventory.length, STARTER_INVENTORY.length - 1);
  assert.equal(listed.nextActiveDeckIds.length, 3);
  assert.equal(listed.listing.isPlayerListing, true);
  assert.equal(listed.listing.price, 120);

  const gifted = giftSkillCardToAlly({
    cardId: listed.nextInventory[0].id,
    recipientName: '@Yoo_Joonghyuk',
    inventoryCards: listed.nextInventory,
    activeDeckIds: listed.nextActiveDeckIds,
  });
  assert.equal(gifted.ok, true);
  if (!gifted.ok) return;
  assert.equal(gifted.giftRecord.recipientName, 'Yoo_Joonghyuk');
  assert.equal(gifted.nextInventory.length, STARTER_INVENTORY.length - 2);

  // Reject when only 3 cards remain
  const minInventory = STARTER_INVENTORY.slice(0, 3);
  const blocked = giftSkillCardToAlly({
    cardId: minInventory[0].id,
    recipientName: 'Han_Sooyoung',
    inventoryCards: minInventory,
    activeDeckIds: minInventory.map((c) => c.id),
  });
  assert.equal(blocked.ok, false);
});

test('buyer negotiation accepts fair offer, debits buyer, deducts 5% fee, and rejects lowball', () => {
  const listing = SEED_MARKET_LISTINGS[0]; // price 160

  const lowball = submitBuyerNegotiation({
    listing,
    buyerId: 'ply-1',
    buyerName: 'Kaelen',
    offerPrice: 60,
    buyerCoins: 500,
  });
  assert.equal(lowball.ok, true);
  if (lowball.ok) {
    assert.equal(lowball.accepted, false);
    assert.equal(lowball.nextBuyerCoins, 500);
    assert.equal(lowball.acquiredCard, null);
  }

  const fair = submitBuyerNegotiation({
    listing,
    buyerId: 'ply-1',
    buyerName: 'Kaelen',
    offerPrice: 140,
    buyerCoins: 500,
    ownedCardIdOverride: 'owned-neg-1',
  });
  assert.equal(fair.ok, true);
  if (fair.ok) {
    assert.equal(fair.accepted, true);
    assert.equal(fair.nextBuyerCoins, 500 - 140);
    assert.equal(fair.offer.feeAmount, calculateMarketFee(140));
    assert.equal(fair.offer.sellerPayout, 140 - calculateMarketFee(140));
    assert.equal(fair.acquiredCard?.id, 'owned-neg-1');
  }

  const direct = buyListingDirect({
    listing,
    buyerCoins: 500,
  });
  assert.equal(direct.ok, true);
  if (direct.ok) {
    assert.equal(direct.nextBuyerCoins, 500 - 160);
    assert.equal(direct.feeAmount, 8);
    assert.equal(direct.sellerPayout, 152);
  }
});

test('acceptPlayerListingOffer transfers negotiated price minus 5% fee to seller', () => {
  const listed = listSkillCardForSale({
    cardId: STARTER_INVENTORY[0].id,
    askingPrice: 200,
    sellerId: 'ply-1',
    sellerName: 'Kaelen',
    inventoryCards: STARTER_INVENTORY,
    activeDeckIds: STARTER_INVENTORY.map((c) => c.id),
    listingIdOverride: 'lst-player-1',
  });
  assert.equal(listed.ok, true);
  if (!listed.ok) return;

  const incomingOffer = generateIncomingBuyerOffer(listed.listing, () => 0.5);
  const listingWithOffer = {
    ...listed.listing,
    offers: [incomingOffer],
  };

  const accepted = acceptPlayerListingOffer({
    listing: listingWithOffer,
    offerId: incomingOffer.id,
    sellerCoins: 1000,
  });
  assert.equal(accepted.ok, true);
  if (!accepted.ok) return;

  assert.equal(
    accepted.feeAmount + accepted.sellerPayout,
    incomingOffer.offerPrice
  );
  assert.equal(accepted.nextSellerCoins, 1000 + accepted.sellerPayout);
});
