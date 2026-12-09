import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, Press, T } from '../components/ui/base'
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

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: C.bg }}>
      <View style={{ flex: 1, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24, paddingHorizontal: 24, gap: 20 }}>
        <Press onPress={() => router.back()} haptic="none">
          <T v="label">Cancel</T>
        </Press>
        <T v="title" style={{ fontSize: 34 }}>
          Start a league
        </T>
        <T v="caption">Settle the group-chat argument. Everyone's PnL is scored from their real trades, from the moment they join.</T>

        <View style={{ gap: 8 }}>
          <T v="label">Name</T>
          <TextInput
            value={name}
            onChangeText={(t) => setName(t.slice(0, 32))}
            placeholder="Trench Boys"
            placeholderTextColor={C.faint}
            style={{
              fontFamily: F.display,
              fontSize: 26,
              color: C.text,
              borderBottomWidth: 2,
              borderBottomColor: name ? C.up : C.line,
              paddingVertical: 10,
            }}
          />
        </View>

        <View style={{ gap: 8 }}>
          <T v="label">Runs for</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {LENGTHS.map((l) => (
              <Press
                key={l.days}
                onPress={() => setDays(l.days)}
                style={{
                  flex: 1,
                  height: 52,
                  borderRadius: R.md,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: days === l.days ? C.text : C.card,
                  borderWidth: 1,
                  borderColor: C.line,
                }}
              >
                <T style={{ fontFamily: F.display, color: days === l.days ? C.ink : C.text }}>{l.label}</T>
              </Press>
            ))}
          </View>
        </View>

        <View style={{ flex: 1 }} />
        {create.error ? <T v="caption" style={{ color: C.down }}>{create.error.message}</T> : null}
        <Button
          label="Create and join"
          disabled={name.trim().length < 2}
          busy={create.isPending}
          onPress={() =>
            create.mutate({ name: name.trim(), days }, { onSuccess: (id) => router.replace(`/league/${id}`) })
          }
        />
        <T v="mono" style={{ textAlign: 'center', color: C.faint }}>
          Creates the league on Solana · small devnet fee
        </T>
      </View>
    </KeyboardAvoidingView>
  )
}
