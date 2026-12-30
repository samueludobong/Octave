import { File, Paths } from 'expo-file-system';
import {
  ErrorCode,
  fetchProducts,
  finishTransaction,
  getAvailablePurchases,
  initConnection,
  purchaseUpdatedListener,
  requestPurchase,
  restorePurchases,
  type Purchase,
} from 'expo-iap';
import { AppState, Platform } from 'react-native';

import { HAS_PRO_SWITCH, PLANS, type PlanId } from '@/constants/pro';

export type Ownership = {
  lifetime: boolean;
  monthly: { renews: boolean; endsAt: number | null } | null;
};

type Offer = {
  /** As the store writes it, in the buyer's currency. */
  price: string;
  /** Google Play sells a subscription through one of its offers. */
  androidOfferToken?: string;
};

type Purchases = {
  /** What the store last said, kept on the phone so Pro works offline and from the first frame. */
  ownership: Ownership;
  offers: Partial<Record<PlanId, Offer>>;
};

export type BuyResult = 'bought' | 'cancelled' | 'waiting';

const NOTHING_OWNED: Ownership = { lifetime: false, monthly: null };
const HAS_STORE = Platform.OS === 'ios' || Platform.OS === 'android';

const getFile = () => new File(Paths.document, 'pro.json');

function readSaved(): Ownership {
  try {
    const file = getFile();
    return file.exists ? JSON.parse(file.textSync()) : NOTHING_OWNED;
  } catch {
    return NOTHING_OWNED;
  }
}

let state: Purchases = { ownership: readSaved(), offers: {} };
const listeners = new Set<() => void>();

function update(changes: Partial<Purchases>) {
  state = { ...state, ...changes };
  listeners.forEach((listener) => listener());
}

export const readPurchases = () => state;

export function subscribeToPurchases(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const ownsPro = ({ lifetime, monthly }: Ownership) => lifetime || monthly !== null;

const getPlan = (id: PlanId) => PLANS.find((plan) => plan.id === id)!;

let connection: Promise<unknown> | null = null;

/** Connects once. After a failure, the next call tries again. */
function connect() {
  connection ??= initConnection().catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}

/** Asks the store what's owned now, so expired and refunded purchases drop off too. */
async function refreshOwnership() {
  await connect();
  const owned = (await getAvailablePurchases()).filter(
    ({ purchaseState }) => purchaseState === 'purchased'
  );
  const find = (id: PlanId) => owned.find(({ productId }) => productId === getPlan(id).productId);

  const monthly = find('monthly');
  const renewsOnIOS = monthly && 'renewalInfoIOS' in monthly && monthly.renewalInfoIOS?.willAutoRenew;
  const ownership: Ownership = {
    lifetime: find('lifetime') !== undefined,
    monthly: monthly
      ? {
          renews: Platform.OS === 'ios' ? renewsOnIOS === true : monthly.isAutoRenewing,
          endsAt: ('expirationDateIOS' in monthly && monthly.expirationDateIOS) || null,
        }
      : null,
  };
  update({ ownership });
  try {
    getFile().write(JSON.stringify(ownership));
  } catch (error) {
    // Losing this only means Pro shows up a moment later next time.
    console.warn('Could not save the purchase', error);
  }
}

async function loadOffers() {
  await connect();
  const products = (await fetchProducts({ skus: PLANS.map((plan) => plan.productId), type: 'all' })) ?? [];
  const offers: Purchases['offers'] = {};
  for (const plan of PLANS) {
    const product = products.find(({ id }) => id === plan.productId);
    if (!product) continue;
    const token = product.subscriptionOffers?.find((offer) => offer.offerTokenAndroid)?.offerTokenAndroid;
    offers[plan.id] = { price: product.displayPrice, androidOfferToken: token ?? undefined };
  }
  update({ offers });
}

/** Purchases have to be marked as delivered, or the store sends them again (and Google refunds them). */
async function deliver(purchase: Purchase) {
  if (purchase.purchaseState === 'purchased') await finishTransaction({ purchase });
  await refreshOwnership();
}

/** Brings purchases and prices up to date. Being offline is fine: what was saved still counts. */
function refresh() {
  refreshOwnership().catch((error) => console.log('Could not check purchases', error));
  if (Object.keys(state.offers).length < PLANS.length) {
    loadOffers().catch((error) => console.log('Could not load the prices', error));
  }
}

/** Keeps up with the store while the app runs. Returns a function that stops it. */
export function watchPurchases() {
  if (!HAS_STORE) return () => {};
  // Also reports what happens elsewhere: renewals, a parent's approval, another device.
  const purchases = purchaseUpdatedListener((purchase) => {
    deliver(purchase).catch((error) => console.warn('Could not finish a purchase', error));
  });
  const appState = AppState.addEventListener('change', (next) => {
    if (next === 'active') refresh();
  });
  refresh();
  return () => {
    purchases.remove();
    appState.remove();
  };
}

const getCode = (error: unknown) =>
  error instanceof Error && 'code' in error ? error.code : null;

export async function buy(id: PlanId): Promise<BuyResult> {
  const { productId: sku } = getPlan(id);
  await connect();
  if (!state.offers[id]) await loadOffers();
  const offer = state.offers[id];
  if (!offer) throw new Error(`The store has no product called ${sku}`);

  let result: Purchase | Purchase[] | null;
  try {
    if (id === 'monthly') {
      const subscriptionOffers = offer.androidOfferToken
        ? [{ sku, offerToken: offer.androidOfferToken }]
        : [];
      result = await requestPurchase({
        type: 'subs',
        request: { apple: { sku }, google: { skus: [sku], subscriptionOffers } },
      });
    } else {
      result = await requestPurchase({
        type: 'in-app',
        request: { apple: { sku }, google: { skus: [sku] } },
      });
    }
  } catch (error) {
    const code = getCode(error);
    if (code === ErrorCode.UserCancelled) return 'cancelled';
    // Waiting for a parent or the bank. It arrives through the listener once it's approved.
    if (code === ErrorCode.DeferredPayment) return 'waiting';
    throw error;
  }
  await refreshOwnership();
  const { lifetime, monthly } = state.ownership;
  if (id === 'lifetime' ? lifetime : monthly) return 'bought';
  if ([result].flat().some((purchase) => purchase?.purchaseState === 'pending')) return 'waiting';
  throw new Error(`The store accepted ${sku} but doesn’t list it as owned`);
}

/**
 * Looks for purchases made on another phone or before reinstalling. Resolves to whether Pro is
 * owned, or null if the sign-in was cancelled.
 */
export async function restore(): Promise<boolean | null> {
  await connect();
  try {
    await restorePurchases();
  } catch (error) {
    if (getCode(error) === ErrorCode.UserCancelled) return null;
    throw error;
  }
  await refreshOwnership();
  return ownsPro(state.ownership);
}

let isUnlockedForTesting = HAS_PRO_SWITCH;

/** Builds with the switch start with Pro unlocked. Turning it off shows the app without Pro. */
export const readTestUnlock = () => isUnlockedForTesting;

export function setTestUnlock(isUnlocked: boolean) {
  isUnlockedForTesting = HAS_PRO_SWITCH && isUnlocked;
  update({});
}
