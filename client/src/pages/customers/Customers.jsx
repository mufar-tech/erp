import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { customerAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, getStatusColor, parseFormNumbers, getApiErrorMessage } from '../../utils/helpers';
import InputField from '../../components/ui/InputField';
import { FiPlus, FiEdit2, FiTrash2, FiEye } from 'react-icons/fi';
import { useConfirm } from '../../context/ConfirmContext';
import toast from 'react-hot-toast';

export default function Customers() {
  const confirm = useConfirm();
  const initForm = { name: '', email: '', phone: '', gstin: '', creditLimit: '', notes: '' };
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(initForm);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['customers', page, search],
    queryFn: async () => {
      const res = await customerAPI.getAll({ page, limit: 20, search });
      return res.data;
    },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = parseFormNumbers(formData, ['creditLimit']);
      await customerAPI.create(payload);
      toast.success('Customer created successfully');
      setModalOpen(false);
      setFormData(initForm);
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    const ok = await confirm('Delete this customer? This action cannot be undone.', 'Delete Customer');
    if (!ok) return;
    try {
      await customerAPI.delete(id);
      toast.success('Customer deleted');
      refetch();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Phone', accessor: 'phone' },
    { header: 'Email', accessor: 'email' },
    { header: 'GSTIN', accessor: 'gstin' },
    { header: 'Balance', render: (row) => <span className={row.balance > 0 ? 'text-red-600 font-medium' : 'text-green-600'}>{formatCurrency(row.balance)}</span> },
    { header: 'Total Purchases', render: (row) => formatCurrency(row.totalPurchases) },
    { header: 'Status', render: (row) => <span className={`badge ${getStatusColor(row.isActive ? 'active' : 'inactive')}`}>{row.isActive ? 'Active' : 'Inactive'}</span> },
    {
      header: 'Actions', render: (row) => (
        <div className="flex items-center gap-2">
          <Link to={`/customers/${row._id}`} className="p-1.5 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><FiEye className="w-4 h-4" /></Link>
          <button className="p-1.5 text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><FiEdit2 className="w-4 h-4" /></button>
          <button onClick={() => handleDelete(row._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><FiTrash2 className="w-4 h-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        subtitle={`${data?.pagination?.total || 0} total customers`}
        actions={
          <button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2">
            <FiPlus className="w-4 h-4" /> Add Customer
          </button>
        }
      />

      <DataTable
        columns={columns}
        data={data?.data}
        loading={isLoading}
        search={search}
        onSearch={setSearch}
        pagination={data?.pagination}
        onPageChange={setPage}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add New Customer">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 required">Name</label>
              <input type="text" className="input-field" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <InputField label="Phone" name="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="10-digit mobile number" />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <InputField label="Email" name="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" />
            </div>
            <div className="col-span-2 sm:col-span-1">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">GSTIN</label>
              <input type="text" className="input-field" value={formData.gstin} onChange={(e) => setFormData({ ...formData, gstin: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Credit Limit</label>
              <input type="number" className="input-field" value={formData.creditLimit} onChange={(e) => setFormData({ ...formData, creditLimit: e.target.value })} />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notes</label>
              <textarea className="input-field" rows={2} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Customer</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
