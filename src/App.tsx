import { useState, FormEvent, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, AlertTriangle, Leaf, ShieldCheck, Utensils, ArrowRight, Loader2, RefreshCcw, Info, Sparkles, Share2, Bookmark, CheckCircle2, Trash2, Play, X } from 'lucide-react';
import { analyzeSymptom, HealthResult, AIAnalysisError } from './services/geminiService';

type Tab = 'remedy' | 'prevention' | 'diet' | 'video';

interface ErrorState {
  message: string;
  code?: string;
}

const containerVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.3,
      staggerChildren: 0.05
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 }
};

export default function App() {
  const [symptom, setSymptom] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HealthResult | null>(null);
  const [error, setError] = useState<ErrorState | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>('remedy');
  const [imageLoading, setImageLoading] = useState(true);
  const [savedResults, setSavedResults] = useState<HealthResult[]>([]);
  const [showSaved, setShowSaved] = useState(false);
  const [copyFeedback, setCopyFeedback] = useState(false);
  const [savedSearch, setSavedSearch] = useState('');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  // Load saved results and recent searches from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('natural_health_saved');
    if (saved) {
      try {
        setSavedResults(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse saved results', e);
      }
    }

    const recent = localStorage.getItem('natural_health_recent');
    if (recent) {
      try {
        setRecentSearches(JSON.parse(recent));
      } catch (e) {
        console.error('Failed to parse recent searches', e);
      }
    }
  }, []);

  // Save to localStorage whenever savedResults or recentSearches changes
  useEffect(() => {
    localStorage.setItem('natural_health_saved', JSON.stringify(savedResults));
  }, [savedResults]);

  useEffect(() => {
    localStorage.setItem('natural_health_recent', JSON.stringify(recentSearches));
  }, [recentSearches]);

  // Reset image loading when tab or result changes
  useEffect(() => {
    setImageLoading(true);
  }, [activeTab, result]);

  const handleSave = () => {
    if (!result) return;
    const isAlreadySaved = savedResults.some(r => r.disease === result.disease);
    if (isAlreadySaved) {
      setSavedResults(savedResults.filter(r => r.disease !== result.disease));
    } else {
      setSavedResults([result, ...savedResults]);
    }
  };

  const handleShare = async () => {
    if (!result) return;
    const shareData = {
      title: `Natural Remedy for ${result.disease}`,
      text: `Check out this natural remedy for ${result.disease}: ${result.remedy}`,
      url: window.location.href,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (e) {
        console.error('Error sharing', e);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(`${shareData.title}\n\n${shareData.text}\n\nShared via NaturalHealth AI`);
        setCopyFeedback(true);
        setTimeout(() => setCopyFeedback(false), 2000);
      } catch (e) {
        console.error('Failed to copy', e);
      }
    }
  };

  const filteredSaved = savedResults.filter(r => 
    r.disease.toLowerCase().includes(savedSearch.toLowerCase()) ||
    r.description.toLowerCase().includes(savedSearch.toLowerCase())
  );

  const handleSearch = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!symptom.trim()) return;

    setLoading(true);
    setResult(null);
    setError(null);
    setImageLoading(true);

    try {
      const data = await analyzeSymptom(symptom);
      setResult(data);
      setActiveTab('remedy');
      
      // Add to recent searches
      setRecentSearches(prev => {
        const filtered = prev.filter(s => s.toLowerCase() !== symptom.toLowerCase());
        return [symptom, ...filtered].slice(0, 5);
      });
    } catch (err) {
      console.error('Failed to analyze symptom:', err);
      if (err instanceof AIAnalysisError) {
        setError({ message: err.message, code: err.code });
      } else {
        setError({ message: 'An unexpected error occurred. Please try again later.' });
      }
    } finally {
      setLoading(false);
    }
  };

  const troubleshootingSteps = [
    "Check your internet connection.",
    "Try a more specific symptom (e.g., 'dry cough' instead of 'cough').",
    "Ensure you haven't entered any sensitive or prohibited terms.",
    "Wait a moment and try again."
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-brand-olive text-white p-10 rounded-b-[50px] shadow-2xl relative overflow-hidden">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-20 -right-20 p-4 opacity-10"
        >
          <Leaf size={240} />
        </motion.div>
        <div className="max-w-4xl mx-auto relative z-10 text-center">
          <div className="flex justify-between items-start mb-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="p-3 bg-white/10 rounded-2xl backdrop-blur-md"
            >
              <Sparkles className="text-brand-cream" size={32} />
            </motion.div>
            <button 
              onClick={() => setShowSaved(!showSaved)}
              className="p-3 bg-white/10 rounded-2xl backdrop-blur-md text-brand-cream hover:bg-white/20 transition-all flex items-center gap-2 font-bold text-sm cursor-pointer"
            >
              <Bookmark size={20} fill={savedResults.length > 0 ? "currentColor" : "none"} />
              <span>Saved ({savedResults.length})</span>
            </button>
          </div>
          <h1 className="text-5xl font-bold serif tracking-tight text-brand-cream">NaturalHealth AI</h1>
          <p className="text-brand-cream/80 mt-3 font-medium text-lg">Your Vibrant Path to Natural Wellness</p>
        </div>
      </header>

      <main className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-12 -mt-12 relative z-20">
        {/* Search Bar */}
        <section className="space-y-6">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1 group">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-brand-olive/40 group-focus-within:text-brand-olive transition-colors" size={24} />
              <input
                type="text"
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="How are you feeling today?"
                className="w-full p-6 pl-16 rounded-[40px] bg-white border-none shadow-2xl focus:ring-8 focus:ring-brand-olive/10 outline-none transition-all text-xl"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-brand-olive text-white px-12 py-6 sm:py-0 rounded-[40px] shadow-2xl font-bold text-lg hover:scale-105 active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-3 cursor-pointer"
            >
              {loading ? <Loader2 className="animate-spin" size={28} /> : (
                <>
                  <Sparkles size={24} />
                  <span>Analyze</span>
                </>
              )}
            </button>
          </form>

          {/* Recent Searches */}
          <AnimatePresence>
            {recentSearches.length > 0 && !result && !loading && !error && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex flex-wrap justify-center gap-2"
              >
                <span className="text-brand-olive/40 text-xs font-bold uppercase tracking-widest py-2 px-3 flex items-center gap-2">
                  <RefreshCcw size={12} /> Recent:
                </span>
                {recentSearches.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setSymptom(s);
                      // Trigger search
                      const fakeEvent = { preventDefault: () => {} } as FormEvent;
                      handleSearch(fakeEvent);
                    }}
                    className="px-4 py-2 rounded-full bg-brand-olive/5 hover:bg-brand-olive/10 text-brand-olive text-xs font-bold transition-all cursor-pointer border border-brand-olive/10"
                  >
                    {s}
                  </button>
                ))}
                <button 
                  onClick={() => setRecentSearches([])}
                  className="p-2 text-brand-olive/30 hover:text-red-400 transition-colors cursor-pointer"
                  title="Clear History"
                >
                  <Trash2 size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Search Suggestions */}
          {!result && !loading && !error && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-wrap justify-center gap-3"
            >
              {['Sore Throat', 'Insomnia', 'Bloating', 'Headache', 'Anxiety', 'Joint Pain', 'Fatigue'].map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setSymptom(s);
                    setTimeout(() => handleSearch(), 0);
                  }}
                  className="px-5 py-2.5 bg-white/50 border border-brand-olive/10 rounded-full text-brand-olive shadow-sm hover:bg-white hover:shadow-md hover:-translate-y-0.5 transition-all flex items-center gap-2 group cursor-pointer text-sm font-semibold"
                >
                  <Leaf size={14} className="text-brand-olive/30 group-hover:text-brand-olive transition-colors" />
                  <span>{s}</span>
                </button>
              ))}
            </motion.div>
          )}
        </section>

        {/* Saved Results Overlay */}
        <AnimatePresence>
          {showSaved && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white p-8 rounded-[40px] shadow-2xl border border-brand-olive/10 space-y-6 overflow-hidden relative z-50"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-bold text-brand-olive serif flex items-center gap-3">
                  <Bookmark size={24} className="text-brand-olive" />
                  Your Saved Remedies
                </h3>
                <button 
                  onClick={() => setShowSaved(false)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
                >
                  <X size={20} className="text-gray-400" />
                </button>
              </div>

              {/* Search within Saved */}
              {savedResults.length > 0 && (
                <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-olive/30" size={16} />
                  <input 
                    type="text"
                    placeholder="Search your saved remedies..."
                    value={savedSearch}
                    onChange={(e) => setSavedSearch(e.target.value)}
                    className="w-full p-3 pl-10 rounded-2xl bg-brand-cream/30 border border-brand-olive/5 outline-none focus:ring-2 focus:ring-brand-olive/20 text-sm"
                  />
                </div>
              )}
              
              {savedResults.length === 0 ? (
                <div className="py-12 text-center text-gray-400 italic">
                  No remedies saved yet. Start exploring!
                </div>
              ) : filteredSaved.length === 0 ? (
                <div className="py-12 text-center text-gray-400 italic">
                  No matches found for "{savedSearch}"
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {filteredSaved.map((saved, idx) => (
                    <motion.div 
                      key={idx}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="p-5 bg-brand-cream rounded-3xl border border-brand-olive/5 relative group"
                    >
                      <button 
                        onClick={() => setSavedResults(savedResults.filter(r => r.disease !== saved.disease))}
                        className="absolute top-4 right-4 p-2 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-50 rounded-xl cursor-pointer"
                      >
                        <Trash2 size={16} />
                      </button>
                      <h4 className="font-bold text-brand-olive mb-1 pr-8">{saved.disease}</h4>
                      <p className="text-xs text-gray-500 line-clamp-2 mb-3">{saved.description}</p>
                      <button 
                        onClick={() => {
                          setResult(saved);
                          setShowSaved(false);
                          setActiveTab('remedy');
                        }}
                        className="text-xs font-bold text-brand-olive flex items-center gap-1 hover:underline cursor-pointer"
                      >
                        View Details <ArrowRight size={12} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error State */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-10 rounded-[40px] shadow-2xl border-2 border-red-100 space-y-8"
            >
              <div className="flex items-center gap-5 text-red-600">
                <div className="p-4 bg-red-50 rounded-[24px]">
                  <AlertTriangle size={32} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold serif">Analysis Interrupted</h3>
                  <p className="text-gray-500">{error.message}</p>
                </div>
              </div>

              <div className="bg-gray-50 p-8 rounded-[32px] space-y-5">
                <h4 className="font-bold text-gray-700 flex items-center gap-3 text-sm uppercase tracking-widest">
                  <Info size={18} />
                  Troubleshooting Steps
                </h4>
                <ul className="space-y-4">
                  {troubleshootingSteps.map((step, i) => (
                    <motion.li 
                      key={i} 
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-start gap-4 text-gray-600"
                    >
                      <div className="mt-2 w-2 h-2 rounded-full bg-red-200 shrink-0" />
                      <span>{step}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handleSearch()}
                className="w-full py-5 bg-brand-olive text-white rounded-[32px] font-bold shadow-xl hover:opacity-90 hover:scale-[1.02] transition-all flex items-center justify-center gap-3 cursor-pointer"
              >
                <RefreshCcw size={24} />
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {result ? (
            <motion.div
              key="results"
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="bg-white p-10 rounded-[50px] shadow-2xl border border-brand-olive/5 space-y-8 will-change-transform"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-3">
                  <motion.span variants={itemVariants} className="px-4 py-1.5 bg-brand-olive/10 text-brand-olive rounded-full text-xs font-bold uppercase tracking-widest">
                    Analysis Complete
                  </motion.span>
                  <motion.h2 variants={itemVariants} className="text-4xl font-bold text-brand-olive serif leading-tight">{result.disease}</motion.h2>
                  <motion.p variants={itemVariants} className="text-gray-500 italic text-lg leading-relaxed">{result.description}</motion.p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button 
                    onClick={handleSave}
                    className={`p-4 rounded-2xl shadow-lg transition-all flex items-center gap-2 font-bold text-sm cursor-pointer ${
                      savedResults.some(r => r.disease === result.disease)
                        ? 'bg-brand-olive text-white'
                        : 'bg-white text-brand-olive border border-brand-olive/10 hover:bg-brand-cream'
                    }`}
                    title="Save Remedy"
                  >
                    <Bookmark size={20} fill={savedResults.some(r => r.disease === result.disease) ? "currentColor" : "none"} />
                    <span className="hidden sm:inline">{savedResults.some(r => r.disease === result.disease) ? 'Saved' : 'Save'}</span>
                  </button>
                  <button 
                    onClick={handleShare}
                    className="p-4 bg-white text-brand-olive border border-brand-olive/10 rounded-2xl shadow-lg hover:bg-brand-cream transition-all flex items-center gap-2 font-bold text-sm cursor-pointer relative"
                    title="Share Result"
                  >
                    <Share2 size={20} />
                    <span className="hidden sm:inline">Share</span>
                    <AnimatePresence>
                      {copyFeedback && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="absolute -top-12 left-1/2 -translate-x-1/2 bg-brand-ink text-white px-3 py-1.5 rounded-lg text-[10px] whitespace-nowrap flex items-center gap-1"
                        >
                          <CheckCircle2 size={12} className="text-green-400" />
                          Copied to Clipboard
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </div>

              {/* Navigation Tabs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 bg-brand-cream rounded-[32px] shadow-inner">
                {(['remedy', 'prevention', 'diet', 'video'] as Tab[]).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setActiveTab(tab);
                    }}
                    className={`py-4 px-2 rounded-[24px] font-bold text-sm transition-all flex flex-col sm:flex-row items-center justify-center gap-2 cursor-pointer ${
                      activeTab === tab
                        ? 'bg-white text-brand-olive shadow-lg scale-100'
                        : 'text-brand-olive/50 hover:text-brand-olive hover:bg-white/40 scale-95'
                    }`}
                  >
                    {tab === 'remedy' && <Leaf size={20} />}
                    {tab === 'prevention' && <ShieldCheck size={20} />}
                    {tab === 'diet' && <Utensils size={20} />}
                    {tab === 'video' && <Play size={20} />}
                    <span className="capitalize">
                      {tab === 'diet' ? 'Diet' : tab === 'video' ? 'Motion' : tab}
                    </span>
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="min-h-[300px] space-y-6"
              >
                {activeTab === 'remedy' && (
                  <div className="space-y-6">
                    <div className="aspect-video rounded-[32px] overflow-hidden shadow-lg bg-brand-cream relative">
                      {imageLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-brand-cream animate-pulse">
                          <Loader2 className="animate-spin text-brand-olive/20" size={40} />
                        </div>
                      )}
                      <img 
                        src={`https://image.pollinations.ai/prompt/${encodeURIComponent(result.remedyImagePrompt)}?width=800&height=450&nologo=true&seed=${result.disease.length}`} 
                        alt="Natural Remedies" 
                        className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                        referrerPolicy="no-referrer"
                        onLoad={() => setImageLoading(false)}
                      />
                    </div>
                    <div className="bg-green-50/50 p-8 rounded-[40px] border-2 border-green-100 space-y-4">
                      <h4 className="text-xl font-bold text-brand-olive flex items-center gap-3 serif">
                        <Leaf size={24} className="text-green-600" />
                        Healing Wisdom
                      </h4>
                      <p className="text-gray-700 text-lg leading-relaxed">{result.remedy}</p>
                    </div>
                  </div>
                )}

                {activeTab === 'prevention' && (
                  <div className="space-y-6">
                    <div className="aspect-video rounded-[32px] overflow-hidden shadow-lg bg-brand-cream relative">
                      {imageLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-brand-cream animate-pulse">
                          <Loader2 className="animate-spin text-brand-olive/20" size={40} />
                        </div>
                      )}
                      <img 
                        src={`https://image.pollinations.ai/prompt/${encodeURIComponent(result.preventionImagePrompt)}?width=800&height=450&nologo=true&seed=${result.disease.length + 1}`} 
                        alt="Prevention" 
                        className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                        referrerPolicy="no-referrer"
                        onLoad={() => setImageLoading(false)}
                      />
                    </div>
                    <div className="bg-blue-50/50 p-8 rounded-[40px] border-2 border-blue-100 space-y-6">
                      <h4 className="text-xl font-bold text-blue-900 flex items-center gap-3 serif">
                        <ShieldCheck size={24} className="text-blue-600" />
                        Protective Steps
                      </h4>
                      <ul className="space-y-4">
                        {result.prevention.map((item, i) => (
                          <motion.li 
                            key={i} 
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: i * 0.1 }}
                            className="flex items-start gap-4 text-gray-700 text-lg"
                          >
                            <div className="mt-2 w-2.5 h-2.5 rounded-full bg-blue-400 shadow-sm shrink-0" />
                            <span>{item}</span>
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {activeTab === 'diet' && (
                  <div className="space-y-6">
                    <div className="aspect-video rounded-[32px] overflow-hidden shadow-lg bg-brand-cream relative">
                      {imageLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-brand-cream animate-pulse">
                          <Loader2 className="animate-spin text-brand-olive/20" size={40} />
                        </div>
                      )}
                      <img 
                        src={`https://image.pollinations.ai/prompt/${encodeURIComponent(result.dietImagePrompt)}?width=800&height=450&nologo=true&seed=${result.disease.length + 2}`} 
                        alt="Healthy Recipe" 
                        className={`w-full h-full object-cover transition-opacity duration-500 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                        referrerPolicy="no-referrer"
                        onLoad={() => setImageLoading(false)}
                      />
                    </div>
                    <div className="bg-orange-50/50 p-8 rounded-[40px] border-2 border-orange-100 space-y-6">
                      <h4 className="text-xl font-bold text-orange-900 flex items-center gap-3 serif">
                        <Utensils size={24} className="text-orange-600" />
                        {result.recipe.name}
                      </h4>
                      <div className="space-y-4">
                        <p className="text-xs font-black text-orange-800 uppercase tracking-[0.2em]">Preparation Guide</p>
                        <p className="text-gray-700 text-lg leading-relaxed whitespace-pre-line bg-white/50 p-6 rounded-3xl border border-orange-200/50 italic">
                          "{result.recipe.instructions}"
                        </p>
                      </div>
                    </div>
                  </div>
                )}
                {activeTab === 'video' && (
                  <div className="space-y-6">
                    <div className="aspect-video rounded-[32px] overflow-hidden shadow-lg bg-brand-ink relative">
                      {imageLoading && (
                        <div className="absolute inset-0 flex items-center justify-center bg-brand-ink animate-pulse">
                          <Loader2 className="animate-spin text-brand-cream/20" size={40} />
                        </div>
                      )}
                      <motion.div
                        animate={{
                          scale: [1, 1.05, 1],
                          x: [0, -5, 0],
                          y: [0, -3, 0],
                        }}
                        transition={{
                          duration: 20,
                          repeat: Infinity,
                          ease: "linear"
                        }}
                        className="w-full h-full"
                      >
                        <img 
                          src={`https://pollinations.ai/p/${encodeURIComponent(result.videoPrompt)}?width=1280&height=720&nologo=true&seed=${result.disease.length + 3}`} 
                          alt="Healing Motion" 
                          className={`w-full h-full object-cover transition-opacity duration-1000 ${imageLoading ? 'opacity-0' : 'opacity-100'}`}
                          referrerPolicy="no-referrer"
                          onLoad={() => setImageLoading(false)}
                        />
                      </motion.div>
                      {!imageLoading && (
                        <div className="absolute bottom-6 left-6 bg-brand-ink/40 backdrop-blur-xl px-5 py-2.5 rounded-full border border-white/20 flex items-center gap-3">
                          <div className="w-2.5 h-2.5 bg-brand-cream rounded-full animate-pulse shadow-[0_0_10px_rgba(255,255,255,0.5)]" />
                          <span className="text-[10px] font-black text-brand-cream uppercase tracking-[0.2em]">Cinematic Motion Guide</span>
                        </div>
                      )}
                    </div>
                    <div className="bg-brand-ink p-10 rounded-[40px] text-brand-cream space-y-6 shadow-2xl border border-white/5">
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-brand-olive/20 rounded-2xl">
                          <Play size={24} className="text-brand-olive" />
                        </div>
                        <h4 className="text-2xl font-bold serif">Visual Meditation</h4>
                      </div>
                      <p className="text-brand-cream/60 text-xl leading-relaxed italic font-light">
                        "Focus on the gentle movement in the scene above. Let your breath sync with the subtle shifts in light and texture to activate your parasympathetic nervous system."
                      </p>
                    </div>
                  </div>
                )}
              </motion.div>
            </motion.div>
          ) : !error && !loading && (
            <motion.div
              key="placeholder"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="mt-12 text-center space-y-8"
            >
              <motion.div 
                animate={{ 
                  y: [0, -15, 0],
                  rotate: [0, 5, -5, 0]
                }}
                transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                className="inline-flex p-12 bg-white rounded-full shadow-2xl text-brand-olive/10 border border-brand-olive/5"
              >
                <Leaf size={100} />
              </motion.div>
              <div className="space-y-4">
                <h3 className="text-3xl font-bold text-brand-olive serif">Nature's Wisdom Awaits</h3>
                <p className="text-brand-olive/60 font-medium text-lg max-w-md mx-auto">Enter your symptoms above and let our AI guide you to natural, holistic healing.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Disclaimer Footer */}
      <footer className="bg-white border-t border-brand-olive/10 p-10 text-[11px] text-gray-400 text-center space-y-6">
        <div className="flex justify-center gap-8 opacity-30">
          <Leaf size={24} />
          <ShieldCheck size={24} />
          <Utensils size={24} />
        </div>
        <div className="space-y-3">
          <p className="font-black uppercase tracking-[0.3em] text-brand-olive/40">Medical Disclaimer</p>
          <p className="max-w-lg mx-auto leading-relaxed italic">
            This application is for informational purposes only and is NOT a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.
          </p>
        </div>
      </footer>
    </div>
  );
}




