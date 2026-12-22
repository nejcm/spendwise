import type { Href } from 'expo-router';
import type { SetupStepKey } from '../helpers';
import { useRouter } from 'expo-router';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { getPressedStyle, Text, useModalSheet } from '@/components/ui';
import { Check, ChevronRight, Upload } from '@/components/ui/icon';
import { BudgetSheet } from '@/features/stats/components/budget-sheet';
import { cn } from '@/lib/cn';
import { translate } from '@/lib/i18n';
import { hideSetupChecklist, useAppStore } from '@/lib/store/store';
import { easeOutTiming } from '@/lib/theme/motion';
import { useSetupSteps } from '../hooks';
import { COLLAPSE_MS, useSetupReveal } from '../setup-reveal';

const STEP_HREFS: Record<Exclude<SetupStepKey, 'budget'>, Href> = {
  profile: '/settings/profile',
  transaction: '/transactions/new',
  accounts: '/accounts/new',
};

const TICK_SPRING = { duration: 500, dampingRatio: 0.8 };
const REDUCED_FADE = { duration: 150, reduceMotion: ReduceMotion.Never };
// Home's gap-6, closed together with the card so nothing jumps when it unmounts.
const SECTION_GAP = 24;

function StepTick({ done }: { done: boolean }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(done ? 1 : 0);
  const style = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.value),
    transform: [{ scale: reduceMotion ? 1 : 0.8 + 0.2 * progress.value }],
  }));

  React.useEffect(() => {
    const to = done ? 1 : 0;
    progress.value = reduceMotion ? withTiming(to, REDUCED_FADE) : withSpring(to, TICK_SPRING);
  }, [done, reduceMotion, progress]);

  return (
    <View className="size-7 rounded-full border-[1.5px] border-muted-foreground">
      <Animated.View style={[{ position: 'absolute', inset: -1.5 }, style]}>
        <View className="flex-1 items-center justify-center rounded-full bg-accent">
          <Check size={14} strokeWidth={3} colorClassName="accent-accent-foreground" />
        </View>
      </Animated.View>
    </View>
  );
}

function ProgressSegment({ filled }: { filled: boolean }) {
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(filled ? 1 : 0);
  const style = useAnimatedStyle(() => reduceMotion ? { opacity: progress.value } : { transform: [{ scaleX: progress.value }] });

  React.useEffect(() => {
    progress.value = withTiming(filled ? 1 : 0, reduceMotion ? REDUCED_FADE : { duration: 300, easing: easeOutTiming });
  }, [filled, reduceMotion, progress]);

  return (
    <View className="h-1 flex-1 overflow-hidden rounded-full bg-track">
      <Animated.View style={[{ flex: 1, transformOrigin: 'left' }, style]}>
        <View className="flex-1 rounded-full bg-accent" />
      </Animated.View>
    </View>
  );
}

function Collapsible({ collapsed, children }: { collapsed: boolean; children: React.ReactNode }) {
  const reduceMotion = useReducedMotion();
  const height = useSharedValue(0);
  const progress = useSharedValue(0);
  const style = useAnimatedStyle(() => {
    const opacity = 1 - Math.min(1, progress.value * 1.25);
    if (reduceMotion || progress.value === 0) return { opacity };
    return { opacity, overflow: 'hidden', height: height.value * (1 - progress.value), marginBottom: -SECTION_GAP * progress.value };
  });

  React.useEffect(() => {
    if (collapsed) progress.value = withTiming(1, reduceMotion ? REDUCED_FADE : { duration: COLLAPSE_MS, easing: easeOutTiming });
  }, [collapsed, reduceMotion, progress]);

  return (
    <Animated.View
      pointerEvents={collapsed ? 'none' : 'auto'}
      onLayout={(event) => {
        if (!collapsed) height.value = event.nativeEvent.layout.height;
      }}
      style={style}
    >
      {children}
    </Animated.View>
  );
}

export function SetupChecklist({ accountCount, hasTransactions }: { accountCount: number; hasTransactions: boolean }) {
  const router = useRouter();
  const budgetSheet = useModalSheet();
  const hidden = useAppStore((state) => !!state.setupChecklistHidden);
  const { steps, leaving } = useSetupReveal(useSetupSteps({ accountCount, hasTransactions }), hidden);
  if (!steps) return null;
  const doneCount = steps.filter((step) => step.done).length;

  return (
    <Collapsible collapsed={leaving}>
      <View className="flex-row items-baseline justify-between pb-3">
        <Text accessibilityRole="header" className="text-header-title font-semibold">{translate('home.setup.title')}</Text>
        <View className="flex-row items-baseline gap-3">
          <Text className="text-sm text-muted-foreground">{translate('home.setup.progress', { done: doneCount, total: steps.length })}</Text>
          {hasTransactions && (
            <Pressable accessibilityRole="button" onPress={hideSetupChecklist} hitSlop={8} style={getPressedStyle}>
              <Text className="text-sm font-medium text-accent">{translate('home.setup.hide')}</Text>
            </Pressable>
          )}
        </View>
      </View>
      <View className="flex-row gap-1.5 pb-3.5">
        {steps.map((step, index) => <ProgressSegment key={step.key} filled={index < doneCount} />)}
      </View>
      <View className="rounded-card bg-card px-4.5 py-1">
        {steps.map(({ key, done }, index) => (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ checked: done }}
            onPress={() => (key === 'budget' ? budgetSheet.present() : router.push(STEP_HREFS[key]))}
            style={getPressedStyle}
            className={cn('h-18 flex-row items-center gap-3.5', index > 0 && 'border-t border-border')}
          >
            <StepTick done={done} />
            <View className="min-w-0 flex-1">
              <Text className={cn('text-row', done && 'text-muted-foreground')} numberOfLines={1}>{translate(`home.setup.${key}_title`)}</Text>
              <Text className="text-meta text-muted-foreground" numberOfLines={1}>{translate(`home.setup.${key}_body`)}</Text>
            </View>
            <ChevronRight size={18} colorClassName="accent-muted-foreground" />
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/settings/import-export')}
          style={getPressedStyle}
          className="h-18 flex-row items-center gap-3.5 border-t border-border"
        >
          <View className="size-7 items-center justify-center">
            <Upload size={18} strokeWidth={1.8} colorClassName="accent-muted-foreground" />
          </View>
          <View className="min-w-0 flex-1">
            <Text className="text-row" numberOfLines={1}>{translate('home.setup.import_csv')}</Text>
            <Text className="text-meta text-muted-foreground" numberOfLines={1}>{translate('import-export.import_csv_meta')}</Text>
          </View>
          <ChevronRight size={18} colorClassName="accent-muted-foreground" />
        </Pressable>
      </View>
      <BudgetSheet ref={budgetSheet.ref} />
    </Collapsible>
  );
}
