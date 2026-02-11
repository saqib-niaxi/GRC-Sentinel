import { useState, useCallback } from 'react';
import { AxiosError } from 'axios';
import type { ApiResponse } from '@shared/types';

interface UseApiOptions<T> {
  onSuccess?: (data: T) => void;
  onError?: (error: string) => void;
}

export function useApi<T, P = void>(
  apiFunc: (params: P) => Promise<ApiResponse<T>>,
  options: UseApiOptions<T> = {}
) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const execute = useCallback(
    async (params: P) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await apiFunc(params);
        if (response.success && response.data) {
          setData(response.data);
          options.onSuccess?.(response.data);
          return response.data;
        } else {
          const errorMsg = response.error || 'An error occurred';
          setError(errorMsg);
          options.onError?.(errorMsg);
          throw new Error(errorMsg);
        }
      } catch (err) {
        const axiosError = err as AxiosError<ApiResponse>;
        const errorMsg =
          axiosError.response?.data?.error ||
          axiosError.message ||
          'An unexpected error occurred';
        setError(errorMsg);
        options.onError?.(errorMsg);
        throw err;
      } finally {
        setIsLoading(false);
      }
    },
    [apiFunc, options]
  );

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setIsLoading(false);
  }, []);

  return { data, error, isLoading, execute, reset };
}
