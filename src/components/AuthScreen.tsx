import React, { useState } from 'react';
import { api } from '../lib/api';
import { UserRole } from '../types';
import { motion } from 'motion/react';
import { Shield, Mail, Lock, UserPlus, LogIn, Car, Settings, AlertCircle } from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: () => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [emergencyEmail1, setEmergencyEmail1] = useState('');
  const [emergencyEmail2, setEmergencyEmail2] = useState('');
  const [role, setRole] = useState<UserRole>(UserRole.USER);
  const [nameplate, setNameplate] = useState('');
  const [vehicleType, setVehicleType] = useState<'bike' | 'scooty' | 'taxi' | 'bus'>('taxi');
  const [agentKey, setAgentKey] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        await api.login({ email, password });
        onAuthSuccess();
      } else {
        const emergencyEmails = [];
        if (emergencyEmail1) emergencyEmails.push(emergencyEmail1);
        if (emergencyEmail2) emergencyEmails.push(emergencyEmail2);

        await api.signup({
          email,
          password,
          displayName: name,
          role,
          mobile,
          nameplate,
          vehicleType,
          emergencyEmails
        });
        onAuthSuccess();
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-sans text-slate-800">
      <motion.div 
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200 border border-slate-200 overflow-hidden"
      >
        <div className="p-8">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-blue-50 rounded-2xl flex items-center justify-center">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-center text-slate-900 tracking-tight mb-2">
            SafeRoute<span className="text-blue-600">X</span>
          </h1>
          <p className="text-center text-slate-500 text-[10px] font-semibold uppercase tracking-widest mb-8">
            {isLogin ? 'Stay Balanced, Stay Safe' : 'Join the Safety ecosystem'}
          </p>

          <div className="bg-blue-50 border border-blue-100 p-3 rounded-xl mb-6 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
            <p className="text-[10px] text-blue-700 leading-relaxed font-medium">
              Data is stored in a private SQLite database. If this is your first time, please <b>Sign Up</b> to create an account.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-100 p-3 rounded-xl mb-6 text-red-600 text-[10px] font-bold uppercase tracking-tight flex items-center gap-2">
              <AlertCircle size={14} />
              {error}
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Full Name</label>
                <input 
                  type="text" 
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm"
                  placeholder="John Doe"
                  required
                />
              </div>
            )}
            
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all text-sm"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-600 transition-all text-sm"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Profile Type</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button 
                      type="button"
                      onClick={() => setRole(UserRole.USER)}
                      className={`py-3 px-2 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 border transition-all uppercase tracking-tighter ${role === UserRole.USER ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                    >
                      <UserPlus className="w-4 h-4" /> User
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole(UserRole.DRIVER)}
                      className={`py-3 px-2 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 border transition-all uppercase tracking-tighter ${role === UserRole.DRIVER ? 'bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-200' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                    >
                      <Car className="w-4 h-4" /> Driver
                    </button>
                    <button 
                      type="button"
                      onClick={() => setRole(UserRole.AGENT)}
                      className={`py-3 px-2 rounded-xl text-[10px] font-bold flex flex-col items-center gap-1 border transition-all uppercase tracking-tighter ${role === UserRole.AGENT ? 'bg-slate-900 border-slate-900 text-white shadow-lg shadow-slate-400' : 'bg-slate-50 border-slate-100 text-slate-500'}`}
                    >
                      <Settings className="w-4 h-4" /> Agent
                    </button>
                  </div>
                </div>

                {role === UserRole.USER && (
                  <div className="space-y-3 pt-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Emergency Contacts (2 Emails Required)</label>
                    <input 
                      type="email" 
                      value={emergencyEmail1}
                      onChange={(e) => setEmergencyEmail1(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm"
                      placeholder="Buddy 1 Email"
                      required
                    />
                    <input 
                      type="email" 
                      value={emergencyEmail2}
                      onChange={(e) => setEmergencyEmail2(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm"
                      placeholder="Buddy 2 Email"
                      required
                    />
                  </div>
                )}

                {role === UserRole.DRIVER && (
                  <>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Mobile Number</label>
                      <input 
                        type="tel" 
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm"
                        placeholder="+91 00000 00000"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Vehicle Plate</label>
                      <input 
                        type="text" 
                        value={nameplate}
                        onChange={(e) => setNameplate(e.target.value)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm uppercase font-mono"
                        placeholder="MH 12 AB 1234"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-1">Vehicle Type</label>
                      <select
                        value={vehicleType}
                        onChange={(e) => setVehicleType(e.target.value as any)}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:outline-none focus:border-blue-600 transition-all text-sm font-bold uppercase"
                        required
                      >
                        <option value="bike">Bike</option>
                        <option value="scooty">Scooty</option>
                        <option value="taxi">Taxi</option>
                        <option value="bus">Bus</option>
                      </select>
                    </div>
                  </>
                )}

                {role === UserRole.AGENT && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-red-500 uppercase tracking-widest px-1">Verification Token</label>
                    <input 
                      type="password" 
                      value={agentKey}
                      onChange={(e) => setAgentKey(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border border-red-100 rounded-xl focus:outline-none focus:border-red-600 transition-all text-sm"
                      placeholder="Enter Admin Auth Key"
                      required
                    />
                  </div>
                )}
              </>
            )}

            {error && (
              <p className="text-[10px] font-bold text-red-600 bg-red-50 p-3 rounded-lg text-center uppercase tracking-wide">
                {error}
              </p>
            )}

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:bg-slate-300 mt-6 shadow-lg shadow-slate-200"
            >
              {loading ? 'Processing...' : (isLogin ? 'Sign Into Workspace' : 'Initialize Account')}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors uppercase tracking-widest"
            >
              {isLogin ? "No account? Create one" : "Active account? Sign in"}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
