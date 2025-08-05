import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

export const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'N/A';
  
  const date = new Date(typeof timestamp === 'number' ? timestamp * 1000 : timestamp);
  return date.toLocaleString();
};

export const getStatusColor = (status, isDark = false) => {
  const baseClass = isDark ? 'border' : '';
  
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'succeeded':
      return isDark 
        ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
        : 'text-emerald-700 bg-emerald-100 border-emerald-300';
    case 'processing':
    case 'running':
      return isDark 
        ? 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30'
        : 'text-blue-700 bg-blue-100 border-blue-300';
    case 'queued':
    case 'pending':
      return isDark 
        ? 'text-amber-400 bg-amber-500/10 border-amber-500/30'
        : 'text-amber-700 bg-amber-100 border-amber-300';
    case 'failed':
    case 'error':
      return isDark 
        ? 'text-red-400 bg-red-500/10 border-red-500/30'
        : 'text-red-700 bg-red-100 border-red-300';
    case 'deleting':
      return isDark 
        ? 'text-red-400 bg-red-500/10 border-red-500/30 animate-pulse'
        : 'text-red-700 bg-red-100 border-red-300 animate-pulse';
    default:
      return isDark 
        ? 'text-slate-400 bg-slate-600/10 border-slate-600/30'
        : 'text-gray-700 bg-gray-100 border-gray-300';
  }
};

export const getStatusIcon = (status) => {
  switch (status?.toLowerCase()) {
    case 'completed':
    case 'succeeded':
      return '✅';
    case 'processing':
    case 'running':
      return '⚡';
    case 'queued':
    case 'pending':
      return '⏳';
    case 'failed':
    case 'error':
      return '❌';
    case 'deleting':
      return '🗑️';
    default:
      return '❓';
  }
};

export const truncateText = (text, maxLength = 100) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
};
