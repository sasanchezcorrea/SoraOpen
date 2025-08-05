import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Clock, 
  Eye, 
  Download, 
  ExternalLink,
  Monitor,
  Hash,
  Calendar,
  AlertCircle,
  Trash2,
  RefreshCw
} from 'lucide-react';
import toast from 'react-hot-toast';
import { videoApi } from '../services/api';
import { formatTimestamp, getStatusColor, getStatusIcon, truncateText } from '../utils/helpers';
import { useTheme } from '../contexts/ThemeContext';
import LoadingSpinner from './LoadingSpinner';
import JobCard from './JobCard';

const JobHistory = React.memo(({ jobs, onJobUpdate, onJobDelete, onClearHistory, isPolling }) => {
  const { theme } = useTheme();
  const [selectedJob, setSelectedJob] = useState(null);
  const [downloadingJobs, setDownloadingJobs] = useState(new Set());
  const [deletingJobs, setDeletingJobs] = useState(new Set());
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const handleDeleteJob = async (jobId) => {
    if (deletingJobs.has(jobId)) return;
    
    setDeletingJobs(prev => new Set(prev).add(jobId));
    
    try {
      const result = await onJobDelete(jobId);
      if (result.success) {
        toast.success('Job deleted successfully');
        // Close modal if this job was being viewed
        if (selectedJob && selectedJob.job_id === jobId) {
          setSelectedJob(null);
        }
      } else {
        toast.error(result.error || 'Failed to delete job');
      }
    } catch (error) {
      console.error('Error deleting job:', error);
      toast.error('Failed to delete job');
    } finally {
      setDeletingJobs(prev => {
        const newSet = new Set(prev);
        newSet.delete(jobId);
        return newSet;
      });
    }
  };

  const downloadVideo = async (jobId, fileName = null) => {
    if (downloadingJobs.has(jobId)) return;
    
    setDownloadingJobs(prev => new Set(prev).add(jobId));
    
    try {
      // Use the browser's built-in download mechanism for streaming files
      const downloadUrl = `${videoApi.baseURL}/api/download-video/${jobId}`;
      
      // Create a temporary link element and trigger download
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName || `sora-video-${jobId.slice(-8)}.mp4`;
      link.style.display = 'none';
      
      // Add the link to the document, click it, then remove it
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast.success('Video download started!', {
        duration: 3000,
        icon: '📥'
      });
      
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download video');
    } finally {
      setDownloadingJobs(prev => {
        const newSet = new Set(prev);
        newSet.delete(jobId);
        return newSet;
      });
    }
  };

  const JobModal = ({ job, onClose }) => {
    const isDownloading = downloadingJobs.has(job.job_id);
    const isDeleting = deletingJobs.has(job.job_id);
    const canDownload = (job.status === 'completed') && job.result?.videos?.length > 0;

    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.95, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.95, opacity: 0 }}
          className={`bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto relative ${
            isDeleting ? 'pointer-events-none' : ''
          }`}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Delete Status Overlay for Modal */}
          {isDeleting && (
            <div className="absolute inset-0 bg-red-50 bg-opacity-95 flex items-center justify-center rounded-xl z-50">
              <div className="flex flex-col items-center space-y-3 text-red-600">
                <Trash2 className="h-8 w-8 animate-pulse" />
                <div className="text-center">
                  <div className="font-semibold text-lg">Deleting Job</div>
                  <div className="text-sm">Please wait...</div>
                </div>
                <div className="flex space-x-1">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce"></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
                </div>
              </div>
            </div>
          )}
          <div className="p-6">
            {/* Header */}
            <div className="flex items-start justify-between mb-6">
              <div className="flex items-center space-x-3">
                <span className="text-2xl">{getStatusIcon(job.status || 'unknown')}</span>
                <div>
                  <h2 className={`text-xl font-bold ${theme.text.primary}`}>Job Details</h2>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(job.status || 'unknown')}`}>
                    {job.status || 'Unknown'}
                  </span>
                </div>
              </div>
              <button
                onClick={onClose}
                className={`${theme.text.secondary} hover:${theme.text.primary} text-2xl transition-colors duration-200`}
              >
                ×
              </button>
            </div>

            {/* Job Information */}
            <div className="space-y-6">
              {/* Prompt */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-2">Prompt</h3>
                <p className="text-gray-900 bg-gray-50 p-3 rounded-lg">{job.prompt || 'No prompt available'}</p>
              </div>

              {/* Settings */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">Settings</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Resolution</div>
                    <div className="font-medium">{job.settings?.width || 'N/A'}×{job.settings?.height || 'N/A'}</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Duration</div>
                    <div className="font-medium">{job.settings?.duration || 'N/A'}s</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Variants</div>
                    <div className="font-medium">{job.settings?.variants || 'N/A'}</div>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-lg">
                    <div className="text-xs text-gray-500">Job ID</div>
                    <div className="font-medium text-xs">{job.job_id?.slice(-12) || 'N/A'}</div>
                  </div>
                </div>
              </div>

              {/* Timestamps */}
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">Timeline</h3>
                <div className="space-y-2">
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="h-4 w-4 text-gray-400" />
                    <span className="text-gray-600">Created:</span>
                    <span className="font-medium">{job.created_at ? formatTimestamp(job.created_at) : 'N/A'}</span>
                  </div>
                  {job.updated_at && (
                    <div className="flex items-center space-x-2 text-sm">
                      <RefreshCw className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">Last Updated:</span>
                      <span className="font-medium">{formatTimestamp(job.updated_at)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Result */}
              {job.result && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Result</h3>
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <div className="flex items-center space-x-2 text-green-800 mb-2">
                      <span>✓</span>
                      <span className="font-medium">Video Generated Successfully</span>
                    </div>
                    {canDownload && (
                      <div className="flex items-center space-x-2 mb-2">
                        <button
                          onClick={() => downloadVideo(job.job_id)}
                          disabled={isDownloading}
                          className="flex items-center space-x-2 px-3 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white rounded-lg transition-colors duration-200"
                        >
                          <Download className={`h-4 w-4 ${isDownloading ? 'animate-pulse' : ''}`} />
                          <span>{isDownloading ? 'Downloading...' : 'Download Video'}</span>
                        </button>
                      </div>
                    )}
                    {job.result.preview_url && (
                      <div className="flex items-center space-x-2 mt-2">
                        <Eye className="h-4 w-4 text-green-600" />
                        <a
                          href={job.result.preview_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:text-green-700 underline"
                        >
                          Preview Video
                        </a>
                        <ExternalLink className="h-3 w-3 text-green-600" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Error */}
              {job.error && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-3">Error</h3>
                  <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                    <div className="flex items-center space-x-2 text-red-800">
                      <AlertCircle className="h-4 w-4" />
                      <span className="font-medium">Error Details</span>
                    </div>
                    <p className="text-red-700 mt-2">{job.error}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center justify-between pt-6 border-t border-gray-200 mt-6">
              <div className="flex items-center space-x-3">
                <button
                  onClick={() => handleDeleteJob(job.job_id)}
                  disabled={isDeleting}
                  className={`flex items-center space-x-2 px-4 py-2 border rounded-lg transition-all duration-200 ${
                    isDeleting 
                      ? 'text-red-400 border-red-200 bg-red-50 cursor-not-allowed' 
                      : 'text-red-600 border-red-300 hover:bg-red-50 hover:border-red-400'
                  } disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <Trash2 className={`h-4 w-4 ${isDeleting ? 'animate-pulse' : ''}`} />
                  <span>{isDeleting ? 'Deleting...' : 'Delete Job'}</span>
                </button>
              </div>
              
              <button
                onClick={onClose}
                className="btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    );
  };

  const deleteJob = async (jobId) => {
    if (deletingJobs.has(jobId)) return;
    
    // Confirm deletion
    if (!window.confirm('Are you sure you want to delete this video job? This action cannot be undone.')) {
      return;
    }
    
    // Show initial delete status
    toast.loading('Preparing to delete job...', { id: `delete-${jobId}` });
    setDeletingJobs(prev => new Set(prev).add(jobId));
    
    try {
      // Update status to show deletion in progress
      toast.loading('Deleting job...', { id: `delete-${jobId}` });
      
      const result = await onJobDelete(jobId);
      
      if (result.success) {
        // Success feedback
        toast.success('Job deleted successfully!', { 
          id: `delete-${jobId}`,
          icon: '🗑️',
          duration: 3000
        });
        
        // Close modal if the deleted job was open
        if (selectedJob && selectedJob.job_id === jobId) {
          setSelectedJob(null);
        }
      } else {
        // Error feedback
        toast.error(result.error || 'Failed to delete job', { 
          id: `delete-${jobId}`,
          duration: 5000
        });
      }
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Error deleting job: ' + (error.message || 'Unknown error'), { 
        id: `delete-${jobId}`,
        duration: 5000
      });
    } finally {
      // Clean up delete state
      setDeletingJobs(prev => {
        const newSet = new Set(prev);
        newSet.delete(jobId);
        return newSet;
      });
    }
  };

  const handleClearHistory = () => {
    if (jobs.length === 0) {
      toast.info('No job history to clear');
      return;
    }
    setShowClearConfirm(true);
  };

  const confirmClearHistory = () => {
    onClearHistory();
    setShowClearConfirm(false);
    toast.success(`Cleared ${jobs.length} job(s) from history`);
  };

  if (jobs.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center py-12"
      >
        <div className={`mx-auto w-24 h-24 bg-gradient-to-br ${theme.bg.card} rounded-full flex items-center justify-center mb-4 border ${theme.border.primary} ${theme.effects.glow}`}>
          <Clock className={`h-12 w-12 ${theme.text.accent}`} />
        </div>
        <h3 className={`text-lg font-medium ${theme.text.primary} mb-2`}>No video jobs yet</h3>
        <p className={`${theme.text.secondary}`}>
          Generate your first video to see it appear here
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <h2 className={`text-2xl font-bold ${theme.text.primary}`}>Job History</h2>
        </div>
        <div className="flex items-center space-x-4">
          {jobs.length > 0 && (
            <button
              onClick={handleClearHistory}
              className="flex items-center space-x-2 px-3 py-2 text-sm bg-red-50 hover:bg-red-100 text-red-700 rounded-lg transition-colors duration-200"
              title="Clear all job history"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear All</span>
            </button>
          )}
          <div className="text-sm text-gray-500">
            {jobs.length} {jobs.length === 1 ? 'job' : 'jobs'}
          </div>
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {jobs.map((job) => (
            <JobCard 
              key={job.job_id} 
              job={job}
              isDownloading={downloadingJobs.has(job.job_id)}
              isDeleting={deletingJobs.has(job.job_id)}
              onDownload={downloadVideo}
              onDelete={handleDeleteJob}
              onSelect={setSelectedJob}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Modal */}
      <AnimatePresence>
        {selectedJob && (
          <JobModal
            job={selectedJob}
            onClose={() => setSelectedJob(null)}
          />
        )}
      </AnimatePresence>

      {/* Clear History Confirmation Modal */}
      <AnimatePresence>
        {showClearConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
            onClick={() => setShowClearConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center space-x-3 mb-4">
                <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">Clear All History</h3>
                  <p className="text-sm text-gray-500">This action cannot be undone</p>
                </div>
              </div>
              
              <p className="text-gray-700 mb-6">
                Are you sure you want to clear all {jobs.length} job(s) from your history? 
                This will permanently remove them from your local storage.
              </p>
              
              <div className="flex space-x-3">
                <button
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 px-4 py-2 text-sm border border-gray-300 rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors duration-200"
                >
                  Cancel
                </button>
                <button
                  onClick={confirmClearHistory}
                  className="flex-1 px-4 py-2 text-sm bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors duration-200"
                >
                  Clear All
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

export default JobHistory;
