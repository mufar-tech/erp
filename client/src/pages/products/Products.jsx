import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productAPI, categoryAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, parseFormNumbers, getApiErrorMessage } from '../../utils/helpers';
import { FiPlus, FiEdit2, FiTrash2 } from 'react-icons/fi';
import { useConfirm } from '../../context/ConfirmContext';
import toast from 'react-hot-toast';

export default function Products() {
  const confirm = useConfirm();
  const initForm = { name: '', sku: '', price: '', costPrice: '', stock: '', lowStockAlert: '5', categoryId: '', unit: 'pcs', hsnCode: '', barcode: '', taxRate: '0' };
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState(initForm);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => {
      const res = await productAPI.getAll({ page, limit: 20, search });
      return res.data;
    },
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => { const res = await categoryAPI.getAll(); return res.data; },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = parseFormNumbers(formData, ['price', 'costPrice', 'stock', 'lowStockAlert', 'taxRate']);
      delete payload.categoryId;
      payload.categoryId = formData.categoryId || undefined;
      await productAPI.create({ ...payload, categoryId: formData.categoryId || undefined });
      toast.success('Product created');
      setModalOpen(false);
      setFormData(initForm);
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleDelete = async (id) => {
    const ok = await confirm('Delete this product? This action cannot be undone.', 'Delete Product');
    if (!ok) return;
    try { await productAPI.delete(id); toast.success('Product deleted'); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'SKU', accessor: 'sku' },
    { header: 'Price', render: (row) => formatCurrency(row.price) },
    { header: 'Stock', render: (row) => (
      <span className={row.stock <= row.lowStockAlert ? 'text-red-600 font-medium' : ''}>{row.stock} {row.unit}</span>
    )},
    { header: 'Category', render: (row) => row.categoryId?.name || '-' },
    { header: 'HSN', accessor: 'hsnCode' },
    { header: 'Status', render: (row) => <span className={`badge ${row.isActive ? 'badge-success' : 'badge-danger'}`}>{row.isActive ? 'Active' : 'Inactive'}</span> },
    { header: 'Actions', render: (row) => (
      <div className="flex gap-2">
        <button className="p-1.5 text-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"><FiEdit2 className="w-4 h-4" /></button>
        <button onClick={() => handleDelete(row._id)} className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><FiTrash2 className="w-4 h-4" /></button>
      </div>
    )},
  ];

  return (
    <div>
      <PageHeader title="Products" subtitle={`${data?.pagination?.total || 0} total products`}
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> Add Product</button>}
      />
      <DataTable columns={columns} data={data?.data} loading={isLoading} search={search} onSearch={setSearch} pagination={data?.pagination} onPageChange={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Product" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2"><label className="block text-sm font-medium mb-1 required">Name</label><input type="text" className="input-field" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required /></div>
            <div><label className="block text-sm font-medium mb-1">SKU</label><input type="text" className="input-field" value={formData.sku} onChange={(e) => setFormData({ ...formData, sku: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Barcode</label><input type="text" className="input-field" value={formData.barcode} onChange={(e) => setFormData({ ...formData, barcode: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1 required">Price</label><input type="number" step="0.01" className="input-field" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} required /></div>
            <div><label className="block text-sm font-medium mb-1">Cost Price</label><input type="number" step="0.01" className="input-field" value={formData.costPrice} onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Stock</label><input type="number" className="input-field" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Low Stock Alert</label><input type="number" className="input-field" value={formData.lowStockAlert} onChange={(e) => setFormData({ ...formData, lowStockAlert: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Category</label>
              <select className="input-field" value={formData.categoryId} onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}>
                <option value="">Select Category</option>
                {categories?.data?.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div><label className="block text-sm font-medium mb-1">Unit</label><input type="text" className="input-field" value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">HSN Code</label><input type="text" className="input-field" value={formData.hsnCode} onChange={(e) => setFormData({ ...formData, hsnCode: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Tax Rate (%)</label><input type="number" step="0.01" className="input-field" value={formData.taxRate} onChange={(e) => setFormData({ ...formData, taxRate: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Product</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
