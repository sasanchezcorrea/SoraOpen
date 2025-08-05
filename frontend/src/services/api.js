import axios from 'axios';

// Dynamic API base URL detection
const getApiBaseUrl = () => {
  // If we're accessing via localhost, use localhost for backend
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:8000';
  }
  
  // If we're accessing via network IP, use the same IP for backend
  const currentHost = window.location.hostname;
  return `http://${currentHost}:8000`;
};

const API_BASE_URL = getApiBaseUrl();

// Log the API base URL for debugging
console.log('🌐 API Base URL:', API_BASE_URL);
console.log('🏠 Current hostname:', window.location.hostname);

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add response interceptor for debugging
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('🚨 API Error:', {
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      message: error.message
    });
    return Promise.reject(error);
  }
);

export const videoApi = {
  baseURL: API_BASE_URL,
  
  // Generate a new video
  generateVideo: async (videoRequest) => {
    try {
      const response = await api.post('/api/generate-video', videoRequest);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },

  // Get job status
  getJobStatus: async (jobId) => {
    try {
      const response = await api.get(`/api/job-status/${jobId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },

  // Get presets
  getPresets: async () => {
    try {
      const response = await api.get('/api/presets');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },

  // Health check
  healthCheck: async () => {
    try {
      const response = await api.get('/health');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },

  // Download video (now uses direct browser download via URL)
  downloadVideo: async (jobId) => {
    // Return the download URL for direct browser downloads
    return `${API_BASE_URL}/api/download-video/${jobId}`;
  },

  // Get network info for sharing
  getNetworkInfo: async () => {
    try {
      const response = await api.get('/api/network-info');
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },

  // Delete a job from history
  deleteJob: async (jobId) => {
    try {
      const response = await api.delete(`/api/job/${jobId}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { error: 'Network error' };
    }
  },
};

export default api;
