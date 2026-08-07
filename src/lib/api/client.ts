import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

// Get base URL from environment or fallback to localhost
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

// Global state for current tenant
let currentTenantId: string | null = null;

// Initialize function to fetch and set default tenant
export async function initializeTenant(): Promise<void> {
  if (currentTenantId) return;
  try {
    const response = await axios.get('http://localhost:3000/api/v1/tenants/default');
    if (response.data && response.data.id) {
      currentTenantId = response.data.id;
    }
  } catch (error) {
    console.error('Failed to initialize tenant:', error);
    // Fallback to demo tenant UUID if fetch fails but we need to proceed (dev only)
    currentTenantId = '123e4567-e89b-12d3-a456-426614174000';
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const tenantToUse = currentTenantId || '123e4567-e89b-12d3-a456-426614174000';
    config.headers['X-Tenant-ID'] = tenantToUse;

    // 1. Inject Tenant ID if not already present in URL params or body
    if (config.method === 'get' || config.method === 'delete') {
      config.params = { ...config.params, tenantId: tenantToUse };
    } else if (config.method === 'post' || config.method === 'put' || config.method === 'patch') {
      if (config.data && typeof config.data === 'object' && !config.data.tenantId) {
        config.data.tenantId = tenantToUse;
      }
    }
    
    // 2. Mock Auth Token Injection (would come from auth store)
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

// Extend axios instance interface to correctly type unwrapped responses
declare module 'axios' {
  export interface AxiosInstance {
    request<T = any, R = T, D = any>(config: AxiosRequestConfig<D>): Promise<R>;
    get<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    delete<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    head<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    options<T = any, R = T, D = any>(url: string, config?: AxiosRequestConfig<D>): Promise<R>;
    post<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    put<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
    patch<T = any, R = T, D = any>(url: string, data?: D, config?: AxiosRequestConfig<D>): Promise<R>;
  }
}

// Response Interceptor
apiClient.interceptors.response.use(
  (response) => {
    // Unwrap the data directly for easier consumption in React Query
    return response.data;
  },
  (error: AxiosError) => {
    // Handle global API errors (e.g., 401 Unauthorized -> redirect to login)
    if (error.response?.status === 401) {
      console.error('Unauthorized access, redirecting to login...');
      // window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
