import type { DimensionValue } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import { cn } from '@/lib/cn';
import { useThemeConfig } from '../../lib/theme/use-theme-config';

const DARK_GRADIENT = ['#31343b', '#4b4f59', '#31343b'] as const;
const LIGHT_GRADIENT = ['#e6e7e8', '#babcbf', '#e6e7e8'] as const;
/** Gradient width relative to the box it sweeps across. */
const GRADIENT_SCALE = 6;

function ShimmerGradient({ colors, boxWidth }: { colors: typeof DARK_GRADIENT | typeof LIGHT_GRADIENT; boxWidth: SharedValue<number> }) {
  const mounted = useSharedValue(false);
  useEffect(() => {
    mounted.value = true;
  }, [mounted]);

  const sweep = useAnimatedStyle(() => ({
    width: boxWidth.value * GRADIENT_SCALE,
    // The zero delay starts the fade one frame later, as it always has.
    opacity: mounted.value ? withDelay(0, withTiming(1, { duration: 200 })) : 0,
    transform: [{
      translateX: mounted.value
        ? withDelay(200, withRepeat(withTiming(-boxWidth.value * (GRADIENT_SCALE - 1), { duration: 3000 }), -1, true))
        : 0,
    }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, sweep]}>
      <LinearGradient colors={colors} start={{ x: 0.1, y: 1 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

function Shimmer({ height = 32 }: { height?: DimensionValue }) {
  const theme = useThemeConfig();
  const colors = theme.dark ? DARK_GRADIENT : LIGHT_GRADIENT;
  const boxWidth = useSharedValue(0);

  return (
    <View style={{ height, minHeight: height, minWidth: '100%' }}>
      <View
        style={{ position: 'absolute', top: 0, left: 0, width: '100%', height, borderRadius: 8, overflow: 'hidden', backgroundColor: colors[0] }}
        onLayout={(event) => boxWidth.set(event.nativeEvent.layout.width)}
        pointerEvents="none"
      >
        <ShimmerGradient key={theme.dark ? 'dark' : 'light'} colors={colors} boxWidth={boxWidth} />
      </View>
    </View>
  );
}

export type SkeletonBoxProps = {
  height?: number | DimensionValue;
  width?: number | DimensionValue;
  className?: string;
};

export function Skeleton({ height, width, className }: SkeletonBoxProps) {
  return (
    <View className={className}>
      <View style={{ width }}><Shimmer height={height} /></View>
    </View>
  );
}

type LoaderDimensions = [number | DimensionValue, number | DimensionValue, string?][];
export type SkeletonRowsProps = {
  count?: number;
  /** Array of [width, height] pairs */
  dimensions?: LoaderDimensions;
  className?: string;
};

const rowDefault: LoaderDimensions = [['100%', 48], ['75%', 32], ['50%', 32], ['100%', 32]];
export function SkeletonRows({ count = 3, dimensions = rowDefault, className }: SkeletonRowsProps) {
  return (
    <View className={cn('flex-col gap-2', className)}>
      {Array.from({ length: count }, (_, i) => {
        const [width, height, cls] = dimensions[i % dimensions.length];
        return (
          <View key={i} style={{ width }} className={cls}>
            <Shimmer height={height} />
          </View>
        );
      })}
    </View>
  );
}

export type SkeletonGridProps = {
  cols: number;
  rows: number;
  className?: string;
  heights?: (number | DimensionValue)[];
};
const gridDefault: (number | DimensionValue)[] = [100, 100];
export function SkeletonGrid({ cols = 2, rows = 3, className, heights = gridDefault }: SkeletonGridProps) {
  return (
    <View className={cn(`flex-1 flex-row flex-wrap justify-between gap-y-2`, className)}>
      {Array.from({ length: cols * rows }, (_, i) => (
        <View key={i} style={{ width: `${(100 / cols) - 1}%` }}>
          <Shimmer height={heights[i % heights.length]} />
        </View>
      ))}
    </View>
  );
}
