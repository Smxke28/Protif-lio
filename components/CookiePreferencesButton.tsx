'use client';

import { OPEN_PREFERENCES_EVENT } from './Analytics';

export default function CookiePreferencesButton() {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT))}
      style={{
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        padding: '6px 12px',
        borderRadius: '8px',
        border: '1px solid transparent',
        background: 'transparent',
        cursor: 'pointer',
      }}
    >
      Cookies
    </button>
  );
}
