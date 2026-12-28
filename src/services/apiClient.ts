import axios from 'axios';

const API_BASE_URL =
  import.meta.env.VITE_API_URL?.trim() ||
  (import.meta.env.DEV ? 'http://localhost:5000/api/v1' : '');

if (!API_BASE_URL) {
  throw new Error('VITE_API_URL is required in production');
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 60000,
});

// Interceptor to attach Authorization Bearer token from localStorage or cookie
apiClient.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('access_token') ||
      localStorage.getItem('universal_erp_token') ||
      localStorage.getItem('erp_token') ||
      localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Attach active company ID from JWT / authenticated user, never a stale mock company ID
    let companyId: string | null = null;
    if (token && token.split('.').length === 3) {
      try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64));
        if (payload?.companyId) {
          companyId = payload.companyId;
        }
      } catch {
        // ignore malformed token
      }
    }
    if (!companyId) {
      try {
        const savedUser = localStorage.getItem('universal_erp_user_v2');
        if (savedUser) {
          companyId = JSON.parse(savedUser)?.companyId || null;
        }
      } catch {
        // ignore parse error
      }
    }
    if (companyId && !config.headers['x-company-id']) {
      config.headers['x-company-id'] = companyId;
    }

    return config;
  },
  (error) => Promise.reject(error),
);

let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: any) => void }> = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) prom.reject(error);
    else if (token) prom.resolve(token);
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
      const networkErr = new Error(
        'Unable to reach server. Please ensure the backend is running.',
      ) as Error & { code?: string; isNetworkError?: boolean };
      networkErr.code = error.code || 'ERR_NETWORK';
      networkErr.isNetworkError = true;
      return Promise.reject(networkErr);
    }
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !originalRequest.url?.includes('/auth/')) {
      const refreshToken = localStorage.getItem('refresh_token');
      if (refreshToken) {
        if (isRefreshing) {
          return new Promise<string>((resolve, reject) => {
            failedQueue.push({ resolve, reject });
          }).then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return apiClient(originalRequest);
          });
        }
        originalRequest._retry = true;
        isRefreshing = true;
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh`, { refreshToken });
          const newToken =
            res.data?.data?.tokens?.accessToken ||
            res.data?.tokens?.accessToken ||
            res.data?.data?.accessToken ||
            res.data?.accessToken;
          const newRefresh =
            res.data?.data?.tokens?.refreshToken ||
            res.data?.tokens?.refreshToken ||
            res.data?.data?.refreshToken ||
            res.data?.refreshToken;
          if (newToken) {
            localStorage.setItem('access_token', newToken);
            localStorage.setItem('universal_erp_token', newToken);
            if (newRefresh) localStorage.setItem('refresh_token', newRefresh);
            processQueue(null, newToken);
            originalRequest.headers.Authorization = `Bearer ${newToken}`;
            return apiClient(originalRequest);
          }
        } catch (refreshErr) {
          console.error('REFRESH FLOW FAILED:', refreshErr);
          processQueue(refreshErr, null);
          localStorage.removeItem('access_token');
          localStorage.removeItem('universal_erp_token');
          localStorage.removeItem('refresh_token');
          localStorage.removeItem('universal_erp_user_v2');
          if (!window.location.pathname.includes('/login')) {
            window.location.replace('/login');
          }
        } finally {
          isRefreshing = false;
        }
      }
      const msg = error.response?.data?.message || 'Unauthorized: Please log in again.';
      return Promise.reject(new Error(Array.isArray(msg) ? msg.join(', ') : msg));
    }
    const msg = error.response?.data?.message || error.message || 'An unexpected error occurred';
    return Promise.reject(new Error(Array.isArray(msg) ? msg.join(', ') : msg));
  },
);

export default apiClient;
