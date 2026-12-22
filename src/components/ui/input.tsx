/* eslint-disable react-refresh/only-export-components */

import type { BlurEvent, FocusEvent, TextInputProps } from 'react-native';
import type { VariantProps } from 'tailwind-variants';
import { BottomSheetTextInput } from '@gorhom/bottom-sheet';
import * as React from 'react';
import { I18nManager, TextInput as NTextInput, StyleSheet, View } from 'react-native';
import { withUniwind } from 'uniwind';
import { IS_WEB } from '@/lib/base';
import { cn, tv } from '@/lib/cn';
import { InputLabel, labelDefaults } from './input-label';
import { Text } from './text';

const SheetTextInput = withUniwind(BottomSheetTextInput);

export const inputDefaults = 'rounded-lg border font-sans focus:outline-none text-base/snug';
export const inputDefaultDefaults = 'border-border bg-input text-foreground';

export const inputTv = tv({
  slots: {
    container: '',
    label: labelDefaults,
    input:
      inputDefaults,
  },
  variants: {
    color: {
      default: {
        input: inputDefaultDefaults,
      },
      secondary: {
        input: 'border-gray-300 bg-gray-200 dark:border-border dark:bg-input dark:text-foreground',
      },
    },
    size: {
      'xs': {
        label: 'text-xs/snug',
        input: 'h-8 px-2 text-xs/snug',
      },
      'sm': {
        label: 'text-xs/snug',
        input: 'h-10 px-3 text-sm/snug',
      },
      'md': {
        label: 'text-sm/snug',
        input: 'h-12 px-4 text-base/snug',
      },
      'lg': {
        label: 'text-base/snug',
        input: 'h-14 px-5 text-lg/snug',
      },
      'xl': {
        label: 'text-lg/snug',
        input: 'h-16 px-6 text-xl/snug',
      },
      '2xl': {
        label: 'text-lg/snug',
        input: 'h-18 px-7 text-xl/snug',
      },
    },
    variant: {
      default: {
        input: '',
      },
      textarea: {
        input: 'h-auto min-h-[100] items-start justify-start py-2',
      },
    },
    focused: {
      true: {
        input: 'focus:border-gray-800 focus:dark:border-gray-300',
      },
    },
    error: {
      true: {
        input: 'border-danger-600 focus:border-danger-600 dark:border-danger-600 dark:focus:border-danger-600',
      },
    },
    disabled: {
      true: {
        input: 'opacity-50',
      },
    },
  },
  defaultVariants: {
    size: 'md',
    color: 'default',
    focused: false,
    error: false,
    disabled: false,
  },
});

export type InputProps = {
  label?: string;
  disabled?: boolean;
  error?: string;
  containerClassName?: string;
  rightSection?: React.ReactNode;
  showErrorMessage?: boolean;
  /** Render gorhom's BottomSheetTextInput so the sheet tracks focus and avoids the keyboard. */
  sheet?: boolean;
} & Omit<VariantProps<typeof inputTv>, 'error'> & Omit<TextInputProps, 'size'>;

export function Input({ ref, ...props }: InputProps & { ref?: React.Ref<NTextInput | null> }) {
  const { label, error, size = 'md', value, color = 'default', testID, onBlur: onBlurProp, onFocus: onFocusProp, containerClassName, rightSection, className, variant, showErrorMessage, sheet, ...inputProps } = props;
  // gorhom's sheet input calls TextInput.State.currentlyFocusedInput, which react-native-web lacks.
  const TextInput = (sheet && !IS_WEB ? SheetTextInput : NTextInput) as typeof NTextInput;
  const [isFocussed, setIsFocussed] = React.useState(false);

  const onBlur = React.useCallback(
    (e: BlurEvent) => {
      setIsFocussed(false);
      onBlurProp?.(e);
    },
    [onBlurProp],
  );

  const onFocus = React.useCallback(
    (e: FocusEvent) => {
      setIsFocussed(true);
      onFocusProp?.(e);
    },
    [onFocusProp],
  );

  const styles = inputTv({
    error: Boolean(error),
    focused: isFocussed,
    disabled: Boolean(props.disabled),
    variant,
    size,
    color,
  });

  return (
    <View className={cn(styles.container(), containerClassName)}>
      {label && (
        <InputLabel label={label} testID={testID ? `${testID}-label` : undefined} className={styles.label()} />
      )}
      <View className="relative">
        <TextInput
          testID={testID}
          ref={ref}
          placeholderTextColorClassName="accent-muted-foreground"
          onBlur={onBlur}
          onFocus={onFocus}
          {...inputProps}
          {...(value !== undefined ? { value } : {})}
          className={cn(styles.input(), rightSection && 'pr-10', className)}
          style={StyleSheet.flatten([
            { writingDirection: I18nManager.isRTL ? 'rtl' : 'ltr' },
            { outlineStyle: 'solid' as const },
            { outlineWidth: 0 },
            { textAlignVertical: variant === 'textarea' ? 'top' : 'center' },
            inputProps.style,
          ])}
        />
        {rightSection && (
          <View className="absolute inset-y-0 right-3 bottom-0 justify-center">
            {rightSection}
          </View>
        )}
      </View>
      {error && !!showErrorMessage && (
        <View className="absolute top-full left-0 mt-px">
          <Text testID={testID ? `${testID}-error` : undefined} className="text-[9px] text-danger-500">
            {error}
          </Text>
        </View>
      )}
    </View>
  );
}
