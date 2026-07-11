import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { dashboardAPI } from '../../services/api';
import StatCard from '../../components/ui/StatCard';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatCurrency, formatDate, getStatusColor } from '../../utils/helpers';
import { FiDollarSign, FiShoppingCart, FiUsers, FiTruck, FiAlertTriangle, FiTrendingUp, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      const res = await dashboardAPI.get();
      return res.data.data;
    },
    refetchInterval: 60000,
    retry: 1,
  });

  if (isError) {
    return <div className="text-center py-12 text-red-500">Failed to load dashboard data. Please try again.</div>;
  }

  if (isLoading) return <LoadingSpinner size="lg" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">Dashboard</h1>
        <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Welcome back! Here's your business overview.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today's Sales"
          value={formatCurrency(data?.todaySales?.total)}
          icon={FiDollarSign}
          color="green"
          subtitle={`${data?.todaySales?.count || 0} invoices`}
        />
        <StatCard
          title="Today's Purchases"
          value={formatCurrency(data?.todayPurchases?.total)}
          icon={FiShoppingCart}
          color="red"
          subtitle={`${data?.todayPurchases?.count || 0} purchases`}
        />
        <StatCard
          title="Total Customers"
          value={data?.totalCustomers || 0}
          icon={FiUsers}
          color="blue"
        />
        <StatCard
          title="Total Suppliers"
          value={data?.totalSuppliers || 0}
          icon={FiTruck}
          color="purple"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="card">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monthly Revenue</h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height={288}>
                <BarChart data={data?.monthlyRevenueData || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.2} />
                  <XAxis
                    dataKey="_id"
                    tickFormatter={(v) => {
                      if (!v?.month) return '';
                      return ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][v.month] || '';
                    }}
                    tick={{ fontSize: 12, fill: '#9CA3AF' }}
                  />
                  <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }}
                    formatter={(value) => [formatCurrency(value), 'Revenue']}
                  />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <StatCard
            title="Monthly Revenue"
            value={formatCurrency(data?.monthlyRevenue)}
            icon={FiTrendingUp}
            color="green"
            subtitle="This month"
          />
          <StatCard
            title="Monthly Expenses"
            value={formatCurrency(data?.monthlyExpenses)}
            icon={FiArrowDown}
            color="red"
          />
          <StatCard
            title="Net Profit"
            value={formatCurrency(data?.monthlyProfit)}
            icon={FiArrowUp}
            color={data?.monthlyProfit >= 0 ? 'green' : 'red'}
            subtitle="This month"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Transactions</h3>
          <div className="space-y-3">
            {data?.recentTransactions?.length > 0 ? data.recentTransactions.slice(0, 5).map((t) => (
              <Link key={t._id} to={`/sales`} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{t.invoiceNumber}</p>
                  <p className="text-xs text-gray-500">{t.customerName}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{formatCurrency(t.grandTotal)}</p>
                  <span className={`badge ${getStatusColor(t.paymentStatus)}`}>{t.paymentStatus}</span>
                </div>
              </Link>
            )) : <p className="text-sm text-gray-500">No recent transactions</p>}
          </div>
          <Link to="/sales" className="block text-center text-sm text-primary-600 hover:text-primary-700 font-medium mt-4">
            View All Transactions
          </Link>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Low Stock Alerts</h3>
          <div className="space-y-3">
            {data?.lowStockProducts?.length > 0 ? data.lowStockProducts.slice(0, 5).map((p) => (
              <Link key={p._id} to={`/products`} className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-gray-500">{p.sku || 'No SKU'}</p>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-medium ${p.stock <= p.lowStockAlert ? 'text-red-600' : 'text-green-600'}`}>
                    {p.stock} {p.unit}
                  </p>
                  <p className="text-xs text-gray-500">Min: {p.lowStockAlert}</p>
                </div>
              </Link>
            )) : (
              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                <FiAlertTriangle className="w-4 h-4" />
                <p className="text-sm">All products well stocked</p>
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Quick Summary</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">Pending Receivables</span>
              <span className="text-sm font-semibold text-red-600 dark:text-red-400">{formatCurrency(data?.pendingReceivables)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">Pending Payments</span>
              <span className="text-sm font-semibold text-yellow-600 dark:text-yellow-400">{formatCurrency(data?.pendingPayments)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-500 dark:text-gray-400">Today's Payments</span>
              <span className="text-sm font-semibold text-green-600 dark:text-green-400">{formatCurrency(data?.todayPayments?.total)}</span>
            </div>
            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <p className="text-xs text-gray-400 mb-2">Top Customers</p>
              {data?.topCustomers?.slice(0, 3).map((c, i) => (
                <div key={c._id} className="flex justify-between items-center py-1">
                  <span className="text-sm text-gray-700 dark:text-gray-300">{i + 1}. {c.name}</span>
                  <span className="text-sm font-medium text-gray-900 dark:text-white">{formatCurrency(c.totalPurchases)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
