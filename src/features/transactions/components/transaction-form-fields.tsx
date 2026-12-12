import type { HostInstance, TextInput } from 'react-native';
import type { TransactionFormApi } from '../hooks/form';
import type { OptionType } from '@/components/ui';
import type { Account } from '@/features/accounts/types';
import { useStore } from '@tanstack/react-form';
import * as React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { Card, Chip, FilterChip, FlagCircle, FocusArea, Input, ListRow, Options, Text, useModalSheet } from '@/components/ui';
import { DateInput } from '@/components/ui/date-input';
import { getFieldError } from '@/components/ui/form-utils';
import { ChevronDown, ChevronRight, CircleAlert } from '@/components/ui/icon';
import { useCategories } from '@/features/categories/api';
import { CategoryPicker } from '@/features/categories/category-picker';
import { CURRENCIES_MAP } from '@/features/currencies';
import { CurrencySheet } from '@/features/currencies/components/currency-sheet';
import { formatDate } from '@/features/formatting/helpers';
import { useTagNames } from '@/features/transactions/api';
import { categoryTiles, MAX_TAG_LENGTH, MAX_TAGS, normalizeTag, tagKey } from '@/features/transactions/helpers';
import { cn } from '@/lib/cn';
import { dateToUnix, isValidISODate } from '@/lib/date/helpers';
import { translate } from '@/lib/i18n';
import { useAppStore } from '@/lib/store/store';
import { easeOut } from '@/lib/theme/motion';
import { FieldNodesContext } from '../hooks/form';

const CATEGORY_TILE_LIMIT = 8;
const TAG_SUGGESTION_LIMIT = 8;
const rowInputClassName = 'h-12 min-w-[140px] rounded-none border-0 bg-transparent px-0 text-right text-row';
function rowClassName(first = false) {
  return cn('min-h-13.5 py-0', !first && 'border-t border-border');
}

const errorEntering = FadeIn.duration(150).easing(easeOut);
const errorExiting = FadeOut.duration(120);

function AnimatedError({ message, children }: { message?: string; children: React.ReactNode }) {
  if (!message) return null;
  return <Animated.View entering={errorEntering} exiting={errorExiting}>{children}</Animated.View>;
}

function FieldError({ message }: { message?: string }) {
  return (
    <AnimatedError message={message}>
      <View className="flex-row items-center justify-center gap-1.5 pt-2">
        <CircleAlert size={15} colorClassName="accent-negative" />
        <Text className="text-sm font-medium text-negative">{message}</Text>
      </View>
    </AnimatedError>
  );
}

function useFieldNode(name?: string) {
  const register = React.use(FieldNodesContext);
  return React.useCallback((node: HostInstance | null) => {
    if (register && name) register(name, node);
  }, [register, name]);
}

// Field errors wait for the first save attempt; form-level onChange validation would flag untouched fields on a type switch.
const selectSubmitted = (s: { submissionAttempts: number }) => s.submissionAttempts > 0;

export function RowError({ message }: { message?: string }) {
  return <AnimatedError message={message}><Text className="text-meta text-negative">{message}</Text></AnimatedError>;
}

export function RowLabel({ children }: { children: string }) {
  return <Text className="text-row text-muted-foreground">{children}</Text>;
}

function BaseAmountLine({ form, onEdited }: { form: TransactionFormApi; onEdited: () => void }) {
  const preferredCurrency = useAppStore.use.currency();
  const fieldNode = useFieldNode('baseAmount');
  const inputRef = React.useRef<TextInput>(null);
  const submitted = useStore(form.store, selectSubmitted);
  const label = translate('transactions.base_amount');
  return (
    <form.Field
      name="baseAmount"
      children={(field) => {
        const error = submitted ? getFieldError(field) : undefined;
        return (
          <>
            <FocusArea target={inputRef} className="-mt-1 min-h-9 justify-center">
              <View className="flex-row items-baseline justify-center gap-1">
                <Text className="text-row text-muted-foreground">≈</Text>
                <Input
                  ref={(node) => {
                    inputRef.current = node;
                    fieldNode(node);
                  }}
                  value={field.state.value ?? ''}
                  onChangeText={(text) => {
                    onEdited();
                    field.handleChange(text);
                  }}
                  onBlur={field.handleBlur}
                  placeholder="0.00"
                  keyboardType="decimal-pad"
                  accessibilityLabel={label}
                  accessibilityHint={error}
                  className="h-auto rounded-none border-0 bg-transparent p-0 text-center text-[15px] text-muted-foreground web:field-sizing-content web:leading-5"
                />
                <Text className="text-row text-muted-foreground">{preferredCurrency}</Text>
              </View>
            </FocusArea>
            <FieldError message={error} />
          </>
        );
      }}
    />
  );
}

