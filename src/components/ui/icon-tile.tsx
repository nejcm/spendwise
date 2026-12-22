import type { VariantProps } from 'tailwind-variants';
import * as React from 'react';
import { View } from 'react-native';
import { cn, tv } from '@/lib/cn';
import { hexWithOpacity } from '@/lib/theme/colors';
import { Text } from './text';

const iconTile = tv({
  slots: {
    base: 'items-center justify-center overflow-hidden dark:bg-card-2',
    emoji: 'text-center',
  },
  variants: {
    size: {
      sm: { base: 'size-10 rounded-xl', emoji: 'text-lg' },
      md: { base: 'size-10.5 rounded-xl', emoji: 'text-[19px]' },
      lg: { base: 'size-11.5 rounded-tile', emoji: 'text-xl' },
    },
  },
  defaultVariants: { size: 'md' },
});

export type IconTileProps = VariantProps<typeof iconTile> & {
  /** Hex hue; the tile shows it at ~10% alpha. */
  color?: string | null;
  icon?: string | null;
  className?: string;
  children?: React.ReactNode;
};

export function IconTile({ color, icon, size, className, children }: IconTileProps) {
  const styles = iconTile({ size });
  const tint = hexWithOpacity(color, 26);
  return (
    <View className={styles.base({ className: cn(!tint && 'bg-card-2', className) })}>
      {/* A separate layer so dark mode tints the grey tile instead of the near-black page, which turns hues muddy. */}
      {!!tint && <View className="absolute inset-0" style={{ backgroundColor: tint }} />}
      {children ?? <Text className={styles.emoji()}>{icon}</Text>}
    </View>
  );
}
