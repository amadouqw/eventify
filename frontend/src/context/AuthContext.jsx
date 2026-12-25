import { createContext, useContext, useState } from 'react';
import * as api from '../lib/api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => api.getSessionUser());
  const value = {
    user,
    login: async (creds) => setUser(await api.login(creds)),
    register: async (data) => setUser(await api.register(data)),
    logout: () => { api.logout(); setUser(null); },
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}