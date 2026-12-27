import { createContext, useContext } from 'react';
const AuthContext=createContext({user:null,token:null,isAuthenticated:false,login:async()=>{},logout:()=>{},changePassword:async()=>{}});
export function AuthProvider({children}){return <AuthContext.Provider value={AuthContext._currentValue}>{children}</AuthContext.Provider>;}
export function useAuth(){return useContext(AuthContext);}
