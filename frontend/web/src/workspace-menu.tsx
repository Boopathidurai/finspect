import { useRef, useState, type FormEvent } from 'react'

const paths = {
  demo: 'M4 4h16v16H4z M8 9h8 M8 13h8 M8 17h4',
  local: 'M12 16V3 M7 8l5-5 5 5 M4 14v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  overview: 'M3 10l9-7 9 7 M5 9v12h5v-7h4v7h5V9',
  activity: 'M7 20V4 M3 8l4-4 4 4 M17 4v16 M13 16l4 4 4-4',
  findings: 'M12 2 22 12 12 22 2 12z M12 8v5 M12 16v.1',
  mandates: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0 M8 12l3 3 5-6',
  settings: 'M3 7h4m4 0h10 M3 17h10m4 0h4 M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  automation: 'M3 4v6h6 M3.5 10a9 9 0 0 1 17-1 M21 20v-6h-6 M20.5 14a9 9 0 0 1-17 1',
  history: 'M3 4v6h6 M3.5 10a9 9 0 1 1 1 7 M12 7v5l3 2',
  profile: 'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 6 0 0 1 16 0',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1-2 2.8 M12 17v.1',
  logout: 'M10 4H4v16h6 M9 12h12 M16 7l5 5-5 5',
  down: 'M6 9l6 6 6-6',
  right: 'M9 6l6 6-6 6',
  close: 'M6 6l12 12 M6 18 18 6',
}

export function Icon({ name, size = 19 }: { name: keyof typeof paths; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>
}

export const auditLinks = [
  { id: 'overview', title: 'Overview', detail: 'See your audit summary' },
  { id: 'activity', title: 'Transactions', detail: 'Search statement rows' },
  { id: 'findings', title: 'Findings', detail: 'Review recurring spend' },
  { id: 'mandates', title: 'UPI mandates', detail: 'Record your own checks' },
  { id: 'settings', title: 'Settings', detail: 'Adjust review options' },
  { id: 'automation', title: 'Automatic loading', detail: 'Set up the local CSV watcher' },
] as const

export function AuditMenu() {
  const nav = useRef<HTMLElement>(null)
  return <>
    <button type="button" className="audit-trigger" popoverTarget="audit-menu">
      <Icon name="grid" size={17} />Audit menu<Icon name="down" size={15} />
    </button>
    <nav className="corner-menu" id="audit-menu" ref={nav} popover="auto" aria-label="Audit pages">
      {auditLinks.map(link => <a key={link.id} href={'#' + link.id} onClick={() => nav.current?.hidePopover()}>
        <Icon name={link.id} />{link.title}
      </a>)}
    </nav>
  </>
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase()
}

type WorkspaceProps = {
  profile: { name: string; email: string }
  savedCount: number | null
  message: string
  helpHidden: boolean
  onHistory: () => void
  onHelp: () => void
  onSave: (event: FormEvent<HTMLFormElement>) => void
  onLogout: () => void
  onOpen: () => void
}

export function WorkspaceMenu({ profile, savedCount, message, helpHidden, onHistory, onHelp, onSave, onLogout, onOpen }: WorkspaceProps) {
  const menu = useRef<HTMLElement>(null)
  const historyButton = useRef<HTMLButtonElement>(null)
  const [editing, setEditing] = useState(false)
  const avatar = <span className="account-avatar" aria-hidden="true">{initials(profile.name)}</span>

  return <div className="workspace-actions">
    <button ref={historyButton} type="button" className="history-toggle" title="Analysis history" aria-label="Analysis history" aria-haspopup="dialog" aria-controls="analysis-history" onClick={onHistory}>
      <Icon name="history" size={21} />
    </button>
    <button type="button" className="account-toggle" popoverTarget="profile-menu" aria-label={`Account settings for ${profile.name}`} title="My workspace"
      onClick={() => { setEditing(false); onOpen() }}>{avatar}</button>
    <section className="corner-menu" id="profile-menu" ref={menu} popover="auto" aria-labelledby="workspace-title">
      <header className="profile-identity">
        {avatar}
        <div><strong>{profile.name}</strong><span>{profile.email}</span></div>
        <button className="corner-close" type="button" aria-label="Close profile" popoverTarget="profile-menu" popoverTargetAction="hide"><Icon name="close" size={16} /></button>
      </header>
      <h2 id="workspace-title">My workspace</h2>
      <button type="button" className="workspace-row" aria-expanded={editing} aria-controls={editing ? 'edit-profile' : undefined} onClick={() => { setEditing(!editing); onOpen() }}>
        <Icon name="profile" />Edit profile<Icon name="down" size={16} />
      </button>
      {editing && <form id="edit-profile" className="account-form" onSubmit={onSave}>
        <label>Name<input name="name" autoComplete="name" maxLength={80} defaultValue={profile.name} required /></label>
        <label>Email<input name="email" type="email" autoComplete="email" maxLength={254} defaultValue={profile.email} required /></label>
        <button className="secondary" type="submit">Save profile</button>
        {message && <p role="status">{message}</p>}
      </form>}
      <button type="button" className="workspace-row" onClick={() => {
        menu.current?.hidePopover()
        historyButton.current?.focus()
        onHistory()
      }}>
        <Icon name="history" />Analysis history{savedCount !== null && <span className="review-count">{savedCount}</span>}<Icon name="right" size={16} />
      </button>
      <button type="button" className="workspace-row" role="switch" aria-checked={!helpHidden}
        onClick={() => { menu.current?.hidePopover(); onHelp() }}>
        <Icon name="help" />Quick tour &amp; support<span className="help-indicator" data-active={!helpHidden} />
      </button>
      <div className="workspace-signout">
        <button type="button" className="workspace-row" onClick={onLogout}><Icon name="logout" />Log out</button>
      </div>
    </section>
  </div>
}
