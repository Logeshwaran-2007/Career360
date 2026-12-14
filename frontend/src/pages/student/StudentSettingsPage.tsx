import { useState } from 'react';
import { KeyRound, Shield } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/lib/supabase';
import { PageHeader, StatusBadge } from '@/components/ui';

export function StudentSettingsPage() {
  const { profile, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    if (password.length < 8) {
      setMsg({ type: 'err', text: 'Password must be at least 8 characters.' });
      return;
    }
    if (password !== confirm) {
      setMsg({ type: 'err', text: 'Passwords do not match.' });
      return;
    }
    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password });
    setSaving(false);
    if (error) setMsg({ type: 'err', text: error.message });
    else {
      setMsg({ type: 'ok', text: 'Password updated successfully.' });
      setPassword('');
      setConfirm('');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up max-w-2xl">
      <PageHeader tag="ACCOUNT SETTINGS" title="Security & Session Settings" />

      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="h-4 w-4 text-[#39FF88]" /> Account Status
          </div>
          <StatusBadge tone="green">{profile?.role}</StatusBadge>
        </div>
        <p className="text-xs text-[#A0A0A0]">Signed in as {profile?.email}</p>
        <button type="button" onClick={() => void signOut()} className="btn-secondary text-xs">
          Sign Out Everywhere
        </button>
      </div>

      <form onSubmit={handlePasswordChange} className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <KeyRound className="h-4 w-4 text-[#39FF88]" /> Update Password
        </div>
        {msg && (
          <div
            className={`p-3 rounded-lg border text-xs ${
              msg.type === 'ok'
                ? 'bg-[#39FF88]/10 border-[#39FF88]/40 text-[#39FF88]'
                : 'bg-[#FF1744]/10 border-[#FF1744]/40 text-[#FF1744]'
            }`}
          >
            {msg.text}
          </div>
        )}
        <div className="space-y-1">
          <label className="text-xs text-[#A0A0A0]">New Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="input-field"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-[#A0A0A0]">Confirm Password</label>
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="input-field"
          />
        </div>
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? 'Updating...' : 'Change Password'}
        </button>
      </form>
    </div>
  );
}
