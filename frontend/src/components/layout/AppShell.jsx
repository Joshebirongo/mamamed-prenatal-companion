import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';

export default function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="app-shell">
      <Sidebar open={menuOpen} onClose={closeMenu} />

      {menuOpen && (
        <button
          type="button"
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={closeMenu}
        />
      )}

      <div className="app-main">
        <Topbar menuOpen={menuOpen} onMenu={() => setMenuOpen((isOpen) => !isOpen)} />
        <main className="content-wrap">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
