import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { notificationAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDate, getStatusColor, getApiErrorMessage } from '../../utils/helpers';
import { useConfirm } from '../../context/ConfirmContext';
import { FiBell, FiCheck, FiTrash2, FiAlertTriangle, FiCalendar, FiDollarSign, FiFileText, FiPackage, FiInfo } from 'react-icons/fi';
import toast from 'react-hot-toast';

const typeIcons = {
  low_stock: FiPackage,
  payment_due: FiDollarSign,
  invoice_due: FiFileText,
  task_due: FiCalendar,
  lead_followup: FiBell,
  subscription: FiAlertTriangle,
  gst_reminder: FiFileText,
  general: FiInfo,
};

const typeColors = {
  low_stock: 'text-orange-500 bg-orange-50 dark:bg-orange-900/20',
  payment_due: 'text-red-500 bg-red-50 dark:bg-red-900/20',
  invoice_due: 'text-blue-500 bg-blue-50 dark:bg-blue-900/20',
  task_due: 'text-purple-500 bg-purple-50 dark:bg-purple-900/20',
  lead_followup: 'text-green-500 bg-green-50 dark:bg-green-900/20',
  general: 'text-gray-500 bg-gray-50 dark:bg-gray-900/20',
};

export default function Notifications() {
  const confirm = useConfirm();
  const [filter, setFilter] = useState('');

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['notifications', filter],
    queryFn: async () => { const res = await notificationAPI.getAll({ limit: 50, isRead: filter === 'unread' ? false : undefined }); return res.data; },
  });

  const handleMarkRead = async (id) => {
    try { await notificationAPI.markAsRead(id); refetch(); } catch {}
  };

  const handleMarkAllRead = async () => {
    try { await notificationAPI.markAllAsRead(); toast.success('All marked read'); refetch(); } catch {}
  };

  const handleDelete = async (id) => {
    const ok = await confirm('Delete this notification?', 'Delete Notification');
    if (!ok) return;
    try { await notificationAPI.delete(id); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleCheckLowStock = async () => {
    try { await notificationAPI.checkLowStock(); toast.success('Low stock checked'); refetch(); } catch {}
  };

  return (
    <div>
      <PageHeader title="Notifications" subtitle={`${data?.unreadCount || 0} unread`}
        actions={
          <div className="flex gap-2">
            <button onClick={handleCheckLowStock} className="btn-secondary text-sm flex items-center gap-1"><FiPackage className="w-4 h-4" /> Check Stock</button>
            <button onClick={handleMarkAllRead} className="btn-secondary text-sm flex items-center gap-1"><FiCheck className="w-4 h-4" /> Mark All Read</button>
          </div>
        }
      />

      <div className="flex gap-2 mb-4">
        {['', 'unread'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-lg text-sm ${filter === f ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-gray-700'}`}>
            {f === '' ? 'All' : 'Unread'}
          </button>
        ))}
      </div>

      {isLoading ? <LoadingSpinner /> : (
        <div className="space-y-2">
          {data?.data?.length > 0 ? data.data.map((notif) => {
            const Icon = typeIcons[notif.type] || FiInfo;
            const colorClass = typeColors[notif.type] || typeColors.general;
            return (
              <div key={notif._id} className={`card flex items-start gap-3 p-4 ${!notif.isRead ? 'border-l-4 border-l-primary-500 bg-primary-50/30 dark:bg-primary-900/10' : ''}`}>
                <div className={`p-2 rounded-lg ${colorClass}`}><Icon className="w-5 h-5" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{notif.title}</p>
                  <p className="text-xs text-gray-500 mt-0.5">{notif.message}</p>
                  <p className="text-xs text-gray-400 mt-1">{formatDate(notif.createdAt)}</p>
                </div>
                <div className="flex items-center gap-1">
                  {!notif.isRead && <button onClick={() => handleMarkRead(notif._id)} className="p-1.5 text-gray-400 hover:text-primary-600"><FiCheck className="w-4 h-4" /></button>}
                  <button onClick={() => handleDelete(notif._id)} className="p-1.5 text-gray-400 hover:text-red-600"><FiTrash2 className="w-4 h-4" /></button>
                </div>
              </div>
            );
          }) : (
            <div className="text-center py-12 text-gray-500">
              <FiBell className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No notifications</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
