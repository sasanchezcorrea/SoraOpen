import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Toaster } from 'react-hot-toast';
import VideoGenerator from './components/VideoGenerator';
import JobHistory from './components/JobHistory';
import Header from './components/Header';
import LoadingSpinner from './components/LoadingSpinner';
import { ThemeProvider, useTheme } from './contexts/ThemeContext';
import { videoApi } from './services/api';

function AppContent() {
  const { theme, isDark } = useTheme();
  const [activeTab, setActiveTab] = useState('generate');
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiHealth, setApiHealth] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const pollingIntervalRef = useRef(null);

  // Load jobs from localStorage on component mount
  useEffect(() => {
    loadJobsFromStorage();
    checkApiHealth();
  }, []);

  // Save jobs to localStorage whenever jobs change
  useEffect(() => {
    saveJobsToStorage(jobs);
  }, [jobs]);

  // Auto-polling effect for job status updates - works continuously regardless of active tab
  useEffect(() => {
    // Check if we have any jobs that are not in final states
    const hasActivePendingJobs = jobs.some(job => 
      job.status && 
      !['completed', 'succeeded', 'failed', 'error'].includes(job.status.toLowerCase())
    );
    
    // Only log when polling state changes to reduce console spam
    if (hasActivePendingJobs && !isPolling) {
      console.log('🚀 Starting automatic polling - found pending jobs');
      console.log(`📝 Jobs summary:`, jobs.map(j => ({ id: j.job_id?.slice(-8), status: j.status, hasResult: !!j.result })));
      startJobPolling();
    } else if (!hasActivePendingJobs && isPolling) {
      console.log('✅ Stopping polling - all jobs are complete');
      stopJobPolling();
    }

    // Cleanup on unmount
    return () => {
      stopJobPolling();
    };
  }, [jobs, isPolling]); // Include isPolling in dependencies for consistency

  const checkApiHealth = async () => {
    try {
      const health = await videoApi.healthCheck();
      setApiHealth(health);
    } catch (error) {
      setApiHealth({ status: 'error', error: error.message });
    } finally {
      setLoading(false);
    }
  };

  const loadJobsFromStorage = () => {
    try {
      const savedJobs = localStorage.getItem('sora-job-history');
      if (savedJobs) {
        const parsedJobs = JSON.parse(savedJobs);
        setJobs(parsedJobs);
        console.log(`📋 Loaded ${parsedJobs.length} jobs from storage`);
      }
    } catch (error) {
      console.error('Failed to load jobs from storage:', error);
    }
  };

  const saveJobsToStorage = (jobsToSave) => {
    try {
      localStorage.setItem('sora-job-history', JSON.stringify(jobsToSave));
    } catch (error) {
      console.error('Failed to save jobs to storage:', error);
    }
  };

  const addJob = (job) => {
    const jobWithTimestamp = {
      ...job,
      created_at: job.created_at || new Date().toISOString(),
      updated_at: job.updated_at || new Date().toISOString()
    };
    setJobs(prev => [jobWithTimestamp, ...prev]);
    console.log(`➕ Added new job: ${job.job_id?.slice(-8)} (${job.status})`);
  };

  const updateJob = useCallback((jobId, updates) => {
    setJobs(prev => {
      // Find the job first
      const jobIndex = prev.findIndex(job => job.job_id === jobId);
      if (jobIndex === -1) return prev; // Job not found, return same array
      
      const currentJob = prev[jobIndex];
      
      // Check if anything actually changed with more thorough comparison
      const hasChanges = Object.keys(updates).some(key => {
        const currentValue = currentJob[key];
        const newValue = updates[key];
        
        // Deep comparison for objects, strict comparison for primitives
        if (typeof currentValue === 'object' && typeof newValue === 'object') {
          return JSON.stringify(currentValue) !== JSON.stringify(newValue);
        }
        return currentValue !== newValue;
      });
      
      if (!hasChanges) {
        console.log(`🔄 No changes detected for job ${jobId.slice(-8)}, skipping update`);
        return prev; // Return exact same array reference to prevent re-renders
      }
      
      console.log(`🔄 Updating job ${jobId.slice(-8)} with:`, updates);
      
      // Create new array with updated job
      const newJobs = [...prev];
      newJobs[jobIndex] = { ...currentJob, ...updates };
      return newJobs;
    });
  }, []);

  const deleteJob = useCallback(async (jobId) => {
    try {
      await videoApi.deleteJob(jobId);
      setJobs(prev => prev.filter(job => job.job_id !== jobId));
      console.log(`🗑️ Deleted job: ${jobId.slice(-8)}`);
      return { success: true };
    } catch (error) {
      console.error('Error deleting job:', error);
      return { success: false, error: error.message || 'Failed to delete job' };
    }
  }, []);

  const clearAllHistory = useCallback(() => {
    setJobs([]);
    localStorage.removeItem('sora-job-history');
    console.log('🧹 Cleared all job history');
  }, []);

  const startJobPolling = () => {
    if (pollingIntervalRef.current) return; // Already polling
    
    setIsPolling(true);
    console.log('🔄 Starting automatic job status polling (every 15 seconds)');
    
    // Poll immediately, then set interval
    pollJobStatuses();
    
    pollingIntervalRef.current = setInterval(() => {
      pollJobStatuses();
    }, 30000); // Poll every 30 seconds to reduce blinking
  };

  const stopJobPolling = () => {
    if (pollingIntervalRef.current) {
      clearInterval(pollingIntervalRef.current);
      pollingIntervalRef.current = null;
      setIsPolling(false);
      console.log('⏹️ Stopped automatic job status polling');
    }
  };

  const pollJobStatuses = async () => {
    // Only poll jobs that are not in final states
    const pollableJobs = jobs.filter(job => 
      job.status && 
      !['completed', 'succeeded', 'failed', 'error'].includes(job.status.toLowerCase())
    );

    if (pollableJobs.length === 0) {
      // Only log this occasionally to reduce console spam
      if (Math.random() < 0.1) { // 10% chance to log when no polling needed
        console.log('� No jobs need polling - all are in final states');
      }
      return;
    }

    console.log(`🔄 Polling ${pollableJobs.length} job(s) for status updates...`);

    let updatedCount = 0;
    // Poll each job's status
    for (const job of pollableJobs) {
      try {
        const response = await videoApi.getJobStatus(job.job_id);
        
        if (response.success) {
          // Only update if status actually changed
          if (response.status !== job.status) {
            console.log(`📊 Job ${job.job_id.slice(-8)} status: ${job.status} → ${response.status}`);
            
            updateJob(job.job_id, {
              status: response.status,
              result: response.result,
              updated_at: new Date().toISOString()
            });
            
            updatedCount++;
          }
          // Remove verbose logging for unchanged status
        } else {
          console.warn(`⚠️ Job ${job.job_id.slice(-8)} API response not successful:`, response);
        }
      } catch (error) {
        console.error(`❌ Failed to poll job ${job.job_id.slice(-8)}:`, error);
        // Don't show error toasts for polling failures to avoid spam
      }
    }
    
    if (updatedCount > 0) {
      console.log(`✅ Updated ${updatedCount} job(s) during polling`);
    }
    // Remove logging when no updates to reduce console spam
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center bg-gradient-to-br ${theme.bg.primary}`}>
        <LoadingSpinner size="large" />
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-gradient-to-br ${theme.bg.primary} transition-all duration-500`}>
      <Toaster 
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: isDark ? '#1e293b' : '#ffffff',
            color: isDark ? '#ffffff' : '#1e293b',
            border: `1px solid ${isDark ? '#475569' : '#e2e8f0'}`,
            borderRadius: '12px',
            boxShadow: isDark 
              ? '0 20px 25px -5px rgba(0, 0, 0, 0.3), 0 10px 10px -5px rgba(0, 0, 0, 0.1)' 
              : '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          },
          success: {
            duration: 3000,
            iconTheme: {
              primary: isDark ? '#10B981' : '#059669',
              secondary: isDark ? '#1e293b' : '#ffffff',
            },
          },
          error: {
            duration: 5000,
            iconTheme: {
              primary: isDark ? '#EF4444' : '#DC2626',
              secondary: isDark ? '#1e293b' : '#ffffff',
            },
          },
        }}
      />
      
      <Header apiHealth={apiHealth} />
      
      <main className="container mx-auto px-4 py-8">
        {/* Tab Navigation */}
        <div className="mb-8">
          <nav className="flex space-x-8">
            <button
              onClick={() => setActiveTab('generate')}
              className={`
                py-3 px-1 border-b-2 font-medium text-sm transition-all duration-300 ease-in-out
                ${activeTab === 'generate'
                  ? `border-cyan-400 ${theme.text.accent} ${isDark ? theme.effects.neon : ''}`
                  : `border-transparent ${theme.text.muted} hover:${theme.text.secondary} hover:border-slate-400`
                }
              `}
            >
              Generate Video
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`
                py-3 px-1 border-b-2 font-medium text-sm transition-all duration-300 ease-in-out
                ${activeTab === 'history'
                  ? `border-cyan-400 ${theme.text.accent} ${isDark ? theme.effects.neon : ''}`
                  : `border-transparent ${theme.text.muted} hover:${theme.text.secondary} hover:border-slate-400`
                }
              `}
            >
              Job History
              {jobs.length > 0 && (
                <span className={`
                  ml-2 py-1 px-2 rounded-full text-xs transition-all duration-300
                  ${isDark 
                    ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' 
                    : 'bg-blue-100 text-blue-600 border border-blue-200'
                  }
                `}>
                  {jobs.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="animate-fade-in">
          {activeTab === 'generate' && (
            <VideoGenerator onJobCreated={addJob} />
          )}
          {activeTab === 'history' && (
            <JobHistory 
              jobs={jobs} 
              onJobUpdate={updateJob} 
              onJobDelete={deleteJob} 
              onClearHistory={clearAllHistory}
              isPolling={isPolling}
            />
          )}
        </div>
      </main>
      
      {/* Footer */}
      <footer className={`mt-16 py-8 border-t ${theme.border.primary} bg-gradient-to-r ${theme.bg.footer} backdrop-blur-sm`}>
        <div className="container mx-auto px-4 text-center">
          <p className={`text-sm ${theme.text.secondary}`}>
            Powered by <span className={`font-semibold ${theme.text.accent}`}>Azure Sora AI</span>
            {' • '}
            <span className={`text-xs ${theme.text.muted}`}>
              Professional Video Generation Platform
            </span>
          </p>
          <div className={`mt-2 text-xs ${theme.text.muted}`}>
            Tokyo Midnight Theme {isDark ? '🌙' : '☀️'}
          </div>
        </div>
      </footer>
    </div>
  );
}

function App() {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
}

export default App;
