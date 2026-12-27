import {useState} from 'react';
import {Outlet} from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
export default function AppShell(){const [menuOpen,setMenuOpen]=useState(false);return <div className="app-shell"><Sidebar open={menuOpen} onClose={()=>setMenuOpen(false)}/>{menuOpen&&<button className="mobile-scrim" aria-label="Close navigation" onClick={()=>setMenuOpen(false)}/>}<div className="app-main"><Topbar onMenu={()=>setMenuOpen(v=>!v)}/><main className="content-wrap"><Outlet/></main></div></div>;}
