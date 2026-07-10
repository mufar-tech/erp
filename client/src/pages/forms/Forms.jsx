import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { formAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import { getApiErrorMessage } from '../../utils/helpers';
import { FiPlus, FiCopy, FiTrash2, FiEye } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Forms() {
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', fields: [], isPublic: false, createLeadOnSubmit: false });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['forms'],
    queryFn: async () => { const res = await formAPI.getAll(); return res.data; },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await formAPI.create(formData);
      toast.success('Form created');
      setModalOpen(false);
      setFormData({ title: '', description: '', fields: [], isPublic: false, createLeadOnSubmit: false });
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const addField = () => {
    setFormData({
      ...formData,
      fields: [...formData.fields, { type: 'text', label: '', name: `field_${Date.now()}`, required: false, options: [] }],
    });
  };

  const updateField = (index, updates) => {
    const fields = [...formData.fields];
    fields[index] = { ...fields[index], ...updates };
    setFormData({ ...formData, fields });
  };

  const removeField = (index) => {
    setFormData({ ...formData, fields: formData.fields.filter((_, i) => i !== index) });
  };

  const copyPublicUrl = (url) => {
    navigator.clipboard.writeText(`${window.location.origin}/forms/public/${url}`);
    toast.success('URL copied');
  };

  return (
    <div>
      <PageHeader title="Forms Builder" subtitle="Create and share forms"
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> Create Form</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data?.data?.map((form) => (
          <div key={form._id} className="card">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">{form.title}</h3>
              <span className={`badge ${form.isPublic ? 'badge-success' : 'badge-warning'}`}>{form.isPublic ? 'Public' : 'Private'}</span>
            </div>
            <p className="text-sm text-gray-500 mb-3">{form.description || 'No description'}</p>
            <p className="text-xs text-gray-400 mb-3">{form.fields?.length || 0} fields | {form.responseCount || 0} responses</p>
            <div className="flex items-center gap-2">
              <button onClick={() => copyPublicUrl(form.publicUrl)} className="btn-secondary text-xs flex items-center gap-1"><FiCopy className="w-3 h-3" /> Copy URL</button>
              <button className="btn-secondary text-xs flex items-center gap-1"><FiEye className="w-3 h-3" /> View</button>
            </div>
          </div>
        ))}
        {(!data?.data || data.data.length === 0) && (
          <div className="col-span-full text-center py-12 text-gray-500">No forms created yet</div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Form" size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 required">Form Title</label>
            <input type="text" className="input-field" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea className="input-field" rows={2} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium">Form Fields</label>
              <button type="button" onClick={addField} className="btn-secondary text-xs">+ Add Field</button>
            </div>
            <div className="space-y-3">
              {formData.fields.map((field, i) => (
                <div key={i} className="flex items-center gap-2 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                  <div className="flex-1 grid grid-cols-2 gap-2">
                    <input type="text" placeholder="Field Label" className="input-field text-sm" value={field.label} onChange={(e) => updateField(i, { label: e.target.value })} />
                    <select className="input-field text-sm" value={field.type} onChange={(e) => updateField(i, { type: e.target.value })}>
                      <option value="text">Text</option><option value="email">Email</option><option value="number">Number</option><option value="tel">Phone</option><option value="textarea">Textarea</option><option value="select">Select</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-1 text-xs text-gray-500"><input type="checkbox" checked={field.required} onChange={(e) => updateField(i, { required: e.target.checked })} /> Required</label>
                  <button type="button" onClick={() => removeField(i)} className="p-1 text-red-500"><FiTrash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={formData.isPublic} onChange={(e) => setFormData({ ...formData, isPublic: e.target.checked })} /> Make Public
            </label>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={formData.createLeadOnSubmit} onChange={(e) => setFormData({ ...formData, createLeadOnSubmit: e.target.checked })} /> Create Lead on Submit
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Form</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
