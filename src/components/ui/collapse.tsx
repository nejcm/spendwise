import * as React from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { easeOutTiming } from '@/lib/theme/motion';

const COLLAPSE_MS = 200;

export type CollapseProps = { open: boolean; children: React.ReactNode };

/** Expands and collapses its children by height, and unmounts them once closed. */
export function Collapse({ open, children }: CollapseProps) {
  const [mounted, setMounted] = React.useState(open);
  if (open && !mounted) setMounted(true);

  const height = useSharedValue(0);
  const progress = useSharedValue(open ? 1 : 0);
  const style = useAnimatedStyle(() => {
    // Initially open and not measured yet: keep the natural height instead of flashing closed.
    if (progress.value === 1 && height.value === 0) return { opacity: 1 };
    return { opacity: progress.value, height: height.value * progress.value };
  });

  const animate = React.useCallback((to: number) => {
    progress.value = withTiming(to, { duration: COLLAPSE_MS, easing: easeOutTiming });
  }, [progress]);

  React.useEffect(() => {
    if (open) {
      if (height.value > 0) animate(1);
      return;
    }
    animate(0);
    const timer = setTimeout(setMounted, COLLAPSE_MS, false);
    return () => clearTimeout(timer);
  }, [open, height, animate]);

  if (!mounted) return null;
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ overflow: 'hidden' }, style]}>
      <View
        onLayout={(event) => {
          const first = height.value === 0;
          height.value = event.nativeEvent.layout.height;
          if (first && open) animate(1);
        }}
      >
        {children}
      </View>
    </Animated.View>
  );
}
