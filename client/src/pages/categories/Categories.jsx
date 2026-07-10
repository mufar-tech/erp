import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { categoryAPI } from '../../services/api';
import { useConfirm } from '../../context/ConfirmContext';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import { getApiErrorMessage } from '../../utils/helpers';
import { FiPlus, FiEdit2, FiTrash2, FiFolder } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Categories() {
  const confirm = useConfirm();
  const [modalOpen, setModalOpen] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => { const res = await categoryAPI.getAll(); return res.data; },
  });

  const openCreate = () => {
    setEditItem(null);
    setFormData({ name: '', description: '' });
    setModalOpen(true);
  };

  const openEdit = (cat) => {
    setEditItem(cat);
    setFormData({ name: cat.name, description: cat.description || '' });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editItem) {
        await categoryAPI.update(editItem._id, formData);
        toast.success('Category updated');
      } else {
        await categoryAPI.create(formData);
        toast.success('Category created');
      }
      setModalOpen(false);
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleDelete = async (id) => {
    const ok = await confirm('Delete this category? Products in this category will become uncategorized.', 'Delete Category');
    if (!ok) return;
    try { await categoryAPI.delete(id); toast.success('Category deleted'); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  return (
    <div>
      <PageHeader title="Categories" subtitle="Manage product categories"
        actions={<button onClick={openCreate} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> Add Category</button>}
      />

      {isLoading ? (
        <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-primary-600 border-t-transparent rounded-full animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {data?.data?.map((cat) => (
            <div key={cat._id} className="card flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2 bg-primary-50 dark:bg-primary-900/20 rounded-lg">
                  <FiFolder className="w-5 h-5 text-primary-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{cat.name}</p>
                  {cat.description && <p className="text-xs text-gray-500 truncate">{cat.description}</p>}
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={() => openEdit(cat)} className="p-1.5 text-gray-500 hover:text-primary-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                  <FiEdit2 className="w-4 h-4" />
                </button>
                <button onClick={() => handleDelete(cat._id)} className="p-1.5 text-gray-500 hover:text-red-600 hover:bg-gray-100 dark:hover:bg-gray-700 rounded">
                  <FiTrash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {(!data?.data || data.data.length === 0) && (
            <div className="col-span-full text-center py-12 text-gray-500 dark:text-gray-400">No categories yet. Create your first category.</div>
          )}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editItem ? 'Edit Category' : 'Add Category'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1 required">Name</label>
            <input type="text" className="input-field" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required placeholder="e.g., Electronics, Grocery" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <textarea className="input-field" rows={2} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Optional description" />
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">{editItem ? 'Update' : 'Save'}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
