import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import InputField from '../../components/ui/InputField';
import PageHeader from '../../components/ui/PageHeader';
import toast from 'react-hot-toast';

export default function Settings() {
  const { user, company } = useAuth();
  const confirm = useConfirm();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    try {
      const { authAPI } = await import('../../services/api');
      await authAPI.updateProfile(profile);
      toast.success('Profile updated');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    try {
      const { authAPI } = await import('../../services/api');
      await authAPI.changePassword(passwords);
      toast.success('Password changed');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account and preferences" />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile</h3>
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Name</label>
              <input type="text" className="input-field" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input type="email" className="input-field" value={user?.email || ''} disabled />
              <p className="text-xs text-gray-400 mt-1">Email cannot be changed</p>
            </div>
            <div>
              <InputField label="Phone" name="phone" type="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="10-digit mobile number" />
            </div>
            <button type="submit" className="btn-primary">Save Changes</button>
          </form>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Change Password</h3>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1 required">Current Password</label>
              <input type="password" className="input-field" value={passwords.currentPassword} onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })} required />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 required">New Password</label>
              <input type="password" className="input-field" value={passwords.newPassword} onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })} required minLength={6} />
            </div>
            <button type="submit" className="btn-primary">Change Password</button>
          </form>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Company Info</h3>
          <div className="space-y-3">
            <div><label className="text-sm text-gray-500">Company Name</label><p className="text-sm font-medium">{company?.name}</p></div>
            <div><label className="text-sm text-gray-500">GSTIN</label><p className="text-sm font-medium">{company?.gstin || 'Not set'}</p></div>
            <div><label className="text-sm text-gray-500">Currency</label><p className="text-sm font-medium">{company?.currency || '₹'}</p></div>
            <div><label className="text-sm text-gray-500">Role</label><p className="text-sm font-medium capitalize">{user?.role?.replace('_', ' ')}</p></div>
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Account Actions</h3>
          <div className="space-y-3">
            <button className="btn-secondary w-full text-left">Export My Data</button>
            <button onClick={async () => { const ok = await confirm('This will permanently delete your account and all data. Are you sure?', 'Delete Account'); if (ok) toast.success('Account deletion requested'); }} className="btn-danger w-full">Delete Account</button>
          </div>
        </div>
      </div>
    </div>
  );
}
