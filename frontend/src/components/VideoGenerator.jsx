import React, { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Play, 
  Sparkles, 
  Clock, 
  Monitor,
  Wand2,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import { videoApi } from '../services/api';
import { useTheme } from '../contexts/ThemeContext';
import LoadingSpinner from './LoadingSpinner';

const VideoGenerator = ({ onJobCreated }) => {
  const { theme, isDark } = useTheme();
  const [formData, setFormData] = useState({
    prompt: '',
    height: '1080',
    width: '1080',
    n_seconds: '5',
    n_variants: '1'
  });
  
  const [presets, setPresets] = useState(null);
  const [loading, setLoading] = useState(false);
  const [apiStatus, setApiStatus] = useState({ connected: false, checking: true });
  const [presetsLoading, setPresetsLoading] = useState(true);
  const [presetsError, setPresetsError] = useState(null);

  // Debug effect to monitor preset state changes
  useEffect(() => {
    console.log('🔍 Presets state changed:', {
      presets: presets ? 'loaded' : 'null',
      presetsLoading,
      presetsError: presetsError || 'none',
      presetsExamplePromptsCount: presets?.example_prompts?.length || 0
    });
  }, [presets, presetsLoading, presetsError]);

  // Define loadPresets with useCallback to stabilize it for useEffect dependencies
  const loadPresets = useCallback(async (showToast = false) => {
    setPresetsLoading(true);
    setPresetsError(null);
    
    try {
      console.log('🔄 Loading presets...');
      const data = await videoApi.getPresets();
      
      // Validate the response structure
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid preset data received from server');
      }
      
      if (!data.example_prompts || !Array.isArray(data.example_prompts)) {
        console.warn('⚠️ No example prompts in preset data:', data);
      }
      
      setPresets(data);
      console.log('✅ Presets loaded successfully:', {
        resolutions: data.resolutions?.length || 0,
        durations: data.durations?.length || 0,
        variants: data.variants?.length || 0,
        example_prompts: data.example_prompts?.length || 0
      });
      
      if (showToast) {
        toast.success('Presets loaded successfully!');
      }
    } catch (error) {
      console.error('❌ Failed to load presets:', error);
      const errorMessage = error.response?.data?.detail || error.message || 'Failed to load presets';
      setPresetsError(errorMessage);
      
      if (showToast) {
        toast.error('Failed to load presets: ' + errorMessage);
      }
    } finally {
      setPresetsLoading(false);
    }
  }, []); // No dependencies needed since it only uses videoApi

  const checkApiConnection = useCallback(async () => {
    try {
      await videoApi.healthCheck();
      setApiStatus({ connected: true, checking: false });
      console.log('✅ Backend connection successful');
    } catch (error) {
      setApiStatus({ connected: false, checking: false });
      console.error('❌ Backend connection failed:', error);
    }
  }, []); // No dependencies needed

  useEffect(() => {
    // Always try to load presets when component mounts
    console.log('🎬 VideoGenerator mounted, loading presets...');
    loadPresets();
    checkApiConnection();
  }, [loadPresets, checkApiConnection]);

  // Add a visibility change listener to reload presets when coming back to the page
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && (!presets || presetsError)) {
        console.log('🔄 Page became visible, checking presets...');
        loadPresets();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [presets, presetsError, loadPresets]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handlePresetSelect = (preset) => {
    setFormData(prev => ({
      ...prev,
      width: preset.width,
      height: preset.height
    }));
  };

  const handleExamplePrompt = (prompt) => {
    setFormData(prev => ({
      ...prev,
      prompt
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.prompt.trim()) {
      toast.error('Please enter a video prompt');
      return;
    }

    setLoading(true);
    
    try {
      const response = await videoApi.generateVideo(formData);
      
      if (response.success) {
        toast.success('Video generation started!');
        
        // Add job to history
        const job = {
          job_id: response.job_id,
          prompt: formData.prompt,
          status: response.status,
          created_at: new Date().toISOString(),
          settings: {
            width: formData.width,
            height: formData.height,
            duration: formData.n_seconds,
            variants: formData.n_variants
          }
        };
        
        onJobCreated(job);
        
        // Reset form
        setFormData(prev => ({
          ...prev,
          prompt: ''
        }));
        
        // Force reload presets after successful video generation
        // This ensures presets are available for the next video generation
        console.log('🔄 Reloading presets after successful video generation...');
        setTimeout(() => {
          loadPresets();
        }, 100); // Small delay to ensure state updates are processed
        
      } else {
        toast.error(response.error || 'Failed to start video generation');
      }
    } catch (error) {
      toast.error(error.detail || 'An error occurred while generating video');
    } finally {
      setLoading(false);
    }
  };

  // Safety effect: if presets become null unexpectedly, try to reload them
  useEffect(() => {
    const shouldReloadPresets = !presetsLoading && !presets && !presetsError && apiStatus.connected;
    
    if (shouldReloadPresets) {
      console.log('🚨 Presets became null unexpectedly, attempting reload...');
      loadPresets();
    }
  }, [presets, presetsLoading, presetsError, apiStatus.connected, loadPresets]);

  if (presetsLoading && !presets) {
    return (
      <div className="flex justify-center py-12">
        <LoadingSpinner text="Loading presets..." />
      </div>
    );
  }

  if (presetsError && !presets) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="max-w-4xl mx-auto"
      >
        <div className={`card bg-gradient-to-br ${theme.bg.card} ${theme.border.primary} border backdrop-blur-sm text-center py-12`}>
          <div className={`mx-auto w-16 h-16 bg-gradient-to-r from-red-500/10 to-red-600/10 rounded-full flex items-center justify-center mb-4`}>
            <AlertCircle className={`h-8 w-8 ${theme.text.error}`} />
          </div>
          <h3 className={`text-lg font-medium ${theme.text.primary} mb-2`}>Failed to Load Presets</h3>
          <p className={`${theme.text.secondary} mb-4`}>
            {presetsError}
          </p>
          <button
            onClick={() => loadPresets(true)}
            disabled={presetsLoading}
            className={`${theme.button.primary} px-4 py-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50`}
          >
            {presetsLoading ? 'Retrying...' : 'Retry Loading Presets'}
          </button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="max-w-4xl mx-auto"
    >
      <div className={`card bg-gradient-to-br ${theme.bg.card} ${theme.border.primary} border backdrop-blur-sm`}>
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-3">
            <div className={`p-2 bg-gradient-to-r from-cyan-500/10 to-blue-500/10 rounded-lg ${theme.effects.glow}`}>
              <Wand2 className={`h-5 w-5 ${theme.text.accent}`} />
            </div>
            <h2 className={`text-2xl font-bold ${theme.text.primary}`}>Generate Video</h2>
          </div>
          
          {/* Refresh Presets Button */}
          <button
            onClick={() => loadPresets(true)}
            disabled={presetsLoading}
            className={`flex items-center space-x-2 px-3 py-2 text-sm ${theme.text.secondary} hover:${theme.text.primary} bg-gradient-to-br ${theme.bg.card} ${theme.border.primary} border backdrop-blur-sm rounded-lg transition-all duration-200 disabled:opacity-50`}
            title="Refresh presets"
          >
            <RefreshCw className={`h-4 w-4 ${presetsLoading ? 'animate-spin' : ''}`} />
            <span>{presetsLoading ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        </div>

        {/* API Connection Status */}
        <div className="mb-4">
          {apiStatus.checking ? (
            <div className={`flex items-center space-x-2 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 ${theme.text.warning} backdrop-blur-sm px-4 py-3 rounded-xl text-sm border border-amber-500/20 shadow-sm`}>
              <Clock className="h-4 w-4 animate-spin" />
              <span>Checking backend connection...</span>
            </div>
          ) : apiStatus.connected ? (
            <div className={`flex items-center space-x-2 bg-gradient-to-r from-emerald-500/10 to-green-500/10 ${theme.text.success} backdrop-blur-sm px-4 py-3 rounded-xl text-sm border border-emerald-500/20 shadow-sm`}>
              <div className="h-2 w-2 bg-emerald-500 rounded-full animate-pulse"></div>
              <span>Backend connected ({videoApi.baseURL})</span>
            </div>
          ) : (
            <div className={`flex items-center space-x-2 bg-gradient-to-r from-red-500/10 to-red-600/10 ${theme.text.error} backdrop-blur-sm px-4 py-3 rounded-xl text-sm border border-red-500/20 shadow-sm`}>
              <AlertCircle className="h-4 w-4" />
              <span>Cannot connect to backend ({videoApi.baseURL}). Check your connection.</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Prompt Section */}
          <div className="space-y-4">
            <label className={`block text-sm font-medium ${theme.text.primary}`}>
              Video Description
            </label>
            <textarea
              name="prompt"
              value={formData.prompt}
              onChange={handleInputChange}
              placeholder="Describe the video you want to generate..."
              rows={4}
              className="textarea-field"
              maxLength={1000}
            />
            <div className={`flex justify-between items-center text-xs ${theme.text.muted}`}>
              <span>{formData.prompt.length}/1000 characters</span>
              <button
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, prompt: '' }))}
                className={`${theme.text.accent} hover:${theme.text.primary} transition-colors duration-200`}
              >
                Clear
              </button>
            </div>
          </div>

          {/* Example Prompts */}
          {presets?.example_prompts?.length > 0 ? (
            <div className="space-y-3">
              <label className={`block text-sm font-medium ${theme.text.primary}`}>
                <Sparkles className="inline h-4 w-4 mr-1" />
                Example Prompts
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {presets.example_prompts.map((prompt, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => handleExamplePrompt(prompt)}
                    className={`text-left p-4 bg-gradient-to-br ${theme.bg.card} ${theme.border.primary} border backdrop-blur-sm rounded-xl text-sm ${theme.text.secondary} hover:${theme.text.primary} ${theme.effects.cardHover} transition-all duration-300 shadow-sm hover:shadow-md`}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className={`p-4 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 ${theme.text.warning} backdrop-blur-sm rounded-xl text-sm border border-amber-500/20`}>
              <div className="flex items-center space-x-2">
                <AlertCircle className="h-4 w-4" />
                <span>Example prompts not available</span>
                <button
                  onClick={() => loadPresets(true)}
                  className={`ml-auto text-xs ${theme.text.accent} hover:${theme.text.primary} transition-colors duration-200`}
                >
                  Reload
                </button>
              </div>
            </div>
          )}

          {/* Quick Settings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Resolution Presets */}
            <div className="space-y-3">
              <label className={`block text-sm font-medium ${theme.text.primary}`}>
                <Monitor className="inline h-4 w-4 mr-1" />
                Resolution
              </label>
              <div className="space-y-2">
                {presets?.resolutions?.length > 0 ? (
                  presets.resolutions.map((preset, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => handlePresetSelect(preset)}
                      className={`w-full text-left p-3 rounded-xl text-sm transition-all duration-300 backdrop-blur-sm border shadow-sm hover:shadow-md ${
                        formData.width === preset.width && formData.height === preset.height
                          ? `bg-gradient-to-r from-cyan-500/10 to-blue-500/10 ${theme.text.accent} border-cyan-500/30 ${theme.effects.glow}`
                          : `bg-gradient-to-br ${theme.bg.card} ${theme.text.secondary} hover:${theme.text.primary} ${theme.border.primary} ${theme.effects.cardHover}`
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))
                ) : (
                  <div className={`p-3 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 ${theme.text.warning} backdrop-blur-sm rounded-xl text-xs border border-amber-500/20`}>
                    Resolution presets unavailable
                  </div>
                )}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-3">
              <label className={`block text-sm font-medium ${theme.text.primary}`}>
                <Clock className="inline h-4 w-4 mr-1" />
                Duration
              </label>
              <div className="space-y-2">
                {presets?.durations?.length > 0 ? (
                  presets.durations.map((duration, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, n_seconds: duration.value }))}
                      className={`w-full text-left p-3 rounded-xl text-sm transition-all duration-300 backdrop-blur-sm border shadow-sm hover:shadow-md ${
                        formData.n_seconds === duration.value
                          ? `bg-gradient-to-r from-cyan-500/10 to-blue-500/10 ${theme.text.accent} border-cyan-500/30 ${theme.effects.glow}`
                          : `bg-gradient-to-br ${theme.bg.card} ${theme.text.secondary} hover:${theme.text.primary} ${theme.border.primary} ${theme.effects.cardHover}`
                      }`}
                    >
                      {duration.label}
                    </button>
                  ))
                ) : (
                  <div className={`p-3 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 ${theme.text.warning} backdrop-blur-sm rounded-xl text-xs border border-amber-500/20`}>
                    Duration presets unavailable
                  </div>
                )}
              </div>
            </div>

            {/* Variants */}
            <div className="space-y-3">
              <label className={`block text-sm font-medium ${theme.text.primary}`}>
                <RefreshCw className="inline h-4 w-4 mr-1" />
                Variants
              </label>
              <div className="space-y-2">
                {presets?.variants?.length > 0 ? (
                  presets.variants.map((variant, index) => (
                    <button
                      key={index}
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, n_variants: variant.value }))}
                      className={`w-full text-left p-3 rounded-xl text-sm transition-all duration-300 backdrop-blur-sm border shadow-sm hover:shadow-md ${
                        formData.n_variants === variant.value
                          ? `bg-gradient-to-r from-cyan-500/10 to-blue-500/10 ${theme.text.accent} border-cyan-500/30 ${theme.effects.glow}`
                          : `bg-gradient-to-br ${theme.bg.card} ${theme.text.secondary} hover:${theme.text.primary} ${theme.border.primary} ${theme.effects.cardHover}`
                      }`}
                    >
                      {variant.label}
                    </button>
                  ))
                ) : (
                  <div className={`p-3 bg-gradient-to-r from-amber-500/10 to-yellow-500/10 ${theme.text.warning} backdrop-blur-sm rounded-xl text-xs border border-amber-500/20`}>
                    Variant presets unavailable
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="pt-6">
            <button
              type="submit"
              disabled={loading || !formData.prompt.trim()}
              className={`w-full p-4 rounded-xl text-lg transition-all duration-300 backdrop-blur-sm border shadow-sm hover:shadow-md flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                loading || !formData.prompt.trim()
                  ? `bg-gradient-to-br ${theme.bg.card} ${theme.text.secondary} ${theme.border.primary}`
                  : `bg-gradient-to-r from-cyan-500/10 to-blue-500/10 ${theme.text.accent} border-cyan-500/50 ${theme.effects.glow} ${theme.effects.cardHover}`
              }`}
            >
              {loading ? (
                <LoadingSpinner size="small" color="currentColor" text="" />
              ) : (
                <Play className="h-5 w-5" />
              )}
              <span className="font-medium">
                {loading ? 'Generating Video...' : 'Generate Video'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  );
};

export default VideoGenerator;
