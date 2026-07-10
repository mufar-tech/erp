import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { productAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, getApiErrorMessage } from '../../utils/helpers';
import { FiAlertTriangle } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Inventory() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [adjustModal, setAdjustModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustData, setAdjustData] = useState({ type: 'in', quantity: '', notes: '' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['products', page, search],
    queryFn: async () => {
      const res = await productAPI.getAll({ page: 1, limit: 100, lowStock: 'true' });
      return res.data;
    },
  });

  const allProducts = useQuery({
    queryKey: ['products-all', page, search],
    queryFn: async () => {
      const res = await productAPI.getAll({ page, limit: 50, search });
      return res.data;
    },
  });

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    try {
      await productAPI.adjustStock(selectedProduct._id, { ...adjustData, quantity: Number(adjustData.quantity) });
      toast.success('Stock adjusted');
      setAdjustModal(false);
      setAdjustData({ type: 'in', quantity: '', notes: '' });
      refetch();
      allProducts.refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const lowStockProducts = data?.data?.filter(p => p.stock <= p.lowStockAlert) || [];

  const columns = [
    { header: 'Product', accessor: 'name' },
    { header: 'SKU', accessor: 'sku' },
    { header: 'Current Stock', render: (row) => (
      <span className={`font-medium ${row.stock <= row.lowStockAlert ? 'text-red-600' : 'text-green-600'}`}>{row.stock}</span>
    )},
    { header: 'Alert At', accessor: 'lowStockAlert' },
    { header: 'Unit', accessor: 'unit' },
    { header: 'Value', render: (row) => formatCurrency(row.stock * row.costPrice) },
    { header: 'Actions', render: (row) => (
      <button onClick={() => { setSelectedProduct(row); setAdjustModal(true); }} className="text-sm text-primary-600 hover:text-primary-700 font-medium">Adjust</button>
    )},
  ];

  return (
    <div>
      <PageHeader title="Inventory Management" subtitle={`${lowStockProducts.length} low stock alerts`} />

      {lowStockProducts.length > 0 && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-300 font-medium mb-2">
            <FiAlertTriangle className="w-5 h-5" /> Low Stock Alerts
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {lowStockProducts.slice(0, 8).map(p => (
              <div key={p._id} className="flex items-center justify-between bg-white dark:bg-gray-800 p-2 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900 dark:text-white">{p.name}</p>
                  <p className="text-xs text-gray-500">Min: {p.lowStockAlert}</p>
                </div>
                <p className="text-sm font-bold text-red-600">{p.stock}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <DataTable columns={columns} data={allProducts.data?.data} loading={allProducts.isLoading} search={search} onSearch={setSearch} pagination={allProducts.data?.pagination} onPageChange={setPage} />

      <Modal open={adjustModal} onClose={() => setAdjustModal(false)} title={`Adjust Stock - ${selectedProduct?.name}`}>
        <form onSubmit={handleAdjustStock} className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">Current Stock: <strong>{selectedProduct?.stock}</strong></p>
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>
            <select className="input-field" value={adjustData.type} onChange={(e) => setAdjustData({ ...adjustData, type: e.target.value })}>
              <option value="in">Stock In (Increase)</option>
              <option value="out">Stock Out (Decrease)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Quantity</label>
            <input type="number" className="input-field" value={adjustData.quantity} onChange={(e) => setAdjustData({ ...adjustData, quantity: e.target.value })} required min="1" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Notes</label>
            <textarea className="input-field" rows={2} value={adjustData.notes} onChange={(e) => setAdjustData({ ...adjustData, notes: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setAdjustModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Adjust Stock</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
