import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { leadAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import DataTable from '../../components/ui/DataTable';
import Modal from '../../components/ui/Modal';
import { formatCurrency, getStatusColor, formatDate, parseFormNumbers, getApiErrorMessage } from '../../utils/helpers';
import InputField from '../../components/ui/InputField';
import { FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Leads() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const initForm = { name: '', email: '', phone: '', company: '', source: 'other', status: 'new', dealValue: '', notes: '' };
  const [formData, setFormData] = useState(initForm);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['leads', page, search],
    queryFn: async () => { const res = await leadAPI.getAll({ page, limit: 20, search }); return res.data; },
  });

  const { data: pipeline } = useQuery({
    queryKey: ['lead-pipeline'],
    queryFn: async () => { const res = await leadAPI.getPipeline(); return res.data.data; },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = parseFormNumbers(formData, ['dealValue']);
      await leadAPI.create(payload);
      toast.success('Lead created');
      setModalOpen(false);
      setFormData(initForm);
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleStatusUpdate = async (id, status) => {
    try { await leadAPI.update(id, { status }); toast.success('Lead updated'); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Phone', accessor: 'phone' },
    { header: 'Company', accessor: 'company' },
    { header: 'Source', accessor: 'source' },
    { header: 'Status', render: (row) => (
      <select value={row.status} onChange={(e) => handleStatusUpdate(row._id, e.target.value)} className={`badge ${getStatusColor(row.status)} border-none cursor-pointer text-xs`}>
        {['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'].map(s => <option key={s} value={s}>{s}</option>)}
      </select>
    )},
    { header: 'Deal Value', render: (row) => formatCurrency(row.dealValue) },
    { header: 'Follow-up', render: (row) => row.followUpDate ? formatDate(row.followUpDate) : '-' },
  ];

  return (
    <div>
      <PageHeader title="CRM - Leads" subtitle="Manage leads and sales pipeline"
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> Add Lead</button>}
      />

      {pipeline && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 mb-6">
          {pipeline.map((stage) => (
            <div key={stage.stage} className="card text-center p-3">
              <p className="text-lg font-bold text-gray-900 dark:text-white">{stage.count}</p>
              <p className="text-xs text-gray-500 capitalize">{stage.stage}</p>
              <p className="text-xs text-gray-400 mt-1">{formatCurrency(stage.totalValue)}</p>
            </div>
          ))}
        </div>
      )}

      <DataTable columns={columns} data={data?.data} loading={isLoading} search={search} onSearch={setSearch} pagination={data?.pagination} onPageChange={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Lead">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 sm:col-span-1"><label className="block text-sm font-medium mb-1 required">Name</label><input type="text" className="input-field" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required /></div>
            <div className="col-span-2 sm:col-span-1"><InputField label="Phone" name="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} placeholder="10-digit mobile" /></div>
            <div className="col-span-2 sm:col-span-1"><InputField label="Email" name="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="email@example.com" /></div>
            <div className="col-span-2 sm:col-span-1"><label className="block text-sm font-medium mb-1">Company</label><input type="text" className="input-field" value={formData.company} onChange={(e) => setFormData({ ...formData, company: e.target.value })} /></div>
            <div><label className="block text-sm font-medium mb-1">Source</label><select className="input-field" value={formData.source} onChange={(e) => setFormData({ ...formData, source: e.target.value })}>
              <option value="website">Website</option><option value="referral">Referral</option><option value="social_media">Social Media</option><option value="walk_in">Walk In</option><option value="call">Call</option><option value="form">Form</option><option value="other">Other</option>
            </select></div>
            <div><label className="block text-sm font-medium mb-1">Deal Value</label><input type="number" className="input-field" value={formData.dealValue} onChange={(e) => setFormData({ ...formData, dealValue: e.target.value })} /></div>
            <div className="col-span-2"><label className="block text-sm font-medium mb-1">Notes</label><textarea className="input-field" rows={2} value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Save Lead</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
