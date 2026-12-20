import { useState } from 'react';
import ProfileSettings from './ProfileSettings';
import SavedProfiles from './SavedProfiles';
import BillingSettings from './BillingSettings';
import NotificationSettings from './NotificationSettings';
import SecuritySettings from './SecuritySettings';
import './Settings.css';

const tabs = [
  ['profile', 'My profile', 'person'],
  ['profiles', 'Saved profiles', 'folder'],
  ['billing', 'Billing', 'card'],
  ['notifications', 'Notifications', 'bell'],
  ['security', 'Security', 'shield'],
];

const panels = {
  profile: ProfileSettings,
  profiles: SavedProfiles,
  billing: BillingSettings,
  notifications: NotificationSettings,
  security: SecuritySettings,
};

function Icon({ name }) {
  const shapes = {
    person: <><circle cx="12" cy="8" r="3"/><path d="M5 21v-3a7 7 0 0 1 14 0v3"/></>,
    folder: <path d="M3 7h7l2 3h9v10H3z"/>,
    card: <><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18M7 15h4"/></>,
    bell: <><path d="M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 21h4"/></>,
    shield: <path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6zM9 12l2 2 4-4"/>,
  };
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {shapes[name]}
    </svg>
  );
}

export default function Settings({ activeTab, onTabChange, ...props }) {
  const [localTab, setLocalTab] = useState(() =>
    new URLSearchParams(window.location.search).get('settings') === 'billing' ? 'billing' : 'profile'
  );
  // App owns the tab selection so closing and reopening Settings restores it.
  const tab = Object.hasOwn(panels, activeTab) ? activeTab : localTab;
  const Component = panels[tab] || ProfileSettings;

  function chooseTab(next) {
    if (next === tab) return;
    if (typeof onTabChange === 'function') onTabChange(next);
    else setLocalTab(next);
  }

  return (
    <section className="zs-shell">
      <div className="zs-intro">
        <span>YOUR WORKSPACE</span>
        <h2>Account settings</h2>
        <p>Manage your ZapDocs account and preferences.</p>
      </div>
      <div className="zs-grid">
        <nav className="zs-nav" aria-label="Settings">
          {tabs.map(([key, label, icon]) => (
            <button type="button" key={key} onClick={() => chooseTab(key)}
              aria-current={tab === key ? 'page' : undefined}
              className={tab === key ? 'selected' : ''}>
              <Icon name={icon}/>{label}
            </button>
          ))}
        </nav>
        <div className="zs-panel">
          <Component {...props}/>
        </div>
      </div>
    </section>
  );
}
