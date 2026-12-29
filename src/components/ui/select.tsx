import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import type { ImageSource } from 'expo-image';
import type { FlatListProps, PressableProps, TextProps } from 'react-native';
import type { VariantProps } from 'tailwind-variants';
import type { ModalSheetProps } from './modal-sheet';
import { BottomSheetFlatList } from '@gorhom/bottom-sheet';
import { FlashList } from '@shopify/flash-list';
import * as React from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { useUniwind } from 'uniwind';
import { IS_WEB } from '@/lib/base';
import { cn, tv } from '@/lib/cn';
import { translate } from '@/lib/i18n';
import { defaultStyles } from '@/lib/theme/styles';
import { Check, ChevronDown } from './icon';
import { Image } from './image';
import { Input } from './input';
import { ModalSheet, useModalSheet } from './modal-sheet';
import { Text } from './text';

const selectTv = tv({
  slots: {
    container: '',
    label: 'mb-1 text-sm/normal text-foreground',
    input:
      'flex-row items-center justify-center rounded-lg border px-4 text-base/tight',
    inputValue: '',
    image: 'size-6 rounded-full',
  },
  variants: {
    color: {
      default: {
        input: 'border-border bg-input',
        inputValue: 'text-foreground',
      },
      secondary: {
        input: 'border-gray-300 bg-gray-200 dark:border-border dark:bg-input',
        inputValue: 'text-foreground',
      },
    },
    size: {
      'xs': {
        input: 'h-8 px-2',
        label: 'text-xs/snug',
        inputValue: 'text-xs/tight',
        image: 'size-3',
      },
      'sm': {
        input: 'h-10 px-3',
        label: 'text-sm/snug',
        inputValue: 'text-sm/tight',
        image: 'size-4',
      },
      'md': {
        input: 'h-12 px-4',
        label: 'text-sm/snug',
        inputValue: 'text-base/tight',
        image: 'size-5',
      },
      'lg': {
        input: 'h-14 px-5',
        label: 'text-base/snug',
        inputValue: 'text-lg/tight',
        image: 'size-6',
      },
      'xl': {
        input: 'h-16 px-6',
        label: 'text-lg/snug',
        inputValue: 'text-xl/tight',
        image: 'size-7',
      },
      '2xl': {
        input: 'h-18 px-7',
        label: 'text-lg/snug',
        inputValue: 'text-xl/tight',
        image: 'size-8',
      },
    },
    error: {
      true: {
        input: 'border-danger-600 dark:border-danger-600',
        label: '',
        inputValue: '',
      },
    },
    focused: {
      true: {
        input: 'border-gray-800 dark:border-gray-300',
      },
    },
    disabled: {
      true: {
        input: 'bg-gray-100 dark:bg-gray-950',
      },
    },
  },
  defaultVariants: {
    size: 'md',
    color: 'default',
    error: false,
    focused: false,
    disabled: false,
  },
});

export type OptionType<T extends string | number = string | number> = {
  label: string;
  subtext?: string;
  value: T;
  prefix?: React.ReactNode;
  image?: string | ImageSource;
  className?: string;
  grid?: boolean;
};

const Option = React.memo(
  ({
    label,
    selected = false,
    image,
    prefix,
    subtext,
    className,
    children,
    grid,
    ...props
  }: PressableProps & Omit<OptionType, 'value'> & {
    selected?: boolean;
  }) => {
    const baseClassName = grid
      ? 'flex-1 items-center justify-center'
      : 'w-full flex-row items-center';

    return (
      <Pressable
        className={cn(`${baseClassName} min-h-[52] border-b border-gray-200 p-3 dark:border-gray-800`, className)}
        {...props}
      >
        {children
          || (
            <>
              {image && <Image source={image} className="mr-3 size-8 rounded-full" />}
              {prefix}
              <View className="flex-1">
                <Text className="leading-tight dark:text-gray-100">{label}</Text>
                {subtext && <Text className="text-sm/snug text-gray-500 dark:text-gray-400">{subtext}</Text>}
              </View>
              {selected && <Check className="text-foreground" size={18} strokeWidth={2.5} />}
            </>
          )}
      </Pressable>
    );
  },
);

export type OptionsProps<T extends string | number> = {
  options: OptionType<T>[];
  onSelect: (option: OptionType<T>) => void;
  value?: string | number;
  testID?: string;
  className?: string;
  listProps?: Partial<Pick<FlatListProps<OptionType>, 'numColumns'>>;
  renderItem?: (item: OptionType) => React.ReactNode;
  searchEnabled?: boolean;
  searchPlaceholder?: string;
} & Omit<ModalSheetProps, 'children'>;

function keyExtractor(item: OptionType) {
  return `select-item-${item.value}`;
}

const List = IS_WEB ? FlashList : BottomSheetFlatList;