export function AmountField({ form, amountRef, onBaseAmountEdited, signed = false }: {
  form: TransactionFormApi;
  amountRef: React.RefObject<TextInput | null>;
  onBaseAmountEdited: () => void;
  /** Shows a sign toggle, for an opening balance. */
  signed?: boolean;
}) {
  const currencyModal = useModalSheet();
  const submitted = useStore(form.store, selectSubmitted);
  const preferredCurrency = useAppStore.use.currency();
  return (
    <form.Field
      name="currency"
      children={(currencyField) => (
        <View className="items-center pt-8 pb-6">
          <form.Field
            name="amount"
            children={(field) => {
              const error = submitted ? getFieldError(field) : undefined;
              return (
                <>
                  <FocusArea target={amountRef} className="max-w-full flex-row items-baseline justify-center gap-2 px-5">
                    {signed && (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={translate('transactions.form.toggle_sign')}
                        onPress={() => field.handleChange(field.state.value.startsWith('-') ? field.state.value.slice(1) : `-${field.state.value}`)}
                        hitSlop={8}
                      >
                        <Text className="text-3xl font-semibold text-muted-foreground">±</Text>
                      </Pressable>
                    )}
                    <Text className="text-3xl font-semibold text-muted-foreground">{CURRENCIES_MAP[currencyField.state.value].symbol}</Text>
                    <Input
                      ref={amountRef}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChangeText={field.handleChange}
                      placeholder="0.00"
                      keyboardType="decimal-pad"
                      testID="amount-input"
                      accessibilityLabel={translate('transactions.amount')}
                      accessibilityHint={error}
                      autoFocus={!form.getFieldValue('amount')}
                      containerClassName="min-w-[120px] shrink"
                      // No line-height: Android applies it to typed text but not the placeholder, which then overflows the measured box.
                      className="h-auto rounded-none border-0 bg-transparent px-0 text-[60px] font-bold web:field-sizing-content web:leading-[normal]"
                    />
                  </FocusArea>
                  {currencyField.state.value !== preferredCurrency && <BaseAmountLine form={form} onEdited={onBaseAmountEdited} />}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={translate('common.currency')}
                    onPress={currencyModal.present}
                    className="mt-2 h-8.5 flex-row items-center gap-1.5 rounded-full border border-edge bg-card pr-2.5 pl-1.25"
                  >
                    <FlagCircle currency={currencyField.state.value} size={24} />
                    <Text className="text-[13px] font-semibold">{currencyField.state.value}</Text>
                    <ChevronDown size={14} colorClassName="accent-muted-foreground" />
                  </Pressable>
                  <FieldError message={error} />
                </>
              );
            }}
          />
          <CurrencySheet
            ref={currencyModal.ref}
            value={currencyField.state.value}
            stackBehavior="push"
            onSelect={currencyField.handleChange}
          />
        </View>
      )}
    />
  );
}

const PillRowContext = React.createContext<((x: number, width: number) => void) | null>(null);

function PillRow({ children }: { children: React.ReactNode }) {
  const ref = React.useRef<ScrollView>(null);
  const viewWidthRef = React.useRef(0);
  const targetRef = React.useRef<{ x: number; width: number } | null>(null);
  const center = React.useCallback((x: number, width: number) => {
    targetRef.current = { x, width };
    if (viewWidthRef.current) ref.current?.scrollTo({ x: Math.max(0, x + width / 2 - viewWidthRef.current / 2), animated: false });
  }, []);
  return (
    <PillRowContext value={center}>
      <ScrollView
        ref={ref}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-2 px-5"
        accessibilityRole="radiogroup"
        keyboardShouldPersistTaps="handled"
        onLayout={(e) => {
          viewWidthRef.current = e.nativeEvent.layout.width;
          if (targetRef.current) center(targetRef.current.x, targetRef.current.width);
        }}
        onContentSizeChange={() => targetRef.current && center(targetRef.current.x, targetRef.current.width)}
      >
        {children}
      </ScrollView>
    </PillRowContext>
  );
}

