/* eslint-disable react-refresh/only-export-components */
import type { PressableStateCallbackType, StyleProp, TextProps, ViewStyle } from 'react-native';
import type { PressableScaleProps } from './pressable-scale';
import * as React from 'react';
import { ActivityIndicator, Text } from 'react-native';
import { tv } from '@/lib/cn';
import { PressableScale } from './pressable-scale';

export const buttonTv = tv({
  slots: {
    container: 'flex flex-row items-center justify-center rounded-full px-4',
    label: 'items-center text-center font-sans text-base/tight font-medium',
    indicator: 'accent-background',
  },
  variants: {
    color: {
      'primary': {
        container: 'bg-primary',
        label: 'text-primary-foreground',
        indicator: 'accent-foreground',
      },
      'default': {
        container: 'bg-foreground',
        label: 'text-background',
        indicator: 'accent-background',
      },
      'default-alt': {
        container: 'bg-background',
        label: 'text-foreground',
        indicator: 'accent-foreground',
      },
      'secondary': {
        container: 'border border-border bg-card',
        label: 'text-foreground',
        indicator: 'accent-foreground',
      },
      'tonal': {
        container: 'bg-card-2',
        label: 'text-foreground',
        indicator: 'accent-foreground',
      },
      'secondary-alt': {
        container: 'bg-muted-foreground',
        label: 'text-foreground dark:text-background',
        indicator: 'accent-foreground dark:accent-background',
      },
      'success': {
        container: 'bg-success-600',
        label: 'text-white',
        indicator: 'accent-white',
      },
      'warning': {
        container: 'bg-warning-600',
        label: 'text-white',
        indicator: 'accent-white',
      },
      'danger': {
        container: 'bg-danger',
        label: 'text-danger-foreground',
        indicator: 'accent-danger-foreground',
      },
    },
    size: {
      '2xs': {
        container: 'h-7 px-2',
        label: 'text-xs/tight font-normal',
        indicator: 'size-2',
      },
      'xs': {
        container: 'h-8 px-2',
        label: 'text-xs/tight font-normal',
        indicator: 'size-2',
      },
      'sm': {
        container: 'h-10 px-3',
        label: 'text-sm/tight',
        indicator: 'size-3',
      },
      'md': {
        container: 'h-12 px-4',
        label: 'text-base/tight',
        indicator: 'size-4',
      },
      'lg': {
        container: 'h-14 px-5',
        label: 'text-lg/tight',
        indicator: 'size-5',
      },
      'xl': {
        container: 'h-16 px-6',
        label: 'text-xl/tight',
        indicator: 'size-6',
      },
      '2xl': {
        container: 'h-18 px-7',
        label: 'text-xl/tight',
        indicator: 'size-7',
      },
    },
    disabled: {
      true: {
        container: 'opacity-40',
      },
    },
    fullWidth: {
      true: {
        container: 'w-full',
      },
      false: {
        container: 'self-center',
      },
    },
  },
  defaultVariants: {
    disabled: false,
    fullWidth: false,
    size: 'md',
  },
});

const BUTTON_SIZES = ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl'] as const;
type ButtonSize = (typeof BUTTON_SIZES)[number];

const MIN_COMPACT_INDEX = BUTTON_SIZES.indexOf('sm');

/** Compact drops one size step, but never below `sm`, so buttons stay comfortable to tap. */
export function densitySize(size: ButtonSize, density: string): ButtonSize {
  const index = BUTTON_SIZES.indexOf(size);
  return density === 'compact' && index > MIN_COMPACT_INDEX ? BUTTON_SIZES[index - 1] : size;
}

export function getPressedStyle(state: PressableStateCallbackType, style?: StyleProp<ViewStyle> | ((state: PressableStateCallbackType) => StyleProp<ViewStyle>), enabled = true): StyleProp<ViewStyle> {
  return [
    typeof style === 'function' ? style(state) : style,
    state.pressed && enabled && { opacity: 0.7 },
  ];
}

export type ButtonProps = {
  label?: string;
  loading?: boolean;
  iconLeft?: React.ReactNode;
  iconRight?: React.ReactNode;
  className?: string;
  indicatorClassName?: string;
  textClassName?: string;
  textProps?: TextProps;
  indicatorSize?: 'small' | 'large' | number;
} & PressableScaleProps;

export function Button({
  ref,
  iconLeft,
  iconRight,
  label: text,
  loading = false,
  testID,
  textClassName = '',
  textProps,
  indicatorClassName = '',
  indicatorSize = 'small',
  style,
  disabled = false,
  ...props
}: ButtonProps) {
  return (
    <PressableScale
      disabled={disabled || loading}
      style={style}
      {...props}
      ref={ref}
      testID={testID}
    >
      {props.children || (
        <>
          {loading
            ? (
                <ActivityIndicator
                  size={indicatorSize}
                  className={indicatorClassName}
                  testID={testID ? `${testID}-activity-indicator` : undefined}
                />
              )
            : (
                <>
                  {iconLeft}
                  <Text
                    testID={testID ? `${testID}-label` : undefined}
                    className={textClassName}
                    {...textProps}
                  >
                    {text}
                  </Text>
                  {iconRight}
                </>
              )}
        </>
      )}
    </PressableScale>
  );
}
