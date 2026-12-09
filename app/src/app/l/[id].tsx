import { Redirect, useLocalSearchParams } from 'expo-router'

// https://flexd.anshverma.tech/l/12 opens here when the app is installed.
export default function InviteLink() {
  const { id } = useLocalSearchParams<{ id: string }>()
  return <Redirect href={`/league/${id}`} />
}
