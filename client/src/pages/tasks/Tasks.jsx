import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { taskAPI } from '../../services/api';
import PageHeader from '../../components/ui/PageHeader';
import Modal from '../../components/ui/Modal';
import { formatDate, getStatusColor, getApiErrorMessage } from '../../utils/helpers';
import { FiPlus, FiCheckCircle, FiClock, FiAlertCircle } from 'react-icons/fi';
import toast from 'react-hot-toast';

export default function Tasks() {
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', description: '', priority: 'medium', status: 'pending', dueDate: '' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['tasks', page],
    queryFn: async () => { const res = await taskAPI.getAll({ page, limit: 20 }); return res.data; },
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await taskAPI.create(formData);
      toast.success('Task created');
      setModalOpen(false);
      setFormData({ title: '', description: '', priority: 'medium', status: 'pending', dueDate: '' });
      refetch();
    } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const handleStatusUpdate = async (id, status) => {
    try { await taskAPI.update(id, { status }); toast.success('Task updated'); refetch(); } catch (err) { toast.error(getApiErrorMessage(err)); }
  };

  const priorityIcon = { low: FiClock, medium: FiAlertCircle, high: FiAlertCircle, urgent: FiAlertCircle };
  const priorityColor = { low: 'text-green-500', medium: 'text-yellow-500', high: 'text-orange-500', urgent: 'text-red-500' };

  return (
    <div>
      <PageHeader title="Tasks" subtitle="Manage your team's tasks"
        actions={<button onClick={() => setModalOpen(true)} className="btn-primary flex items-center gap-2"><FiPlus className="w-4 h-4" /> New Task</button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {['pending', 'in_progress', 'completed', 'cancelled'].map(status => {
          const count = data?.data?.filter(t => t.status === status).length || 0;
          return (
            <div key={status} className="card text-center p-4">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{count}</p>
              <p className="text-sm text-gray-500 capitalize">{status.replace('_', ' ')}</p>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="space-y-2">
          {data?.data?.map(task => {
            const PriorityIcon = priorityIcon[task.priority];
            return (
              <div key={task._id} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 border border-gray-100 dark:border-gray-700">
                <button onClick={() => handleStatusUpdate(task._id, task.status === 'completed' ? 'pending' : 'completed')} className={`mt-0.5 ${task.status === 'completed' ? 'text-green-500' : 'text-gray-300 dark:text-gray-600'}`}>
                  <FiCheckCircle className="w-5 h-5" />
                </button>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${task.status === 'completed' ? 'line-through text-gray-400' : 'text-gray-900 dark:text-white'}`}>{task.title}</p>
                  {task.description && <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>}
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className={`badge ${getStatusColor(task.status)}`}>{task.status.replace('_', ' ')}</span>
                    <span className={`flex items-center gap-1 text-xs ${priorityColor[task.priority]}`}>
                      <PriorityIcon className="w-3 h-3" /> {task.priority}
                    </span>
                    {task.dueDate && <span className="text-xs text-gray-400">Due: {formatDate(task.dueDate)}</span>}
                  </div>
                </div>
              </div>
            );
          })}
          {(!data?.data || data.data.length === 0) && <p className="text-center text-gray-500 py-8">No tasks yet</p>}
        </div>

        {data?.pagination?.pages > 1 && (
          <div className="flex justify-center gap-2 mt-4">
            {Array.from({ length: data.pagination.pages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)} className={`px-3 py-1 rounded text-sm ${page === p ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'}`}>{p}</button>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Task">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 required">Title</label>
            <input type="text" className="input-field" value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })} required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea className="input-field" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Priority</label>
              <select className="input-field" value={formData.priority} onChange={(e) => setFormData({ ...formData, priority: e.target.value })}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Due Date</label>
              <input type="date" className="input-field" value={formData.dueDate} onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" className="btn-primary">Create Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