export function Options<T extends string | number>({
  ref,
  options,
  onSelect,
  value,
  testID,
  listProps,
  className,
  renderItem,
  searchEnabled = false,
  searchPlaceholder = translate('common.search'),
  ...rest
}: OptionsProps<T> & { ref?: React.RefObject<BottomSheetModal | null> }) {
  const { theme } = useUniwind();
  const isDark = theme === 'dark';

  const [searchQuery, setSearchQuery] = React.useState('');
  const deferredSearchQuery = React.useDeferredValue(searchQuery);
  const isGrid = (listProps?.numColumns ?? 1) > 1;

  const filteredOptions = React.useMemo(() => {
    if (!searchEnabled) return options;
    const query = deferredSearchQuery.trim().toLowerCase();
    if (!query) return options;
    return options.filter((option) => option.label.toLowerCase().includes(query) || option.subtext?.toLowerCase().includes(query));
  }, [options, searchEnabled, deferredSearchQuery]);

  const renderSelectItem = React.useCallback(
    ({ item }: { item: OptionType<T> }) => (
      <Option
        key={`select-item-${item.value}`}
        label={item.label}
        selected={value === item.value}
        accessibilityRole="button"
        accessibilityState={{ selected: value === item.value }}
        image={item.image}
        prefix={item.prefix}
        subtext={item.subtext}
        children={renderItem?.(item)}
        onPress={() => onSelect(item)}
        grid={isGrid}
        className={cn(className, item.className)}
        testID={testID ? `${testID}-item-${item.value}` : undefined}
      />
    ),
    [onSelect, value, testID, className, renderItem, isGrid],
  );

  const listHeader = React.useMemo(
    () =>
      searchEnabled
        ? (
            <View className="px-3 pt-3 pb-2">
              <Input
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder={searchPlaceholder}
                testID={testID ? `${testID}-search` : undefined}
                sheet
              />
            </View>
          )
        : null,
    [searchEnabled, searchPlaceholder, searchQuery, testID],
  );

  return (
    <ModalSheet
      ref={ref}
      index={0}
      enableDynamicSizing
      backgroundStyle={
        isDark ? defaultStyles.backgroundDark : defaultStyles.background
      }
      {...rest}
    >
      <List
        data={filteredOptions}
        keyExtractor={keyExtractor}
        renderItem={renderSelectItem}
        ListHeaderComponent={listHeader}
        testID={testID ? `${testID}-modal` : undefined}
        style={{ flex: 1 }}
        {...listProps}
      />
    </ModalSheet>
  );
}

export type SelectProps<T extends string | number = string | number> = {
  value?: string | number;
  label?: string;
  disabled?: boolean;
  error?: string;
  options?: OptionType<T>[];
  onSelect?: (value: T) => void;
  placeholder?: string;
  testID?: string;
  containerClassName?: string;
  inputClassName?: string;
  showChevron?: boolean;
  listProps?: OptionsProps<T>['listProps'];
  renderItem?: OptionsProps<T>['renderItem'];
  renderSelectedItem?: (item: OptionType<T> | null) => React.ReactNode;
  searchEnabled?: OptionsProps<T>['searchEnabled'];
  searchPlaceholder?: OptionsProps<T>['searchPlaceholder'];
  itemClassName?: string;
  selectedItemClassName?: string;
  selectedItemTextProps?: TextProps;
} & Omit<VariantProps<typeof selectTv>, 'error'> & Omit<ModalSheetProps, 'children'>;

export function Select<T extends string | number>({
  label,
  value,
  error,
  options = [],
  placeholder = translate('common.select'),
  disabled = false,
  onSelect,
  testID,
  size = 'md',
  containerClassName,
  inputClassName,
  showChevron = true,
  color,
  renderSelectedItem,
  searchEnabled,
  searchPlaceholder,
  itemClassName,
  selectedItemClassName,
  selectedItemTextProps,
  ...rest
}: SelectProps<T>) {
  const modal = useModalSheet();
  const [isFocussed, setIsFocussed] = React.useState(false);
  const [selectedOption, setSelectedOption] = React.useState<OptionType<T> | null>(() => options.find((t) => t.value === value) ?? null);

  const onSelectOption = React.useCallback(
    (option: OptionType<T>) => {
      setSelectedOption(option);
      onSelect?.(option.value);
      modal.close();
    },
    [modal, onSelect],
  );

  const styles = React.useMemo(
    () =>
      selectTv({
        error: Boolean(error),
        focused: isFocussed,
        disabled,
        size,
        color,
      }),
    [error, isFocussed, disabled, size, color],
  );

  return (
    <>
      <View className={cn(styles.container(), containerClassName)}>
        {label && (
          <Text testID={testID ? `${testID}-label` : undefined} className={styles.label()}>
            {label}
          </Text>
        )}
        <Pressable
          className={cn(styles.input(), inputClassName)}
          disabled={disabled}
          onFocus={() => setIsFocussed(true)}
          onBlur={() => setIsFocussed(false)}
          onPressIn={() => setIsFocussed(true)}
          onPressOut={() => setIsFocussed(false)}
          onPress={() => {
            Keyboard.dismiss();
            modal.present();
          }}
          testID={testID ? `${testID}-trigger` : undefined}
        >
          {renderSelectedItem?.(selectedOption)
            || (
              <>
                <View className={cn('h-full flex-1 flex-row items-center gap-2', selectedItemClassName)}>
                  {selectedOption?.image && <Image source={selectedOption.image} className={styles.image()} />}
                  <Text
                    {...selectedItemTextProps}
                    className={cn(styles.inputValue({
                      className: !selectedOption?.label ? 'text-muted-foreground' : '',
                    }), selectedItemTextProps?.className)}
                  >
                    {selectedOption?.label ?? placeholder ?? ''}
                  </Text>
                </View>
                {showChevron && <ChevronDown className="text-muted-foreground" size={20} />}
              </>
            )}
        </Pressable>
        {error && (
          <View className="absolute top-full left-0 mt-1">
            <Text testID={`${testID}-error`} className="text-sm text-danger-500">
              {error}
            </Text>
          </View>
        )}
      </View>
      <Options
        testID={testID}
        ref={modal.ref}
        options={options}
        onSelect={onSelectOption}
        searchEnabled={searchEnabled}
        searchPlaceholder={searchPlaceholder}
        className={itemClassName}
        {...rest}
      />
    </>
  );
}
