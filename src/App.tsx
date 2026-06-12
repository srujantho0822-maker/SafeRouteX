import React, { createContext, useContext, useEffect, useState } from 'react';
import { api } from './lib/api';
import { UserProfile } from './types';
import MainLayout from './components/MainLayout';
import AuthScreen from './components/AuthScreen';
import ErrorBoundary from './components/ErrorBoundary';
import { motion, AnimatePresence } from 'motion/react';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}

export const useAuth = () => useContext(AuthContext);

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
  logout: () => {},
});

export default function App() {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const initAuth = async () => {
    try {
      const userData = await api.getMe();
      if (userData) {
        setUser(userData);
        setProfile({
          uid: userData.id,
          email: userData.email,
          name: userData.displayName,
          role: userData.role,
          isVerified: userData.isVerified,
          emergencyEmails: [],
          createdAt: new Date()
        } as UserProfile);
      }
    } catch (e) {
      console.error("Auth init failed:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const refreshProfile = async () => {
    await initAuth();
  };

  const logout = () => {
    api.logout();
    setUser(null);
    setProfile(null);
  };

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-gray-50 text-gray-900 font-sans">
        <motion.div 
          animate={{ scale: [1, 1.1, 1] }} 
          transition={{ repeat: Infinity, duration: 1.5 }}
          className="text-2xl font-bold tracking-tight"
        >
          SafeRouteX
        </motion.div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, refreshProfile, logout }}>
      <AnimatePresence mode="wait">
        {!user || !profile ? (
          <motion.div
            key="auth"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <AuthScreen onAuthSuccess={initAuth} />
          </motion.div>
        ) : (
          <motion.div
            key="main"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="h-screen overflow-hidden"
          >
            <ErrorBoundary>
              <MainLayout />
            </ErrorBoundary>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}
