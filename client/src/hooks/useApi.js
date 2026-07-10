import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';

export function useFetch(queryKey, apiFunction, options = {}) {
  return useQuery({
    queryKey,
    queryFn: async () => {
      const { data } = await apiFunction();
      return data;
    },
    ...options,
  });
}

export function useCreate(queryKey, apiFunction, successMessage = 'Created successfully') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await apiFunction(payload);
      return data;
    },
    onSuccess: () => {
      toast.success(successMessage);
      queryClient.invalidateQueries({ queryKey: Array.isArray(queryKey) ? queryKey : [queryKey] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Operation failed');
    },
  });
}

export function useUpdate(queryKey, apiFunction, successMessage = 'Updated successfully') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, data: payload }) => {
      const { data } = await apiFunction(id, payload);
      return data;
    },
    onSuccess: () => {
      toast.success(successMessage);
      queryClient.invalidateQueries({ queryKey: Array.isArray(queryKey) ? queryKey : [queryKey] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Update failed');
    },
  });
}

export function useDelete(queryKey, apiFunction, successMessage = 'Deleted successfully') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id) => {
      const { data } = await apiFunction(id);
      return data;
    },
    onSuccess: () => {
      toast.success(successMessage);
      queryClient.invalidateQueries({ queryKey: Array.isArray(queryKey) ? queryKey : [queryKey] });
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Delete failed');
    },
  });
}
