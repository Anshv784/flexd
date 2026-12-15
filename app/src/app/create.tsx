import { router } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { useState } from 'react'
import { Keyboard, KeyboardAvoidingView, ScrollView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, friendlyError, IconButton, Press, StatusScrim, T, WalletWait } from '../components/ui/base'
import { C, F, R } from '../constants/theme'
import { useCreateFriendsLeague } from '../lib/program'

const LENGTHS = [
  { days: 1, label: '1 day' },
  { days: 3, label: '3 days' },
  { days: 7, label: '1 week' },
]

export default function Create() {
  const insets = useSafeAreaInsets()
  const [name, setName] = useState('')
  const [days, setDays] = useState(7)
  const create = useCreateFriendsLeague()
  const ok = name.trim().length >= 2
  const submit = () => {
    if (!ok) return
    Keyboard.dismiss()
    create.mutate({ name: name.trim(), days }, { onSuccess: (id) => router.replace(`/league/${id}`) })
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.paper }}>
      <StatusBar style="dark" />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + 10, paddingBottom: insets.bottom + 24, paddingHorizontal: 20, gap: 22 }}
      >
        <IconButton glyph="×" label="Cancel" onPress={() => router.back()} />
        <View style={{ gap: 6 }}>
          <T v="display">Start a league</T>
          <T v="caption">Settle the group-chat argument. Everyone starts from $0 the moment they join, scored from their real trades.</T>
        </View>

        <View style={{ gap: 8 }}>
          <T v="label">League name</T>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, 32))}
            placeholder="Trench Boys"
            placeholderTextColor={C.faint}
            autoFocus
            autoCapitalize="words"
            returnKeyType="done"
            onSubmitEditing={submit}
            maxLength={32}
            style={{
              fontFamily: F.display,
              textTransform: 'uppercase',
              fontSize: 34,
              color: C.ink,
              backgroundColor: C.card,
              borderRadius: R.md,
              borderWidth: 1.5,
              borderColor: name ? C.ink : C.line,
              paddingHorizontal: 16,
              paddingVertical: 10,
              minHeight: 64,
            }}
          />
          <T v="caption" style={{ fontSize: 13, textAlign: 'right' }}>
            {name.length}/32
          </T>
        </View>

        <View style={{ gap: 8 }}>
          <T v="label">How long it runs</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {LENGTHS.map((l) => {
              const on = days === l.days
              return (
                <Press
                  key={l.days}
                  label={l.label}
                  onPress={() => setDays(l.days)}
                  style={{
                    flex: 1,
                    height: 56,
                    borderRadius: R.md,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: on ? C.ink : C.card,
                    borderWidth: 1.5,
                    borderColor: on ? C.ink : C.line,
                  }}
                >
                  <T style={{ fontFamily: F.semibold, fontSize: 16, color: on ? C.white : C.ink }}>{l.label}</T>
                </Press>
              )
            })}
          </View>
        </View>

        <Button kind="red" label="Create the league" disabled={!ok} busy={create.isPending} onPress={submit} />
        {create.error ? <T v="caption" style={{ color: C.down }}>{friendlyError(create.error.message)}</T> : null}
        <T v="caption" style={{ fontSize: 13, textAlign: 'center' }}>
          Creates the league on Solana. Costs a small network fee.
        </T>
      </ScrollView>
      <StatusScrim />
      <WalletWait visible={create.isPending} what="Approve creating your league" />
    </KeyboardAvoidingView>
  )
}
