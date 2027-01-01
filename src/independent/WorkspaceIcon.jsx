import { Compass, House, Library, LogOut, Trophy, User, Users, X } from 'lucide-react'
import { BellIcon } from '../components/AnimatedIcons'

const icons = { home: House, books: Library, compass: Compass, trophy: Trophy, profile: User, friends: Users, close: X, bell: BellIcon, logout: LogOut }

export default function WorkspaceIcon({ name }) {
  const Icon = icons[name]
  return <Icon className="workspace-nav-icon" aria-hidden="true" strokeWidth={1.8} />
}
