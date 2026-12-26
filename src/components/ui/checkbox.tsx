/* eslint-disable react-refresh/only-export-components */
import type { PressableProps } from 'react-native';
import * as React from 'react';
import { useCallback, useEffect } from 'react';
import { I18nManager, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { useCSSVariable } from 'uniwind';
import { cn } from '@/lib/cn';
import { Text } from './text';

const checkboxSizes = {
  xs: 16,
  sm: 19,
  md: 22,
  lg: 26,
} as const;

const WIDTH = 50;
const HEIGHT = 28;
const THUMB_HEIGHT = 22;
const THUMB_WIDTH = 22;
const THUMB_OFFSET = 4;

export type RootProps = {
  onChange: (checked: boolean) => void;
  checked?: boolean;
  className?: string;
  accessibilityLabel: string;
  size?: 'sm' | 'md' | 'lg';
} & Omit<PressableProps, 'onPress'>;

export type IconProps = {
  checked: boolean;
  size?: RootProps['size'];
  disabled?: boolean;
};

export function Root({ checked = false, children, onChange, disabled, className = '', ...props }: RootProps) {
  const handleChange = useCallback(() => {
    onChange(!checked);
  }, [onChange, checked]);

  return (
    <Pressable
      onPress={handleChange}
      className={cn(`flex-row items-center`, className)}
      accessibilityState={{ checked }}
      disabled={disabled}
      {...props}
    >
      {children}
    </Pressable>
  );
}

type LabelProps = {
  text: string;
  className?: string;
  testID?: string;
};
function Label({ text, testID, className = '' }: LabelProps) {
  return (
    <Text testID={testID} className={`${className} pl-2`}>
      {text}
    </Text>
  );
}

export function CheckboxIcon({ checked = false, size = 'md', disabled = false }: IconProps) {
  const tick = String(useCSSVariable('--color-accent-foreground') ?? '#fff');
  const SIZE = checkboxSizes[size];
  return (
    <View
      style={{
        height: SIZE,
        width: SIZE,
      }}
      className={`items-center justify-center rounded-md border-2 transition-colors duration-150 ${disabled ? 'border-accent/50' : 'border-accent'} ${checked ? (disabled ? 'bg-accent/50' : 'bg-accent') : 'bg-transparent'}`}
    >
      <View className={`transition-opacity duration-100 ${checked ? 'opacity-100' : 'opacity-0'}`}>
        <Svg width={SIZE * 1.2} height={SIZE * 1.2} viewBox="0 0 24 24" fill="none">
          <Path
            d="m16.726 7-.64.633c-2.207 2.212-3.878 4.047-5.955 6.158l-2.28-1.928-.69-.584L6 12.66l.683.577 2.928 2.477.633.535.591-.584c2.421-2.426 4.148-4.367 6.532-6.756l.633-.64L16.726 7Z"
            fill={tick}
          />
        </Svg>
      </View>
    </View>
  );
}

function CheckboxRoot({ checked = false, children, ...props }: RootProps) {
  return (
    <Root checked={checked} accessibilityRole="checkbox" {...props}>
      {children}
    </Root>
  );
}

function CheckboxBase({
  checked = false,
  testID,
  label,
  size = 'md',
  ...props
}: RootProps & { label?: string }) {
  return (
    <CheckboxRoot checked={checked} testID={testID} {...props}>
      <CheckboxIcon checked={checked} size={size} disabled={!!props.disabled} />
      {label ? <Label text={label} testID={testID ? `${testID}-label` : undefined} className={`pr-2 ${props.disabled ? 'opacity-50' : ''}`} /> : null}
    </CheckboxRoot>
  );
}

export const Checkbox = Object.assign(CheckboxBase, {
  Icon: CheckboxIcon,
  Root: CheckboxRoot,
  Label,
});

export function RadioIcon({ checked = false, size = 'md' }: IconProps) {
  const foreground = useCSSVariable('--color-foreground') ?? '#000000';
  const background = useCSSVariable('--color-gray-400') ?? '#CCCFD6';
  const color = checked ? String(foreground) : String(background);
  const SIZE = checkboxSizes[size];
  const mounted = useSharedValue(false);
  useEffect(() => {
    mounted.value = true;
  }, [mounted]);
  const ringStyle = useAnimatedStyle(() => ({ borderColor: mounted.value ? withTiming(color, { duration: 100 }) : '#CCCFD6' }));
  const dotStyle = useAnimatedStyle(() => ({ opacity: mounted.value ? withTiming(checked ? 1 : 0, { duration: 50 }) : 0 }));

  return (
    <Animated.View
      style={[{ height: SIZE, width: SIZE }, ringStyle]}
      className="items-center justify-center rounded-xl border-2 bg-transparent"
    >
      <Animated.View className={`size-3 rounded-lg ${checked && 'bg-foreground'}`} style={dotStyle} />
    </Animated.View>
  );
}

function RadioRoot({ checked = false, children, ...props }: RootProps) {
  return (
    <Root checked={checked} accessibilityRole="radio" {...props}>
      {children}
    </Root>
  );
}

function RadioBase({ checked = false, testID, label, size = 'md', ...props }: RootProps & { label?: string }) {
  return (
    <RadioRoot checked={checked} testID={testID} {...props}>
      <RadioIcon checked={checked} size={size} />
      {label ? <Label text={label} testID={testID ? `${testID}-label` : undefined} /> : null}
    </RadioRoot>
  );
}

export const Radio = Object.assign(RadioBase, {
  Icon: RadioIcon,
  Root: RadioRoot,
  Label,
});

export function SwitchIcon({ checked = false }: IconProps) {
  const offset = checked ? THUMB_OFFSET : WIDTH - THUMB_WIDTH - THUMB_OFFSET;
  const translateX = I18nManager.isRTL ? offset : -offset;

  const foreground = useCSSVariable('--color-foreground') ?? '#000000';
  const background = useCSSVariable('--color-gray-400') ?? '#CCCFD6';
  const thumbColor = useCSSVariable('--color-surface') ?? '#FFFFFF';
  const backgroundColor = checked ? String(foreground) : String(background);
  const trackStyle = useAnimatedStyle(() => ({ backgroundColor: withTiming(backgroundColor, { duration: 150 }) }));
  const thumbStyle = useAnimatedStyle(() => ({ transform: [{ translateX: withSpring(translateX, { overshootClamping: true }) }] }));

  return (
    <View className="w-[50] justify-center">
      <View className="overflow-hidden rounded-full">
        <Animated.View style={[{ width: WIDTH, height: HEIGHT }, trackStyle]} />
      </View>
      <Animated.View
        style={[
          {
            height: THUMB_HEIGHT,
            width: THUMB_WIDTH,
            position: 'absolute',
            backgroundColor: String(thumbColor),
            borderRadius: 13,
            right: 0,
          },
          thumbStyle,
        ]}
      />
    </View>
  );
}
function SwitchRoot({ checked = false, children, ...props }: RootProps) {
  return (
    <Root checked={checked} accessibilityRole="switch" {...props}>
      {children}
    </Root>
  );
}

function SwitchBase({ checked = false, testID, label, ...props }: RootProps & { label?: string }) {
  return (
    <SwitchRoot checked={checked} testID={testID} {...props}>
      <SwitchIcon checked={checked} />
      {label ? <Label text={label} testID={testID ? `${testID}-label` : undefined} /> : null}
    </SwitchRoot>
  );
}

export const Switch = Object.assign(SwitchBase, {
  Icon: SwitchIcon,
  Root: SwitchRoot,
  Label,
});