function Pill({ label, icon, selected, invalid = false, onPress }: {
  label: string;
  icon?: string | null;
  selected: boolean;
  invalid?: boolean;
  onPress: () => void;
}) {
  const center = React.use(PillRowContext);
  const layoutRef = React.useRef<{ x: number; width: number } | null>(null);
  React.useEffect(() => {
    if (selected && layoutRef.current) center?.(layoutRef.current.x, layoutRef.current.width);
  }, [selected, center]);
  return (
    <View
      onLayout={(e) => {
        layoutRef.current = e.nativeEvent.layout;
        if (selected) center?.(layoutRef.current.x, layoutRef.current.width);
      }}
    >
      <Pressable
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
        accessibilityLabel={label}
        accessibilityHint={invalid ? translate('transactions.form.category_error') : undefined}
        onPress={onPress}
        className={cn(
          'h-10 flex-row items-center gap-1.5 rounded-full border-2 px-3.5',
          selected ? 'border-foreground bg-card' : invalid ? 'border-negative/40 bg-negative/10' : 'border-edge bg-card',
        )}
      >
        {!!icon && <Text className="text-base">{icon}</Text>}
        <Text numberOfLines={1} className="max-w-40 text-sm font-medium">{label}</Text>
      </Pressable>
    </View>
  );
}

export function CategorySection({ form }: { form: TransactionFormApi }) {
  const type = useStore(form.store, (s) => s.values.type);
  const submitted = useStore(form.store, selectSubmitted);
  const { data: categories = [] } = useCategories(type);
  const fieldNode = useFieldNode('category_id');
  if (type === 'transfer') return null;

  return (
    <form.Field
      name="category_id"
      children={(field) => {
        const error = submitted ? getFieldError(field) : undefined;
        const tiles = categoryTiles(categories, field.state.value, CATEGORY_TILE_LIMIT);
        return (
          <View>
            <View className="flex-row items-center gap-2 px-5 pb-2.5">
              <Text ref={fieldNode} className="text-sm font-semibold">{translate('transactions.category')}</Text>
              <AnimatedError message={error}><Text className="text-sm text-negative">{error}</Text></AnimatedError>
              <CategoryPicker
                type={type}
                selectedId={field.state.value}
                onSelect={(category) => field.handleChange(category.id)}
                containerClassName="ml-auto"
                inputClassName="h-auto border-0 bg-transparent px-0"
                showChevron={false}
                renderSelectedItem={() => <Text className="text-[13px] text-muted-foreground">{translate('transactions.form.all_categories')}</Text>}
              />
            </View>
            <PillRow>
              {tiles.map((category) => (
                <Pill
                  key={category.id}
                  label={category.name}
                  icon={category.icon}
                  selected={field.state.value === category.id}
                  invalid={!!error}
                  onPress={() => field.handleChange(category.id)}
                />
              ))}
            </PillRow>
          </View>
        );
      }}
    />
  );
}

