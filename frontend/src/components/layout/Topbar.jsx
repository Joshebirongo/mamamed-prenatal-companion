import { Globe, LogOut, Menu, Moon, Sun } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePreferences } from '../../context/PreferencesContext.jsx';

export default function Topbar({ onMenu, menuOpen }) {
  const { user, logout } = useAuth();
  const {
    t,
    language,
    setLanguage,
    theme,
    toggleTheme,
  } = usePreferences();

  const role =
    user?.role === 'HEALTH_WORKER'
      ? t('healthWorker')
      : user?.role === 'CLINIC_MANAGER'
        ? t('clinicManager')
        : t('systemAdmin');

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-button mobile-menu"
          onClick={onMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
        >
          <Menu size={20} />
        </button>
        <div>
          <p className="topbar-kicker">{t('clinicWorkspace')}</p>
          <strong>{t('welcome')}</strong>
        </div>
      </div>

      <div className="topbar-actions">
        <label className="language-select">
          <Globe size={16} />
          <select
            aria-label={t('language')}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            <option value="en">EN</option>
            <option value="fr">FR</option>
          </select>
        </label>

        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label={t('appearance')}
          title={theme === 'dark' ? t('light') : t('dark')}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <span className="topbar-divider" />

        <div className="user-identity">
          <span className="avatar">
            {(user?.email || 'U').slice(0, 1).toUpperCase()}
          </span>
          <span>
            <strong>{role}</strong>
            <small>{user?.email}</small>
          </span>
        </div>

        <button
          type="button"
          className="icon-button"
          onClick={logout}
          title={t('logout')}
          aria-label={t('logout')}
        >
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
