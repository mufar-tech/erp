import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { customerAPI } from '../../services/api';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers';
import { FiArrowLeft, FiMail, FiPhone, FiMapPin } from 'react-icons/fi';

export default function CustomerDetail() {
  const { id } = useParams();

  const { data, isLoading } = useQuery({
    queryKey: ['customer', id],
    queryFn: async () => {
      const res = await customerAPI.getStatement(id);
      return res.data.data;
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (!data) return <p className="text-center text-gray-500 py-8">Customer not found</p>;

  const { customer, invoices, payments } = data;

  return (
    <div className="space-y-6">
      <Link to="/customers" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
        <FiArrowLeft className="w-4 h-4" /> Back to Customers
      </Link>

      <div className="card">
        <div className="flex flex-col sm:flex-row items-start gap-4">
          <div className="w-16 h-16 bg-primary-100 dark:bg-primary-900/30 rounded-full flex items-center justify-center">
            <span className="text-2xl font-bold text-primary-600">{customer.name.charAt(0)}</span>
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{customer.name}</h1>
            <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-500 dark:text-gray-400">
              {customer.email && <span className="flex items-center gap-1"><FiMail className="w-4 h-4" /> {customer.email}</span>}
              {customer.phone && <span className="flex items-center gap-1"><FiPhone className="w-4 h-4" /> {customer.phone}</span>}
              {customer.gstin && <span>GST: {customer.gstin}</span>}
              <span className={`badge ${getStatusColor(customer.isActive ? 'active' : 'inactive')}`}>{customer.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Balance</p>
            <p className={`text-2xl font-bold ${customer.balance > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatCurrency(customer.balance)}</p>
            <p className="text-xs text-gray-400">Credit Limit: {formatCurrency(customer.creditLimit)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Invoices ({invoices?.length || 0})</h3>
          <div className="space-y-2">
            {invoices?.length > 0 ? invoices.map((inv) => (
              <div key={inv._id} className="flex items-center justify-between p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{inv.invoiceNumber}</p>
                  <p className="text-xs text-gray-500">{formatDate(inv.invoiceDate)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium">{formatCurrency(inv.grandTotal)}</p>
                  <span className={`badge ${getStatusColor(inv.paymentStatus)}`}>{inv.paymentStatus}</span>
                </div>
              </div>
            )) : <p className="text-sm text-gray-500">No invoices</p>}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Payments ({payments?.length || 0})</h3>
          <div className="space-y-2">
            {payments?.length > 0 ? payments.map((p) => (
              <div key={p._id} className="flex items-center justify-between p-2 rounded hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{formatDate(p.paymentDate)}</p>
                  <p className="text-xs text-gray-500">{p.paymentMethod} | {p.referenceNumber || 'N/A'}</p>
                </div>
                <p className="text-sm font-medium text-green-600">{formatCurrency(p.amount)}</p>
              </div>
            )) : <p className="text-sm text-gray-500">No payments</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