export function AccountRow({ name, label, accounts, value, onChange, error, first }: {
  /** Registers the row for scroll-to-error when inside a FieldNodesContext. */
  name?: string;
  label: string;
  first?: boolean;
  accounts: Account[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
}) {
  const sheet = useModalSheet();
  const fieldNode = useFieldNode(name);
  const selected = accounts.find((a) => a.id === value);
  const options = React.useMemo(() => accounts.map((a) => ({ value: a.id, label: a.icon ? `${a.icon} ${a.name}` : a.name })), [accounts]);
  return (
    <>
      <ListRow
        ref={fieldNode}
        className={rowClassName(first)}
        title={<RowLabel>{label}</RowLabel>}
        meta={<RowError message={error} />}
        chevron
        onPress={sheet.present}
        trailing={<Text className="max-w-[60%] text-row" numberOfLines={1}>{selected ? `${selected.icon ?? ''} ${selected.name}`.trim() : ''}</Text>}
      />
      <Options
        ref={sheet.ref}
        options={options}
        value={value ?? undefined}
        stackBehavior="push"
        onSelect={(option: OptionType) => {
          sheet.close();
          onChange(String(option.value));
        }}
      />
    </>
  );
}

export function TextRow({ first, name, label, value, placeholder, onChange, onBlur, error }: {
  first?: boolean;
  name: string;
  label: string;
  value: string | null;
  placeholder: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  error?: string;
}) {
  const fieldNode = useFieldNode(name);
  const inputRef = React.useRef<TextInput>(null);
  return (
    <ListRow
      focusInput={inputRef}
      className={rowClassName(first)}
      title={<RowLabel>{label}</RowLabel>}
      meta={<RowError message={error} />}
      trailing={(
        <Input
          ref={(node) => {
            inputRef.current = node;
            fieldNode(node);
          }}
          value={value ?? ''}
          onChangeText={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          accessibilityLabel={label}
          accessibilityHint={error}
          className={rowInputClassName}
        />
      )}
    />
  );
}

function TagsRow({ value, onChange, onBlur, error, commitRef }: {
  value: string[];
  onChange: (tags: string[]) => void;
  onBlur: () => void;
  error?: string;
  commitRef: React.Ref<() => void>;
}) {
  const fieldNode = useFieldNode('tags');
  const { data: tagNames = [] } = useTagNames();
  const [text, setText] = React.useState('');
  const chosen = new Set(value.map(tagKey));
  const query = tagKey(normalizeTag(text));
  const suggestions = tagNames.filter((name) => !chosen.has(tagKey(name)) && tagKey(name).includes(query)).slice(0, TAG_SUGGESTION_LIMIT);
  const [tooLong, setTooLong] = React.useState(false);
  const add = (raw: string) => {
    const tag = normalizeTag(raw);
    setTooLong(tag.length > MAX_TAG_LENGTH);
    if (tag.length > MAX_TAG_LENGTH) return;
    if (tag && !chosen.has(tagKey(tag))) onChange([...value, tag]);
    setText('');
  };
  React.useImperativeHandle(commitRef, () => () => add(text));
  const inputRef = React.useRef<TextInput>(null);
  return (
    <FocusArea ref={fieldNode} target={inputRef} className={cn(rowClassName(), 'gap-2.5 py-3.5')}>
      <RowLabel>{translate('transactions.tags')}</RowLabel>
      {value.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {value.map((tag) => <FilterChip key={tagKey(tag)} label={tag} onRemove={() => onChange(value.filter((t) => tagKey(t) !== tagKey(tag)))} />)}
        </View>
      )}
      {value.length < MAX_TAGS && (
        <Input
          ref={inputRef}
          value={text}
          onChangeText={setText}
          onSubmitEditing={() => add(text)}
          onBlur={() => {
            add(text);
            onBlur();
          }}
          maxLength={MAX_TAG_LENGTH}
          returnKeyType="done"
          submitBehavior="submit"
          // react-native-web ignores submitBehavior and blurs on submit unless this is false
          blurOnSubmit={false}
          placeholder={translate('transactions.form.add_tag')}
          accessibilityLabel={translate('transactions.form.add_tag')}
          className="h-10 rounded-none border-0 bg-transparent px-0 text-row"
        />
      )}
      {value.length < MAX_TAGS && suggestions.length > 0 && (
        <View className="flex-row flex-wrap gap-2">
          {suggestions.map((name) => <Chip key={tagKey(name)} size="sm" label={name} onPress={() => add(name)} />)}
        </View>
      )}
      <RowError message={tooLong ? translate('transactions.form.too_long', { max: MAX_TAG_LENGTH }) : error} />
    </FocusArea>
  );
}

function AccountPills({ name, label, accounts, value, onChange, error }: {
  name: string;
  label: string;
  accounts: Account[];
  value: string | null;
  onChange: (id: string) => void;
  error?: string;
}) {
  const fieldNode = useFieldNode(name);
  return (
    <View className="mt-4.5">
      <View className="flex-row items-center gap-2 px-5 pb-2.5">
        <Text ref={fieldNode} className="text-sm font-semibold">{label}</Text>
        <RowError message={error} />
      </View>
      <PillRow>
        {accounts.map((a) => <Pill key={a.id} label={a.name} icon={a.icon} selected={value === a.id} onPress={() => onChange(a.id)} />)}
      </PillRow>
    </View>
  );
}

function AccountRows({ form, accounts }: { form: TransactionFormApi; accounts: Account[] }) {
  return (
    <form.Subscribe
      selector={(s) => ({ type: s.values.type, paired: s.values.type === 'transfer' && s.values.to_account_id !== null, submitted: selectSubmitted(s) })}
      children={({ type, paired, submitted }) => (
        <>
          <form.Field
            name="account_id"
            children={(field) => (
              <AccountPills
                name="account_id"
                label={translate(type === 'income' ? 'transactions.form.to' : type === 'transfer' && !paired ? 'transactions.account' : 'transactions.form.from')}
                accounts={accounts}
                value={field.state.value}
                onChange={field.handleChange}
                error={submitted ? getFieldError(field) : undefined}
              />
            )}
          />
          {paired && (
            <form.Field
              name="to_account_id"
              children={(field) => (
                <AccountPills
                  name="to_account_id"
                  label={translate('transactions.form.to')}
                  accounts={accounts}
                  value={field.state.value}
                  onChange={field.handleChange}
                  error={submitted ? getFieldError(field) : undefined}
                />
              )}
            />
          )}
        </>
      )}
    />
  );
}

export function DetailsCard({ form, accounts, isAdjustment, commitTagRef }: {
  form: TransactionFormApi;
  accounts: Account[];
  isAdjustment: boolean;
  commitTagRef: React.Ref<() => void>;
}) {
  const [showLocation, setShowLocation] = React.useState(() => !!form.getFieldValue('location'));
  const submitted = useStore(form.store, selectSubmitted);
  const tagItemError = useStore(form.store, (s) => Object.entries(s.fieldMeta).find(([name, meta]) => name.startsWith('tags[') && meta?.errors.length)?.[1]?.errors[0]?.message);
  const dateNode = useFieldNode('date');
  const dateControlRef = React.useRef<{ focus: () => void }>(null);
  return (
    <>
      {!isAdjustment && <AccountRows form={form} accounts={accounts} />}
      <Card className="mx-5 mt-4.5 rounded-card px-4">
        <form.Field
          name="date"
          children={(field) => (
            <ListRow
              focusInput={dateControlRef}
              className={rowClassName(true)}
              title={<RowLabel>{translate('transactions.form.when')}</RowLabel>}
              meta={<RowError message={submitted ? getFieldError(field) : undefined} />}
              trailing={(
                <View className="flex-row items-center gap-1">
                  <DateInput
                    ref={dateNode}
                    controlRef={dateControlRef}
                    value={field.state.value}
                    onChange={field.handleChange}
                    accessibilityLabel={translate('transactions.form.when')}
                    className={rowInputClassName}
                    displayValue={isValidISODate(field.state.value) ? formatDate(dateToUnix(field.state.value)) : undefined}
                  />
                  <ChevronRight size={18} colorClassName="accent-muted-foreground" />
                </View>
              )}
            />
          )}
        />
        <form.Field
          name="merchant_name"
          children={(field) => (
            <TextRow name="merchant_name" label={translate('transactions.form.merchant')} value={field.state.value} placeholder={translate('common.optional')} onBlur={field.handleBlur} onChange={field.handleChange} error={submitted ? getFieldError(field) : undefined} />
          )}
        />
        <form.Field
          name="note"
          children={(field) => (
            <TextRow name="note" label={translate('transactions.note')} value={field.state.value} placeholder={translate('transactions.form.note_placeholder')} onBlur={field.handleBlur} onChange={field.handleChange} error={submitted ? getFieldError(field) : undefined} />
          )}
        />
        <form.Field
          name="tags"
          children={(field) => (
            <TagsRow
              value={field.state.value}
              onChange={field.handleChange}
              onBlur={field.handleBlur}
              error={submitted ? getFieldError(field) ?? tagItemError : undefined}
              commitRef={commitTagRef}
            />
          )}
        />
        {showLocation && (
          <form.Field
            name="location"
            children={(field) => (
              <TextRow name="location" label={translate('transactions.location')} value={field.state.value} placeholder={translate('common.optional')} onBlur={field.handleBlur} onChange={field.handleChange} error={submitted ? getFieldError(field) : undefined} />
            )}
          />
        )}
      </Card>
      {!showLocation && (
        <Pressable accessibilityRole="button" onPress={() => setShowLocation(true)} className="items-center p-3">
          <Text className="text-sm text-muted-foreground">{translate('transactions.form.add_location')}</Text>
        </Pressable>
      )}
    </>
  );
}
