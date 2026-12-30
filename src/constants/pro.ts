import type { SymbolViewProps } from 'expo-symbols';

export type PlanId = 'monthly' | 'lifetime';

type Plan = {
  id: PlanId;
  /** Has to match the product in App Store Connect and Google Play exactly. */
  productId: string;
  name: string;
  detail: string;
  /** Shown after the price. */
  period: string;
  /** What the store should charge in the US. Buyers see the store's own price, in their currency. */
  plannedPrice: string;
};

export const PLANS: Plan[] = [
  {
    id: 'monthly',
    productId: 'octave_pro_monthly',
    name: 'Monthly',
    detail: 'Cancel anytime.',
    period: ' / month',
    plannedPrice: '$2.99',
  },
  {
    id: 'lifetime',
    productId: 'octave_pro_lifetime',
    name: 'Lifetime',
    detail: 'Pay once. Yours for good.',
    period: ' once',
    plannedPrice: '$39.99',
  },
];

export const PRO_FEATURES: { title: string; detail: string; icon: SymbolViewProps['name'] }[] = [
  {
    title: 'Lyrics in time',
    detail: 'Lines light up as they’re sung.',
    icon: { ios: 'quote.bubble.fill', android: 'lyrics', web: 'lyrics' },
  },
  {
    title: 'Your pick of lyrics',
    detail: 'Search by hand when the match is wrong.',
    icon: { ios: 'text.magnifyingglass', android: 'manage_search', web: 'manage_search' },
  },
  {
    title: 'Convert to audio',
    detail: 'Convert video files or play as is.',
    icon: { ios: 'play.rectangle.fill', android: 'smart_display', web: 'smart_display' },
  },
];

/** Apple's standard terms, which cover any app that doesn't bring its own. */
export const TERMS_URL = 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/';

/** The App Store requires one next to a subscription. The link appears once this is filled in. */
export const PRIVACY_URL: string | null = null;

/**
 * Adds a switch to Settings that unlocks Pro without buying it. Always there in development.
 * A release build only gets it when built with EXPO_PUBLIC_PRO_SWITCH=1, for a personal phone.
 * Never set that for a build that goes to the App Store.
 */
export const HAS_PRO_SWITCH = __DEV__ || process.env.EXPO_PUBLIC_PRO_SWITCH === '1';
