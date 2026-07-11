import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { companyAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Modal from '../../components/ui/Modal';
import { formatCurrency } from '../../utils/helpers';
import { useConfirm } from '../../context/ConfirmContext';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { FiUsers, FiCalendar, FiCheckCircle, FiXCircle, FiBarChart2, FiToggleLeft, FiTrash2, FiCreditCard, FiDollarSign, FiPackage, FiShoppingCart, FiFileText, FiUserCheck } from 'react-icons/fi';

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Companies() {
  const queryClient = useQueryClient();
  const { company: myCompany } = useAuth();
  const confirm = useConfirm();
  const isMyCompany = (c) => c._id === myCompany?.id;
  const [expandedId, setExpandedId] = useState(null);
  const [subModal, setSubModal] = useState(null);

  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => { const res = await companyAPI.getAll(); return res.data.data; },
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['company-stats', expandedId],
    queryFn: async () => { const res = await companyAPI.getStats(expandedId); return res.data.data; },
    enabled: !!expandedId,
  });

  const toggleMutation = useMutation({
    mutationFn: (id) => companyAPI.toggleStatus(id),
    onSuccess: () => { queryClient.invalidateQueries(['companies']); toast.success('Company status updated'); },
    onError: () => toast.error('Failed to update status'),
  });

  const reactivateMutation = useMutation({
    mutationFn: (id) => companyAPI.reactivateUsers(id),
    onSuccess: () => { queryClient.invalidateQueries(['companies']); toast.success('Users reactivated'); },
    onError: () => toast.error('Failed to reactivate users'),
  });

  const subMutation = useMutation({
    mutationFn: ({ id, data }) => companyAPI.updateSubscription(id, data),
    onSuccess: () => { queryClient.invalidateQueries(['companies']); setSubModal(null); toast.success('Subscription updated'); },
    onError: () => toast.error('Failed to update subscription'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => companyAPI.delete(id),
    onSuccess: () => { queryClient.invalidateQueries(['companies']); toast.success('Company deleted permanently'); },
    onError: () => toast.error('Failed to delete company'),
  });

  const handleDelete = async (c) => {
    const ok = await confirm({
      title: 'Delete Company?',
      message: `Permanently delete "${c.name}" and all its data (${c.userCount} users, ${c.invoiceCount} invoices, customers, products...)? This cannot be undone.`,
      confirmLabel: 'Delete Forever',
      variant: 'danger',
    });
    if (ok) deleteMutation.mutate(c._id);
  };

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <PageHeader title="Registered Companies" subtitle={`${companies?.length || 0} companies on the platform`} />

      <div className="grid gap-4">
        {companies?.map((c) => (
          <div key={c._id} className="card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white truncate">{c.name}</h3>
                  {c.isActive ? (
                    <span className="badge badge-success flex items-center gap-1 shrink-0"><FiCheckCircle className="w-3 h-3" /> Active</span>
                  ) : (
                    <span className="badge badge-danger flex items-center gap-1 shrink-0"><FiXCircle className="w-3 h-3" /> Inactive</span>
                  )}
                  <span className={`badge ${c.subscription?.status === 'active' ? 'badge-info' : 'badge-warning'}`}>{c.subscription?.plan || 'free'}</span>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400 truncate">{c.email || 'No email'}</p>
                {c.gstin && <p className="text-xs text-gray-400 mt-0.5">GST: {c.gstin}</p>}
              </div>

              <div className="flex items-center gap-4 text-sm shrink-0">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <FiUsers className="w-4 h-4" />
                  <span>{c.userCount}</span>
                </div>
                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <FiCalendar className="w-4 h-4" />
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(c.totalRevenue)}</p>
                  <p className="text-xs text-gray-400">{c.invoiceCount} invoices</p>
                </div>
              </div>
            </div>

            {c.adminUsers?.length > 0 && (
              <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700">
                <div className="flex flex-wrap gap-2">
                  {c.adminUsers.map((u) => (
                    <div key={u._id} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs ${u.isActive === false ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800' : 'bg-gray-50 dark:bg-gray-700/50'}`}>
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium ${u.isActive === false ? 'bg-red-200 dark:bg-red-800 text-red-700 dark:text-red-300' : 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300'}`}>
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <span className={u.isActive === false ? 'text-red-600 dark:text-red-400' : 'text-gray-700 dark:text-gray-300'}>{u.name}</span>
                      {u.isActive === false && <FiXCircle className="w-3 h-3 text-red-500" />}
                    </div>
                  ))}
                  {c.isActive && c.adminUsers?.some(u => u.isActive === false) && (
                    <button onClick={() => reactivateMutation.mutate(c._id)} className="flex items-center gap-1 px-2.5 py-1 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg text-xs text-green-700 dark:text-green-300 hover:bg-green-100 dark:hover:bg-green-900/40 transition-colors">
                      <FiUserCheck className="w-3 h-3" /> Reactivate All
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex flex-wrap items-center gap-2">
              <button onClick={() => setExpandedId(expandedId === c._id ? null : c._id)} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5">
                <FiBarChart2 className="w-3.5 h-3.5" /> {expandedId === c._id ? 'Hide Stats' : 'Stats'}
              </button>
              {!isMyCompany(c) && (
                <button onClick={() => toggleMutation.mutate(c._id)} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5">
                  <FiToggleLeft className="w-3.5 h-3.5" /> {c.isActive ? 'Deactivate' : 'Activate'}
                </button>
              )}
              <button onClick={() => setSubModal(c)} className="btn-secondary flex items-center gap-1.5 text-xs py-1.5">
                <FiCreditCard className="w-3.5 h-3.5" /> Subscription
              </button>
              {!isMyCompany(c) && (
                <button onClick={() => handleDelete(c)} className="btn-danger flex items-center gap-1.5 text-xs py-1.5">
                  <FiTrash2 className="w-3.5 h-3.5" /> Delete
                </button>
              )}
            </div>

            {expandedId === c._id && (
              <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
                {statsLoading ? (
                  <div className="flex justify-center py-4"><div className="w-5 h-5 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
                ) : stats ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <StatBox icon={FiUsers} label="Users" value={stats.records?.users} color="blue" />
                    <StatBox icon={FiUsers} label="Customers" value={stats.records?.customers} color="green" />
                    <StatBox icon={FiShoppingCart} label="Suppliers" value={stats.records?.suppliers} color="purple" />
                    <StatBox icon={FiPackage} label="Products" value={stats.records?.products} color="orange" />
                    <StatBox icon={FiFileText} label="Invoices" value={stats.records?.invoices} color="blue" />
                    <StatBox icon={FiShoppingCart} label="Purchases" value={stats.records?.purchases} color="red" />
                    <StatBox icon={FiDollarSign} label="Revenue" value={formatCurrency(stats.finances?.totalRevenue)} color="green" />
                    <StatBox icon={FiDollarSign} label="Net Profit" value={formatCurrency(stats.finances?.netProfit)} color={stats.finances?.netProfit >= 0 ? 'green' : 'red'} />
                  </div>
                ) : null}
              </div>
            )}
          </div>
        ))}

        {(!companies || companies.length === 0) && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">No companies registered yet.</div>
        )}
      </div>

      {subModal && (
        <Modal title={`Subscription — ${subModal.name}`} onClose={() => setSubModal(null)}>
          <SubscriptionForm company={subModal} onSave={(data) => subMutation.mutate({ id: subModal._id, data })} onClose={() => setSubModal(null)} />
        </Modal>
      )}
    </div>
  );
}

function StatBox({ icon: Icon, label, value, color }) {
  const colors = { blue: 'text-blue-600', green: 'text-green-600', red: 'text-red-600', purple: 'text-purple-600', orange: 'text-orange-600' };
  return (
    <div className="bg-gray-50 dark:bg-gray-700/30 rounded-lg p-3 text-center">
      <Icon className={`w-4 h-4 mx-auto mb-1 ${colors[color] || 'text-gray-500'}`} />
      <p className="text-lg font-bold text-gray-900 dark:text-white">{value ?? '-'}</p>
      <p className="text-xs text-gray-500 dark:text-gray-400">{label}</p>
    </div>
  );
}

function SubscriptionForm({ company, onSave, onClose }) {
  const [plan, setPlan] = useState(company.subscription?.plan || 'free');
  const [status, setStatus] = useState(company.subscription?.status || 'active');
  const [startDate, setStartDate] = useState(company.subscription?.startDate ? new Date(company.subscription.startDate).toISOString().split('T')[0] : '');
  const [endDate, setEndDate] = useState(company.subscription?.endDate ? new Date(company.subscription.endDate).toISOString().split('T')[0] : '');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ plan, status, startDate, endDate });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Plan</label>
        <select value={plan} onChange={(e) => setPlan(e.target.value)} className="input-field">
          <option value="free">Free</option>
          <option value="basic">Basic</option>
          <option value="premium">Premium</option>
          <option value="enterprise">Enterprise</option>
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="input-field">
          <option value="active">Active</option>
          <option value="expired">Expired</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Start Date</label>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-field" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">End Date</label>
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-field" />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1">Save</button>
        <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
      </div>
    </form>
  );
}
