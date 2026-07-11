import { useQuery } from '@tanstack/react-query';
import { companyAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatCurrency } from '../../utils/helpers';
import { FiUsers, FiCalendar, FiCheckCircle, FiXCircle } from 'react-icons/fi';

export default function Companies() {
  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await companyAPI.getAll();
      return res.data.data;
    },
  });

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div>
      <PageHeader title="Registered Companies" subtitle={`${companies?.length || 0} companies on the platform`} />

      <div className="grid gap-4">
        {companies?.map((c) => (
          <div key={c._id} className="card">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">{c.name}</h3>
                  {c.isActive ? (
                    <span className="badge badge-success flex items-center gap-1"><FiCheckCircle className="w-3 h-3" /> Active</span>
                  ) : (
                    <span className="badge badge-danger flex items-center gap-1"><FiXCircle className="w-3 h-3" /> Inactive</span>
                  )}
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">{c.email || 'No email'}</p>
                {c.gstin && <p className="text-xs text-gray-400 mt-0.5">GST: {c.gstin}</p>}
              </div>

              <div className="flex items-center gap-6 text-sm">
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <FiUsers className="w-4 h-4" />
                  <span>{c.userCount} {c.userCount === 1 ? 'user' : 'users'}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-500 dark:text-gray-400">
                  <FiCalendar className="w-4 h-4" />
                  <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            {c.adminUsers?.length > 0 && (
              <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-700">
                <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">Admins</p>
                <div className="flex flex-wrap gap-3">
                  {c.adminUsers.map((u) => (
                    <div key={u._id} className="flex items-center gap-2 px-3 py-1.5 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                      <div className="w-6 h-6 rounded-full bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center text-xs font-medium text-primary-700 dark:text-primary-300">
                        {u.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{u.name}</p>
                        <p className="text-xs text-gray-400">{u.email}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}

        {(!companies || companies.length === 0) && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">No companies registered yet.</div>
        )}
      </div>
    </div>
  );
}
