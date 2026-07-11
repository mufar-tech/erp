import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reportAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import { formatCurrency } from '../../utils/helpers';
import { FiDownload } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function Reports() {
  const [tab, setTab] = useState('sales');
  const [from, setFrom] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0]);
  const [to, setTo] = useState(new Date().toISOString().split('T')[0]);

  const { data: salesData, isError: salesError } = useQuery({
    queryKey: ['report-sales', from, to],
    queryFn: async () => { const res = await reportAPI.getSales({ from, to }); return res.data.data; },
    enabled: tab === 'sales',
    retry: 1,
  });

  const { data: stockData } = useQuery({
    queryKey: ['report-stock'],
    queryFn: async () => { const res = await reportAPI.getStock(); return res.data.data; },
    enabled: tab === 'stock',
  });

  const { data: customerData } = useQuery({
    queryKey: ['report-customers'],
    queryFn: async () => { const res = await reportAPI.getCustomers(); return res.data.data; },
    enabled: tab === 'customers',
  });

  const { data: taxData } = useQuery({
    queryKey: ['report-tax', from, to],
    queryFn: async () => { const res = await reportAPI.getTax({ from, to }); return res.data.data; },
    enabled: tab === 'tax',
  });

  const handleExport = async (type) => {
    try {
      const res = await reportAPI.export(type);
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${type}-report.xlsx`;
      a.click();
      toast.success('Report exported');
    } catch { toast.error('Export failed'); }
  };

  const tabs = [
    { id: 'sales', label: 'Sales' },
    { id: 'stock', label: 'Stock' },
    { id: 'customers', label: 'Customers' },
    { id: 'tax', label: 'Tax' },
  ];

  return (
    <div>
      <PageHeader title="Reports" subtitle="Analyze your business performance" />

      <div className="flex gap-2 mb-6 overflow-x-auto scrollbar-hide">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${tab === t.id ? 'bg-primary-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3 mb-6">
        <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input-field w-auto" />
        <span className="text-gray-400">to</span>
        <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input-field w-auto" />
      </div>

      {tab === 'sales' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Sales Report</h3>
            <button onClick={() => handleExport('sales')} className="btn-secondary flex items-center gap-2"><FiDownload className="w-4 h-4" /> Export</button>
          </div>
          {salesError ? (
            <div className="text-center py-12 text-red-500">Failed to load sales report. Please try again.</div>
          ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height={288}>
              <BarChart data={salesData || []}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                <XAxis dataKey="_id" tickFormatter={(v) => {
                  if (!v?.month || !v?.year) return '';
                  return `${v.month}/${v.year}`;
                }} tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                <YAxis tick={{ fontSize: 12, fill: '#9CA3AF' }} />
                <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: 'none', borderRadius: '8px', color: '#fff' }} formatter={(value) => [formatCurrency(value), 'Sales']} />
                <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          )}
        </div>
      )}

      {tab === 'stock' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="card text-center"><p className="text-sm text-gray-500">Total Products</p><p className="text-2xl font-bold">{stockData?.totalProducts}</p></div>
          <div className="card text-center"><p className="text-sm text-gray-500">Stock Value</p><p className="text-2xl font-bold">{formatCurrency(stockData?.stockValue)}</p></div>
          <div className="card text-center"><p className="text-sm text-gray-500">Low Stock Items</p><p className="text-2xl font-bold text-red-600">{stockData?.lowStockCount}</p></div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold">Customer Report</h3>
            <button onClick={() => handleExport('customers')} className="btn-secondary flex items-center gap-2"><FiDownload className="w-4 h-4" /> Export</button>
          </div>
          <p className="text-3xl font-bold mb-4">{customerData?.totalCustomers} <span className="text-sm text-gray-500 font-normal">Total Customers</span></p>
          <p className="text-lg font-medium text-red-600 mb-4">Outstanding: {formatCurrency(customerData?.totalOutstanding)}</p>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="border-b border-gray-200 dark:border-gray-700"><th className="table-header">Name</th><th className="table-header text-right">Total Purchases</th><th className="table-header text-right">Balance</th></tr></thead>
              <tbody>
                {customerData?.customers?.slice(0, 10).map(c => (
                  <tr key={c._id} className="border-b border-gray-100 dark:border-gray-700/50">
                    <td className="table-cell">{c.name}</td>
                    <td className="table-cell text-right">{formatCurrency(c.totalPurchases)}</td>
                    <td className="table-cell text-right"><span className={c.balance > 0 ? 'text-red-600' : 'text-green-600'}>{formatCurrency(c.balance)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'tax' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Tax Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between"><span className="text-gray-500">Total Sales</span><span className="font-medium">{formatCurrency(taxData?.summary?.totalSales)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Taxable Value</span><span className="font-medium">{formatCurrency(taxData?.summary?.taxableValue)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Total Tax</span><span className="font-medium text-red-600">{formatCurrency(taxData?.summary?.totalTax)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">CGST</span><span className="font-medium text-blue-600">{formatCurrency(taxData?.summary?.totalCgst)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">SGST</span><span className="font-medium text-blue-600">{formatCurrency(taxData?.summary?.totalSgst)}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">IGST</span><span className="font-medium text-purple-600">{formatCurrency(taxData?.summary?.totalIgst)}</span></div>
            </div>
          </div>
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">HSN Summary</h3>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead><tr className="border-b border-gray-200"><th className="table-header">HSN Code</th><th className="table-header text-right">Qty</th><th className="table-header text-right">Value</th><th className="table-header text-right">Tax</th></tr></thead>
                <tbody>
                  {taxData?.hsnSummary?.map((h, i) => (
                    <tr key={i} className="border-b border-gray-100">
                      <td className="table-cell">{h._id || 'N/A'}</td>
                      <td className="table-cell text-right">{h.totalQty}</td>
                      <td className="table-cell text-right">{formatCurrency(h.taxableValue)}</td>
                      <td className="table-cell text-right">{formatCurrency(h.taxAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
