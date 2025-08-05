import React from 'react';
import { motion } from 'framer-motion';
import { 
  Clock, 
  Download, 
  Monitor,
  Hash,
  Trash2
} from 'lucide-react';
import { formatTimestamp, getStatusColor, getStatusIcon, truncateText } from '../utils/helpers';
import { useTheme } from '../contexts/ThemeContext';

// Optimized JobCard component with minimal re-renders
const JobCard = React.memo(({ 
  job, 
  isDownloading = false, 
  isDeleting = false, 
  onDownload, 
  onDelete, 
  onSelect 
}) => {
  const { theme, isDark } = useTheme();
  const currentStatus = isDeleting ? 'deleting' : job.status;
  const statusColor = getStatusColor(currentStatus, isDark);
  const statusIcon = getStatusIcon(currentStatus);
  const canDownload = (job.status === 'completed') && job.result?.videos?.length > 0;

  const handleCardClick = () => {
    if (!isDeleting && onSelect) {
      onSelect(job);
    }
  };

  const handleDownload = (e) => {
    e.stopPropagation();
    if (onDownload && !isDownloading) {
      onDownload(job.job_id);
    }
  };

  const handleDelete = (e) => {
    e.stopPropagation();
    if (onDelete && !isDeleting) {
      onDelete(job.job_id);
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className={`
        bg-gradient-to-br ${theme.bg.card} 
        backdrop-blur-sm border ${theme.border.primary}
        rounded-xl p-6 shadow-lg transition-all duration-300 cursor-pointer relative
        ${theme.effects.cardHover}
        ${isDeleting ? 'opacity-75 pointer-events-none' : ''}
        ${isDark ? 'shadow-black/20' : 'shadow-gray-200/50'}
      `}
      onClick={handleCardClick}
    >
      {/* Delete Status Overlay */}
      {isDeleting && (
        <div className={`
          absolute inset-0 bg-gradient-to-br ${theme.bg.card} bg-opacity-90 
          flex items-center justify-center rounded-xl z-10 backdrop-blur-sm
        `}>
          <div className={`flex items-center space-x-2 ${theme.text.error}`}>
            <Trash2 className="h-5 w-5 animate-pulse" />
            <span className="font-medium">Deleting...</span>
          </div>
        </div>
      )}
      
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center space-x-2 mb-3">
            <span className="text-lg">{statusIcon}</span>
            <span className={`
              px-3 py-1 rounded-full text-xs font-medium border
              ${theme.status[currentStatus] || `${theme.text.muted} bg-gray-100 border-gray-300`}
            `}>
              {currentStatus}
            </span>
            <span className={`text-xs ${theme.text.muted}`}>
              {formatTimestamp(job.created_at)}
            </span>
          </div>
          
          <h3 className={`text-sm font-medium ${theme.text.primary} mb-3 leading-relaxed`}>
            {truncateText(job.prompt, 120)}
          </h3>
          
          <div className={`flex items-center space-x-4 text-xs ${theme.text.muted}`}>
            <span className="flex items-center space-x-1">
              <Monitor className="h-3 w-3" />
              <span>{job.settings?.width}×{job.settings?.height}</span>
            </span>
            <span className="flex items-center space-x-1">
              <Clock className="h-3 w-3" />
              <span>{job.settings?.duration}s</span>
            </span>
            <span className="flex items-center space-x-1">
              <Hash className="h-3 w-3" />
              <span>{job.job_id?.slice(-8)}</span>
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2 ml-4">
          {canDownload && (
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className={`
                p-2 rounded-lg transition-all duration-200
                ${isDark 
                  ? 'hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300' 
                  : 'hover:bg-emerald-100 text-emerald-600 hover:text-emerald-700'
                }
                ${isDownloading ? 'animate-pulse' : 'hover:scale-110'}
              `}
              title="Download video"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={isDeleting}
            className={`
              p-2 rounded-lg transition-all duration-200
              ${isDark 
                ? 'hover:bg-red-500/20 text-red-400 hover:text-red-300' 
                : 'hover:bg-red-100 text-red-500 hover:text-red-600'
              }
              ${isDeleting ? 'animate-pulse' : 'hover:scale-110'}
            `}
            title="Delete job"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
      
      {job.result && (
        <div className={`mt-4 pt-4 border-t ${theme.border.secondary}`}>
          <div className="flex items-center space-x-2 text-xs">
            <span className={`${theme.text.success} flex items-center gap-1`}>
              ✓ Video generated
            </span>
            <span className={`${theme.text.warning}`}>
              • Access via Azure AI Studio
            </span>
          </div>
        </div>
      )}
    </motion.div>
  );
}, (prevProps, nextProps) => {
  // Only re-render if these specific properties change
  return (
    prevProps.job.job_id === nextProps.job.job_id &&
    prevProps.job.status === nextProps.job.status &&
    prevProps.job.updated_at === nextProps.job.updated_at &&
    prevProps.isDownloading === nextProps.isDownloading &&
    prevProps.isDeleting === nextProps.isDeleting &&
    prevProps.job.prompt === nextProps.job.prompt &&
    JSON.stringify(prevProps.job.result) === JSON.stringify(nextProps.job.result) &&
    JSON.stringify(prevProps.job.settings) === JSON.stringify(nextProps.job.settings)
  );
});

JobCard.displayName = 'JobCard';

export default JobCard;
