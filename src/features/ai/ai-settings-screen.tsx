import type { AiProviderType } from './types';
import type { AiFeature } from '@/lib/store/store';
import * as React from 'react';
import { Linking } from 'react-native';
import { useShallow } from 'zustand/react/shallow';
import { Alert, Card, GhostButton, Input, ListRow, Options, Pressable, SectionHeader, SolidButton, Text, useModalSheet, View } from '@/components/ui';
import { Bot } from '@/components/ui/icon';
import { showSnackbar } from '@/components/ui/snackbar';
import { SettingsPage } from '@/features/settings/components/settings-page';
import { ToggleRow } from '@/features/settings/components/toggle-row';
import { cn } from '@/lib/cn';
import { translate } from '@/lib/i18n';
import { selectAiApiKey, setAiFeature, setAiProvider, setAnthropicApiKey, setGeminiApiKey, setOpenaiApiKey, setOpencodeApiKey, useAppStore } from '@/lib/store/store';
import { maskApiKey } from './helpers';

const PROVIDERS = {
  openai: { url: 'https://platform.openai.com/api-keys', placeholder: 'sk-...', setKey: setOpenaiApiKey },
  anthropic: { url: 'https://console.anthropic.com/settings/keys', placeholder: 'sk-ant-...', setKey: setAnthropicApiKey },
  gemini: { url: 'https://aistudio.google.com/app/apikey', placeholder: 'AIza...', setKey: setGeminiApiKey },
  opencode: { url: 'https://opencode.ai/console', placeholder: 'oc_sk_...', setKey: setOpencodeApiKey },
};
const providerIds = Object.keys(PROVIDERS) as AiProviderType[];
const PROVIDER_SHEET_SNAP_POINTS = [352];

function trySetKey(provider: AiProviderType, key: string | undefined) {
  try {
    PROVIDERS[provider].setKey(key);
    return true;
  }
  catch {
    Alert.alert(translate('common.error'), translate('settings.ai_key_save_error'));
    return false;
  }
}

const FEATURES: AiFeature[] = ['chat', 'scan', 'insights'];

export function AiSettingsScreen() {
  const provider = useAppStore.use.aiProvider();
  const savedKey = useAppStore(selectAiApiKey);
  const connected = useAppStore(useShallow((s) => providerIds.filter((id) => selectAiApiKey(s, id))));
  const sheet = useModalSheet();
  const aiFeatures = useAppStore((s) => s.aiFeatures);
  const providerName = translate(`settings.provider_${provider}`);

  const removeKey = () => {
    Alert.alert(translate('settings.ai_remove_key_title', { provider: providerName }), translate('settings.ai_remove_key_message'), [
      { text: translate('common.cancel'), style: 'cancel' },
      {
        text: translate('settings.ai_remove_key'),
        style: 'destructive',
        onPress: () => {
          if (!trySetKey(provider, undefined)) return;
          showSnackbar({ title: translate('settings.ai_key_removed') });
        },
      },
    ]);
  };

  return (
    <SettingsPage title={translate('settings.spendwise_ai')}>
      <Card className="mt-5 px-4">
        <ListRow
          title={translate('settings.ai_provider')}
          trailing={<Text className="text-row text-muted-foreground">{providerName}</Text>}
          chevron
          onPress={() => sheet.present()}
        />
      </Card>
      <Options
        ref={sheet.ref}
        title={translate('settings.ai_provider_choose')}
        snapPoints={PROVIDER_SHEET_SNAP_POINTS}
        className="px-5"
        value={provider}
        options={providerIds.map((value) => ({
          value,
          label: translate(`settings.provider_${value}`),
          subtext: translate(connected.includes(value) ? 'settings.ai_key_saved' : 'settings.ai_no_key'),
        }))}
        onSelect={({ value }) => {
          setAiProvider(value);
          sheet.close();
        }}
      />
      <KeyCard key={provider} provider={provider} providerName={providerName} savedKey={savedKey} />

      <SectionHeader title={translate('settings.ai_use_for')} className="pt-7" titleClassName="text-row" />
      <Card className="px-4">
        {FEATURES.map((feature, index) => (
          <ToggleRow
            key={feature}
            className={cn(index > 0 && 'border-t border-border')}
            title={translate(`settings.ai_features.${feature}.title`)}
            description={translate(`settings.ai_features.${feature}.body`)}
            checked={aiFeatures?.[feature] !== false}
            onChange={(on) => setAiFeature(feature, on)}
          />
        ))}
      </Card>
      <Text className="px-1 pt-2.5 text-meta text-muted-foreground">{translate('settings.ai_requests_note', { provider: providerName })}</Text>

      {savedKey && (
        <GhostButton color="danger" className="mt-8 self-center" label={translate('settings.ai_remove_key')} onPress={removeKey} />
      )}
    </SettingsPage>
  );
}

function KeyCard({ provider, providerName, savedKey }: { provider: AiProviderType; providerName: string; savedKey: string | undefined }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState('');
  const showForm = !savedKey || editing;

  const closeForm = () => {
    setDraft('');
    setEditing(false);
  };

  const save = () => {
    if (!trySetKey(provider, draft.trim())) return;
    closeForm();
    showSnackbar({ title: translate('settings.saved') });
  };

  return (
    <View className="mt-5 gap-3.5 rounded-card border border-accent-line bg-accent-soft p-4.5">
      <View className="flex-row items-center gap-3">
        <View className="size-11 items-center justify-center rounded-tile bg-primary">
          <Bot size={20} strokeWidth={2} colorClassName="accent-primary-foreground" />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-base font-semibold">
            {translate(savedKey ? 'settings.ai_connected' : 'settings.ai_add_key', { provider: providerName })}
          </Text>
          {savedKey
            ? (
                <View className="flex-row items-center gap-1.5">
                  <View className="size-1.75 rounded-full bg-positive" />
                  <Text className="text-meta text-muted-foreground">{translate('settings.ai_key_on_phone')}</Text>
                </View>
              )
            : <Text className="text-meta text-muted-foreground">{translate('settings.ai_add_key_meta')}</Text>}
        </View>
      </View>

      {showForm
        ? (
            <>
              <Input
                accessibilityLabel={translate('settings.ai_api_key', { provider: providerName })}
                value={draft}
                onChangeText={setDraft}
                autoCapitalize="none"
                autoCorrect={false}
                secureTextEntry
                placeholder={PROVIDERS[provider].placeholder}
                onSubmitEditing={draft.trim() ? save : undefined}
              />
              <View className="flex-row flex-wrap items-center justify-between gap-3">
                <Pressable accessibilityRole="link" hitSlop={8} onPress={() => Linking.openURL(PROVIDERS[provider].url)}>
                  <Text className="text-sm font-medium underline">{translate('settings.get_api_key')}</Text>
                </Pressable>
                <View className="flex-row gap-2">
                  {editing && <GhostButton size="sm" label={translate('common.cancel')} onPress={closeForm} />}
                  <SolidButton size="sm" color="primary" className="px-5" label={translate('common.save')} disabled={!draft.trim()} onPress={save} />
                </View>
              </View>
            </>
          )
        : (
            <View className="h-12 flex-row items-center justify-between rounded-tile bg-card px-3.5">
              <Text className="tracking-widest" accessibilityLabel={translate('settings.ai_key_masked')}>{maskApiKey(savedKey)}</Text>
              <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setEditing(true)}>
                <Text className="text-sm font-medium underline">{translate('settings.ai_replace_key')}</Text>
              </Pressable>
            </View>
          )}
    </View>
  );
}
