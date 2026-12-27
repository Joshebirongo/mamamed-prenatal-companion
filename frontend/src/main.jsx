import React from 'react';
import ReactDOM from 'react-dom/client';
import {BrowserRouter,Navigate} from 'react-router-dom';
import App from './App.jsx';
import {AuthProvider,useAuth} from './context/AuthContext.jsx';
import {PreferencesProvider} from './context/PreferencesContext.jsx';
import './index.css';

function RootRouter(){const {user,isAuthenticated}=useAuth();if(isAuthenticated&&user?.role==='SYSTEM_ADMIN'&&window.location.pathname!=='/admin-access')return <Navigate to="/admin-access" replace/>;return <App/>;}
ReactDOM.createRoot(document.getElementById('root')).render(<React.StrictMode><PreferencesProvider><AuthProvider><BrowserRouter><RootRouter/></BrowserRouter></AuthProvider></PreferencesProvider></React.StrictMode>);
