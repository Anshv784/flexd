import { CameraView, useCameraPermissions } from 'expo-camera'
import * as Haptics from 'expo-haptics'
import { router } from 'expo-router'
import { useRef } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, IconButton, T } from '../components/ui/base'
import { C, F } from '../constants/theme'

/** Reads a friend's invite code: flexd://league/12 or https://flexd.anshverma.tech/l/12 */
function leagueIdFrom(data: string): string | null {
  const m = data.match(/(?:flexd:\/\/league\/|\/l\/)(\d+)/)
  return m ? m[1] : null
}

export default function Scan() {
  const insets = useSafeAreaInsets()
  const { width } = useWindowDimensions()
  const [permission, request] = useCameraPermissions()
  const done = useRef(false)
  const box = width * 0.7

  if (!permission) return <View style={{ flex: 1, backgroundColor: C.paper }} />

  return (
    <View style={{ flex: 1, backgroundColor: permission.granted ? '#000' : C.paper }}>
      {permission.granted ? (
        <CameraView
          style={{ flex: 1 }}
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => {
            const id = leagueIdFrom(data)
            if (!id || done.current) return
            done.current = true
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
            router.replace(`/league/${id}`)
          }}
        />
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 16 }}>
          <T v="display">Scan a friend's code</T>
          <T v="caption">Flexd needs the camera to read league invite codes. Nothing is recorded.</T>
          <Button label="Allow camera" onPress={() => void request()} />
        </View>
      )}
      {permission.granted ? (
        <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ width: box, height: box, borderRadius: 8, borderWidth: 4, borderColor: C.red }} />
          <T style={{ fontFamily: F.display, fontSize: 32, lineHeight: 40, marginTop: 24, color: C.white, textTransform: 'uppercase' }}>Point at a Flexd invite</T>
        </View>
      ) : null}
      <View style={{ position: 'absolute', top: insets.top + 12, left: 16 }}>
        <IconButton glyph="×" label="Close" onInk onPress={() => router.back()} />
      </View>
    </View>
  )
}
