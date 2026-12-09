import { Redirect } from 'expo-router'
import { useSeekerWallet } from '../components/seeker-wallet-provider'

export default function Index() {
  const { account } = useSeekerWallet()
  return <Redirect href={account ? '/home' : '/welcome'} />
}
