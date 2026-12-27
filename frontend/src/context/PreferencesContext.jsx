import { createContext, useContext } from 'react';
const PreferencesContext=createContext({t:key=>key,language:'en',setLanguage:()=>{},theme:'dark',toggleTheme:()=>{}});
export function PreferencesProvider({children}){return <PreferencesContext.Provider value={PreferencesContext._currentValue}>{children}</PreferencesContext.Provider>;}
export function usePreferences(){return useContext(PreferencesContext);}
