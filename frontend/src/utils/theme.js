// Theme configuration for Azure Sora Studio
export const themes = {
  tokyo: {
    name: 'Tokyo Midnight',
    dark: {
      // Background gradients
      bg: {
        primary: 'from-gray-900 via-purple-900 to-violet-900',
        secondary: 'from-slate-900 to-slate-800',
        card: 'from-slate-800/50 to-slate-700/30',
        header: 'from-slate-900/95 to-purple-900/95',
        footer: 'from-slate-900 to-slate-800'
      },
      // Text colors
      text: {
        primary: 'text-white',
        secondary: 'text-slate-300',
        muted: 'text-slate-400',
        accent: 'text-cyan-400',
        warning: 'text-amber-400',
        success: 'text-emerald-400',
        error: 'text-red-400'
      },
      // Borders
      border: {
        primary: 'border-slate-700',
        secondary: 'border-slate-600',
        accent: 'border-cyan-500/30',
        glow: 'border-cyan-400/50'
      },
      // Buttons
      button: {
        primary: 'bg-gradient-to-r from-cyan-500 to-blue-500 hover:from-cyan-600 hover:to-blue-600 text-white shadow-lg shadow-cyan-500/25',
        secondary: 'bg-slate-700 hover:bg-slate-600 text-white border border-slate-600',
        danger: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white',
        ghost: 'text-slate-300 hover:text-white hover:bg-slate-700/50'
      },
      // Status colors
      status: {
        queued: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
        running: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30',
        completed: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
        failed: 'text-red-400 bg-red-500/10 border-red-500/30',
        succeeded: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30'
      },
      // Special effects
      effects: {
        glow: 'shadow-lg shadow-cyan-500/20',
        cardHover: 'hover:shadow-xl hover:shadow-cyan-500/10 hover:bg-slate-700/40',
        neon: 'drop-shadow-[0_0_2px_rgb(34,211,238)]'
      }
    },
    light: {
      // Background gradients
      bg: {
        primary: 'from-slate-50 via-blue-50 to-indigo-50',
        secondary: 'from-white to-slate-50',
        card: 'from-white/80 to-slate-50/50',
        header: 'from-white/95 to-blue-50/95',
        footer: 'from-white to-slate-50'
      },
      // Text colors
      text: {
        primary: 'text-slate-900',
        secondary: 'text-slate-700',
        muted: 'text-slate-500',
        accent: 'text-blue-600',
        warning: 'text-amber-600',
        success: 'text-emerald-600',
        error: 'text-red-600'
      },
      // Borders
      border: {
        primary: 'border-slate-200',
        secondary: 'border-slate-300',
        accent: 'border-blue-200',
        glow: 'border-blue-300'
      },
      // Buttons
      button: {
        primary: 'bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white shadow-lg shadow-blue-500/25',
        secondary: 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-300',
        danger: 'bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white',
        ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
      },
      // Status colors
      status: {
        queued: 'text-amber-700 bg-amber-100 border-amber-300',
        running: 'text-blue-700 bg-blue-100 border-blue-300',
        completed: 'text-emerald-700 bg-emerald-100 border-emerald-300',
        failed: 'text-red-700 bg-red-100 border-red-300',
        succeeded: 'text-emerald-700 bg-emerald-100 border-emerald-300'
      },
      // Special effects
      effects: {
        glow: 'shadow-lg shadow-blue-500/20',
        cardHover: 'hover:shadow-xl hover:shadow-blue-500/10 hover:bg-white',
        neon: 'drop-shadow-[0_0_2px_rgb(59,130,246)]'
      }
    }
  }
};

export const getTheme = (isDark = true) => {
  return themes.tokyo[isDark ? 'dark' : 'light'];
};

export default themes;
