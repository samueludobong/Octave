import { deepLinkToSubscriptions } from 'expo-iap';
import { Image } from 'expo-image';
import { SymbolView } from 'expo-symbols';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { ActivityIndicator, Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { PlanOption } from '@/components/settings/plan-option';
import { Brand } from '@/constants/brand';
import { PLANS, PRIVACY_URL, PRO_FEATURES, TERMS_URL, type PlanId } from '@/constants/pro';
import { buy, ownsPro, readPurchases, restore, type Ownership } from '@/data/purchases';
import { usePurchases } from '@/hooks/use-pro';

const STORE = Platform.OS === 'android' ? 'Google Play' : 'the App Store';

function manageSubscription() {
  const monthly = PLANS.find(({ id }) => id === 'monthly')!;
  deepLinkToSubscriptions({ skuAndroid: monthly.productId }).catch((error) => {
    console.warn('Could not open the subscription', error);
    Alert.alert('Couldn’t open your subscription', `You can manage it in ${STORE}.`);
  });
}

function describe({ lifetime, monthly }: Ownership) {
  if (lifetime) return 'Lifetime. Everything is unlocked for good.';
  if (!monthly?.endsAt) return 'Monthly. Everything is unlocked.';
  const date = new Date(monthly.endsAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
  return monthly.renews ? `Monthly. Renews on ${date}.` : `Monthly. Ends on ${date}.`;
}

/** The paywall. Once Pro is bought it shows the plan instead, and offers Lifetime to subscribers. */
export function ProSection() {
  const { ownership, offers } = usePurchases();
  const [choice, setChoice] = useState<PlanId>('monthly');
  const [busy, setBusy] = useState<'buying' | 'restoring' | null>(null);

  const isPro = ownsPro(ownership);
  const plans = PLANS.filter(({ id }) => !ownership.lifetime && !(ownership.monthly && id === 'monthly'));
  const plan = plans.find(({ id }) => id === choice) ?? plans[0];
  // The planned prices only stand in while developing, before the products exist in the store.
  const getPrice = ({ id, plannedPrice }: (typeof PLANS)[number]) =>
    offers[id]?.price ?? (__DEV__ ? plannedPrice : undefined);

  const purchase = async () => {
    setBusy('buying');
    try {
      const result = await buy(plan.id);
      if (result === 'waiting') {
        Alert.alert('Waiting for approval', 'Octave Pro unlocks as soon as the purchase is approved.');
      } else if (result === 'bought' && plan.id === 'lifetime' && readPurchases().ownership.monthly?.renews) {
        Alert.alert(
          'Cancel your monthly plan',
          'Lifetime is yours. Your monthly plan keeps charging until you cancel it.',
          [
            { text: 'Later', style: 'cancel' },
            { text: 'Manage plan', isPreferred: true, onPress: manageSubscription },
          ]
        );
      }
    } catch (error) {
      console.log('Could not buy', plan.id, error);
      Alert.alert('The purchase didn’t go through', `Couldn’t buy this from ${STORE}. Please try again.`);
    }
    setBusy(null);
  };

  const restorePro = async () => {
    setBusy('restoring');
    try {
      const isOwned = await restore();
      if (isOwned !== null) {
        Alert.alert(
          isOwned ? 'Octave Pro is restored' : 'Nothing to restore',
          isOwned ? undefined : `No Octave Pro purchase was found on this ${STORE.replace('the ', '')} account.`
        );
      }
    } catch (error) {
      console.log('Could not restore', error);
      Alert.alert('Couldn’t restore', `Couldn’t reach ${STORE}. Please try again.`);
    }
    setBusy(null);
  };

  return (
    <View style={styles.card}>
      <View style={styles.record}>
        <Image
          source={require('@/assets/images/brand/turntable-record.png')}
          style={StyleSheet.absoluteFill}
        />
      </View>
      <Text accessibilityRole="header" style={styles.title}>
        Octave Pro
      </Text>
      {isPro && <Text style={styles.status}>{describe(ownership)}</Text>}

      <View style={styles.features}>
        {PRO_FEATURES.map(({ title, detail, icon }) => (
          <View key={title} accessible style={styles.feature}>
            <SymbolView name={icon} size={22} tintColor={Brand.red} style={styles.icon} />
            <View style={styles.featureText}>
              <Text style={styles.featureTitle}>{title}</Text>
              <Text style={styles.featureDetail}>{detail}</Text>
            </View>
          </View>
        ))}
      </View>

      {plan && (
        <>
          <View accessibilityRole="radiogroup" style={styles.plans}>
            {plans.map((option) => (
              <PlanOption
                key={option.id}
                {...option}
                price={getPrice(option)}
                isSelected={option === plan}
                onPress={() => setChoice(option.id)}
              />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ busy: busy === 'buying', disabled: busy !== null }}
            accessibilityLabel={plan.id === 'monthly' ? 'Subscribe monthly' : 'Buy lifetime'}
            disabled={busy !== null}
            onPress={purchase}
            style={({ pressed }) => [styles.button, (pressed || busy !== null) && styles.dimmed]}>
            {busy === 'buying' ? (
              <ActivityIndicator color={Brand.text} />
            ) : (
              <Text style={styles.buttonLabel}>
                {plan.id === 'monthly' ? 'Subscribe' : 'Buy Lifetime'}
              </Text>
            )}
          </Pressable>
          {plan.id === 'monthly' && (
            <Text style={styles.terms}>
              Your subscription renews every month{getPrice(plan) && ` at ${getPrice(plan)}`} until you
              cancel it in {STORE}, at least a day before it renews.
            </Text>
          )}
        </>
      )}

      <View style={styles.links}>
        {ownership.monthly && <TextButton label="Manage plan" onPress={manageSubscription} />}
        {!ownership.lifetime && (
          <TextButton
            label={busy === 'restoring' ? 'Restoring…' : 'Restore purchases'}
            disabled={busy !== null}
            onPress={restorePro}
          />
        )}
      </View>
      {plan && (
        <View style={styles.links}>
          <TextButton isSmall label="Terms of Use" onPress={() => openBrowserAsync(TERMS_URL)} />
          {PRIVACY_URL && (
            <TextButton isSmall label="Privacy Policy" onPress={() => openBrowserAsync(PRIVACY_URL!)} />
          )}
        </View>
      )}
    </View>
  );
}

type TextButtonProps = {
  label: string;
  isSmall?: boolean;
  disabled?: boolean;
  onPress: () => void;
};

function TextButton({ label, isSmall, disabled, onPress }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      hitSlop={6}
      onPress={onPress}
      style={({ pressed }) => [styles.textButton, (pressed || disabled) && styles.dimmed]}>
      <Text style={isSmall ? styles.smallLabel : styles.textLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    paddingTop: 22,
    paddingBottom: 14,
    paddingHorizontal: 18,
    borderRadius: 32,
    borderCurve: 'continuous',
    backgroundColor: Brand.surface,
  },
  record: {
    alignSelf: 'center',
    width: 68,
    height: 68,
    borderRadius: 34,
    boxShadow: '0px 0px 50px rgba(251,46,91,0.5)',
  },
  title: {
    marginTop: 14,
    color: Brand.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  status: {
    marginTop: 4,
    color: Brand.textMuted,
    fontSize: 15,
    textAlign: 'center',
  },
  features: {
    gap: 14,
    marginTop: 18,
    marginBottom: 4,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  icon: {
    width: 28,
    height: 26,
  },
  featureText: {
    flex: 1,
    gap: 1,
  },
  featureTitle: {
    color: Brand.text,
    fontSize: 16,
    fontWeight: '600',
  },
  featureDetail: {
    color: Brand.textMuted,
    fontSize: 14,
    lineHeight: 19,
  },
  plans: {
    gap: 10,
    marginTop: 16,
  },
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    marginTop: 16,
    borderRadius: 26,
    backgroundColor: Brand.red,
    boxShadow: Brand.redGlow,
  },
  dimmed: {
    opacity: 0.6,
  },
  buttonLabel: {
    color: Brand.text,
    fontSize: 17,
    fontWeight: '600',
  },
  terms: {
    marginTop: 14,
    color: Brand.textMuted,
    fontSize: 12.5,
    lineHeight: 17,
    textAlign: 'center',
  },
  links: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  textButton: {
    justifyContent: 'center',
    minHeight: 40,
  },
  textLabel: {
    color: Brand.red,
    fontSize: 16,
    fontWeight: '600',
  },
  smallLabel: {
    color: Brand.textMuted,
    fontSize: 13,
    textDecorationLine: 'underline',
  },
});
