import HomeApp from '@/components/HomeApp'
import { privacyNote } from '@/lib/privacy'

export default function Home() {
  return <HomeApp privacy={privacyNote()} />
}
