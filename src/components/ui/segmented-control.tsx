import type { LayoutRectangle } from 'react-native';
import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { cn } from '@/lib/cn';
import { useAppStore } from '@/lib/store/store';
import { easeOutTiming } from '@/lib/theme/motion';
import { Text } from './text';

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Equal-width segments across the full width; false hugs the labels. */
  fill?: boolean;
  accessibilityLabel?: string;
  className?: string;
};

const SLIDE = { duration: 200, easing: easeOutTiming };
const REDUCED_FADE = { duration: 120, reduceMotion: ReduceMotion.Never };

function useSlidingPill(value: string) {
  const reduceMotion = useReducedMotion();
  const framesRef = React.useRef<Record<string, LayoutRectangle>>({});
  const [measured, setMeasured] = React.useState(false);
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const opacity = useSharedValue(1);
  const pillStyle = useAnimatedStyle(() => ({ width: width.value, opacity: opacity.value, transform: [{ translateX: x.value }] }));

  React.useEffect(() => {
    const frame = framesRef.current[value];
    if (!frame) return;
    width.value = frame.width;
    x.value = reduceMotion ? frame.x : withTiming(frame.x, SLIDE);
    if (reduceMotion) {
      opacity.value = 0;
      opacity.value = withTiming(1, REDUCED_FADE);
    }
  }, [value, reduceMotion, x, width, opacity]);

  const onSegmentLayout = (segment: string, frame: LayoutRectangle) => {
    framesRef.current[segment] = frame;
    if (segment !== value) return;
    width.value = frame.width;
    // The selected label is bolder, so its segment can re-measure mid-slide; retarget instead of jumping.
    x.value = measured && !reduceMotion ? withTiming(frame.x, SLIDE) : frame.x;
    setMeasured(true);
  };

  return { measured, pillStyle, onSegmentLayout };
}

export function SegmentedControl<T extends string>({ options, value, onChange, fill = true, accessibilityLabel, className }: SegmentedControlProps<T>) {
  const isCompact = useAppStore.use.density() === 'compact';
  const { measured, pillStyle, onSegmentLayout } = useSlidingPill(value);
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      className={cn('rounded-full border border-border bg-segment-track p-1 dark:border-transparent', !fill && 'self-start', className)}
    >
      <View className="flex-row">
        {measured && (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, bottom: 0, left: 0 }, pillStyle]}>
            <View className="flex-1 rounded-full bg-segment-selected" />
          </Animated.View>
        )}
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              onPress={() => onChange(option.value)}
              onLayout={(event) => onSegmentLayout(option.value, event.nativeEvent.layout)}
              className={cn('items-center justify-center rounded-full', isCompact ? 'h-8.5' : 'h-9.5', fill ? 'flex-1 px-1' : 'px-4', selected && !measured && 'bg-segment-selected')}
            >
              <Text numberOfLines={1} className={cn('text-sm', selected ? 'font-medium text-foreground' : 'text-muted-foreground')}>
                {option.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
