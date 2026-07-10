import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { expenseAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, formatDate, getStatusColor, parseFormNumbers, getApiErrorMessage } from '../../utils/helpers';
import { FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Expenses() {
  const initForm = { category: '', amount: '', description: '', expenseDate: new Date().toISOString().split('T')[0], paymentMethod: 'cash' };
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(initForm);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['expenses', page],
    queryFn: async () => { const res = await expenseAPI.getAll({ page, limit: 20 }); return res.data; },
  });

  const { data: summaryData } = useQuery({
    queryKey: ['expense-summary'],
    queryFn: async () => { const res = await expenseAPI.getSummary(); return res.data.data; },
  });

  const { data: categoriesData } = useQuery({
    queryKey: ['expense-categories'],
    queryFn: async () => { const res = await expenseAPI.getCategories(); return res.data; },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = parseFormNumbers(formData, ['amount']);
      await expenseAPI.create(payload);
      toast.success('Expense added');
      setModalOpen(false);
      setFormData(initForm);
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const columns = [
    { header: 'Date', render: (row) => formatDate(row.expenseDate) },
    { header: 'Category', render: (row) => <span className="badge badge-info">{row.category}</span> },
    { header: 'Description', accessor: 'description' },
    { header: 'Amount', render: (row) => <span className="font-medium text-red-600">{formatCurrency(row.amount)}</span> },
    { header: 'Payment', accessor: 'paymentMethod' },
    { header: 'Status', render: (row) => <span className={`badge ${getStatusColor(row.status)}`}>{row.status}</span> },
  ];

  return (
    <div>
      <PageHeader title="Expenses" subtitle={`Total: ${formatCurrency(summaryData?.total)}`}
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> Add Expense</button>}
      />

      {summaryData?.summary?.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          {summaryData.summary.map((s) => (
            <div key={s._id} className="card text-center p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{s._id}</p>
              <p className="text-lg font-bold text-red-600">{formatCurrency(s.total)}</p>
              <p className="text-xs text-gray-400">{s.count} entries</p>
            </div>
          ))}
        </div>
      )}

      <DataTable columns={columns} data={data?.data} loading={isLoading} pagination={data?.pagination} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Expense">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium mb-1 required">Category</label>
              <input list="categories" className="input-field" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} required placeholder="e.g., Rent, Salary" />
              <datalist id="categories">
                {categoriesData?.data?.map((c, i) => <option key={i} value={c} />)}
              </datalist>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium mb-1 required">Amount</label>
              <input type="number" step="0.01" className="input-field" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} required />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium mb-1">Date</label>
              <input type="date" className="input-field" value={formData.expenseDate} onChange={(e) => setFormData({ ...formData, expenseDate: e.target.value })} />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium mb-1">Payment Method</label>
              <select className="input-field" value={formData.paymentMethod} onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}>
                <option value="cash">Cash</option>
                <option value="bank">Bank</option>
                <option value="card">Card</option>
                <option value="upi">UPI</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium mb-1">Description</label>
              <textarea className="input-field" rows={2} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Expense</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
