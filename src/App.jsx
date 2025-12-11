import React, { useState, useEffect } from 'react';
import HistoryView from './components/HistoryView';
import StatsView from './components/StatsView';
import { Settings, List, PenTool, TrendingUp, Bird, Save, Calendar, StickyNote, Camera, X } from 'lucide-react';
import { submitFeedingLog } from './services/api';
import { compressImage } from './utils/imageUtils';

const App = () => {
    const [configUrl, setConfigUrl] = useState('');
    const [showConfig, setShowConfig] = useState(false);
    const [activeTab, setActiveTab] = useState('log'); // 'log' | 'history' | 'stats'

    // Form State (kept here for now for simplicity, though LogForm component exists, 
    // the logic is currently inside App.jsx based on previous state. 
    // To minimize risk, I will keep the logic here as it was working, 
    // effectively ignoring LogForm import for now unless I refactor fully.)
    // Wait, the previous file had the form INLINE. I should keep it INLINE to minimize regressions.

    const [date, setDate] = useState('');
    const [peanuts, setPeanuts] = useState(1);
    const [notes, setNotes] = useState('');
    const [beforeImage, setBeforeImage] = useState(null);
    const [afterImage, setAfterImage] = useState(null);
    const [status, setStatus] = useState({ type: '', message: '' });
    const [loading, setLoading] = useState(false);

    const handleImageSelect = async (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const compressed = await compressImage(file);
            if (type === 'before') setBeforeImage(compressed);
            else setAfterImage(compressed);
        } catch (error) {
            console.error("Image processing failed", error);
            setStatus({ type: 'error', message: 'Failed to process image' });
        }
    };

    const removeImage = (type) => {
        if (type === 'before') setBeforeImage(null);
        else setAfterImage(null);
    };

    useEffect(() => {
        // Initialize date
        const now = new Date();
        now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
        setDate(now.toISOString().slice(0, 16));

        // Load config
        const savedUrl = localStorage.getItem('BIRD_FEEDER_GAS_URL');
        if (savedUrl) {
            setConfigUrl(savedUrl);
        } else {
            setShowConfig(true);
        }
    }, []);

    const handleSaveConfig = () => {
        if (!configUrl.trim()) return;
        localStorage.setItem('BIRD_FEEDER_GAS_URL', configUrl.trim());
        setShowConfig(false);
        setStatus({ type: 'success', message: 'Configuration saved!' });
        setTimeout(() => setStatus({ type: '', message: '' }), 3000);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setStatus({ type: '', message: '' });

        if (!configUrl) {
            setStatus({ type: 'error', message: 'Please configure the App Script URL first.' });
            setShowConfig(true);
            setLoading(false);
            return;
        }

        try {
            await submitFeedingLog(configUrl, {
                date,
                peanuts,
                notes,
                beforeImage,
                afterImage
            });
            setStatus({ type: 'success', message: 'Leg saved successfully!' });
            setNotes(''); // Clear notes
            setBeforeImage(null);
            setAfterImage(null);
        } catch (error) {
            setStatus({ type: 'error', message: 'Failed to save. Check URL or internet.' });
        } finally {
            setLoading(false);
        }
    };

    if (showConfig) {
        return (
            <div className="min-h-screen bg-ios-bg p-6 flex flex-col items-center justify-center">
                <div className="card w-full max-w-sm space-y-6">
                    <div className="text-center space-y-2">
                        <div className="w-12 h-12 bg-ios-blue text-white rounded-xl flex items-center justify-center mx-auto shadow-lg">
                            <Settings size={24} />
                        </div>
                        <h1 className="text-xl font-bold">Setup</h1>
                        <p className="text-gray-500 text-sm">Paste your Google Web App URL below to connect your sheet.</p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs font-semibold uppercase text-gray-400 ml-1">Web App URL</label>
                        <input
                            type="url"
                            value={configUrl}
                            onChange={(e) => setConfigUrl(e.target.value)}
                            placeholder="https://script.google.com/..."
                            className="input-field"
                        />
                    </div>

                    <button onClick={handleSaveConfig} className="btn-primary">
                        Save Configuration
                    </button>

                    {status.message && (
                        <p className={`text-center text-sm ${status.type === 'error' ? 'text-red-500' : 'text-green-500'}`}>
                            {status.message}
                        </p>
                    )}
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-ios-bg">
            {/* Header */}
            <header className="ios-glass sticky top-0 z-10 px-4 py-3 flex justify-between items-center">
                <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-ios-blue text-white rounded-lg flex items-center justify-center shadow-md">
                        <Bird size={20} />
                    </div>
                    <span className="font-bold text-lg tracking-tight">BirdLog</span>
                </div>
                <button
                    onClick={() => setShowConfig(true)}
                    className="p-2 text-ios-blue hover:bg-gray-100 rounded-full transition-colors"
                >
                    <Settings size={20} />
                </button>
            </header>

            {/* Main Content */}
            <main className="p-4 max-w-md mx-auto space-y-6 animate-fade-in pb-24">

                {activeTab === 'log' ? (
                    <>
                        {/* Date Input */}
                        <div className="space-y-2">
                            <label className="flex items-center text-gray-500 text-sm font-medium ml-1">
                                <Calendar size={14} className="mr-1.5" />
                                Date & Time
                            </label>
                            <input
                                type="datetime-local"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="input-field"
                            />
                        </div>

                        {/* Peanut Counter */}
                        <div className="card space-y-4">
                            <label className="flex items-center text-gray-500 text-sm font-medium">
                                Refill Amount (Tins)
                            </label>
                            <div className="flex items-center justify-between px-2">
                                <button
                                    onClick={() => setPeanuts(Math.max(0, peanuts - 0.5))}
                                    className="w-12 h-12 rounded-full bg-gray-100 text-ios-blue text-2xl font-medium flex items-center justify-center active:bg-gray-200 transition-colors"
                                >
                                    -
                                </button>
                                <span className="text-4xl font-bold w-20 text-center">{peanuts}</span>
                                <button
                                    onClick={() => setPeanuts(peanuts + 0.5)}
                                    className="w-12 h-12 rounded-full bg-gray-100 text-ios-blue text-2xl font-medium flex items-center justify-center active:bg-gray-200 transition-colors"
                                >
                                    +
                                </button>
                            </div>
                            <div className="text-center text-xs text-gray-400">0.5 tin increments</div>
                        </div>

                        {/* Image Uploads */}
                        <div className="grid grid-cols-2 gap-4">
                            {/* Before Image */}
                            <div className="space-y-2">
                                <label className="flex items-center text-gray-500 text-sm font-medium ml-1">
                                    Before
                                </label>
                                <div className="relative aspect-square bg-white rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden hover:bg-gray-50 transition-colors">
                                    {beforeImage ? (
                                        <>
                                            <img src={beforeImage} alt="Before" className="w-full h-full object-cover" />
                                            <button
                                                onClick={() => removeImage('before')}
                                                className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full backdrop-blur-sm"
                                            >
                                                <X size={14} />
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <Camera size={24} className="text-gray-400 mb-2" />
                                            <span className="text-xs text-gray-400">Add Photo</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => handleImageSelect(e, 'before')}
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                            />
                                        </>
                                    )}
                                </div>
                            </div>

                            {/* After Image */}
                            <div className="space-y-2">
                                <label className="flex items-center text-gray-500 text-sm font-medium ml-1">
                                    After
                                </label>
                                <div className="relative aspect-square bg-white rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden hover:bg-gray-50 transition-colors">
                                    {afterImage ? (
                                        <>
                                            <img src={afterImage} alt="After" className="w-full h-full object-cover" />
                                            <button
                                                onClick={() => removeImage('after')}
                                                className="absolute top-2 right-2 p-1 bg-black/50 text-white rounded-full backdrop-blur-sm"
                                            >
                                                <X size={14} />
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <Camera size={24} className="text-gray-400 mb-2" />
                                            <span className="text-xs text-gray-400">Add Photo</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={(e) => handleImageSelect(e, 'after')}
                                                className="absolute inset-0 opacity-0 cursor-pointer"
                                            />
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Notes */}
                        <div className="space-y-2">
                            <label className="flex items-center text-gray-500 text-sm font-medium ml-1">
                                <StickyNote size={14} className="mr-1.5" />
                                Notes (Optional)
                            </label>
                            <textarea
                                rows={3}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Review of the visit..."
                                className="input-field resize-none"
                            />
                        </div>

                        {/* Submit Button */}
                        <button
                            onClick={handleSubmit}
                            disabled={loading}
                            className="btn-primary flex items-center justify-center space-x-2"
                        >
                            {loading ? (
                                <span>Saving...</span>
                            ) : (
                                <>
                                    <Save size={18} />
                                    <span>Log Visit</span>
                                </>
                            )}
                        </button>

                        {status.message && (
                            <div className={`text-center p-3 rounded-xl text-sm font-medium animate-fade-in ${status.type === 'error' ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-700'
                                }`}>
                                {status.message}
                            </div>
                        )}
                    </>
                ) : activeTab === 'history' ? (
                    <HistoryView configUrl={configUrl} />
                ) : (
                    <StatsView configUrl={configUrl} />
                )}

            </main>

            {/* Bottom Navigation */}
            <nav className="fixed bottom-0 left-0 right-0 bg-white/90 backdrop-blur-lg border-t border-gray-200 px-6 py-2 flex justify-around items-center z-50 pb-safe">
                <button
                    onClick={() => setActiveTab('log')}
                    className={`flex flex-col items-center space-y-1 p-2 transition-colors ${activeTab === 'log' ? 'text-ios-blue' : 'text-gray-400'}`}
                >
                    <PenTool size={24} />
                    <span className="text-[10px] font-medium">Log</span>
                </button>
                <button
                    onClick={() => setActiveTab('stats')}
                    className={`flex flex-col items-center space-y-1 p-2 transition-colors ${activeTab === 'stats' ? 'text-ios-blue' : 'text-gray-400'}`}
                >
                    <TrendingUp size={24} />
                    <span className="text-[10px] font-medium">Stats</span>
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={`flex flex-col items-center space-y-1 p-2 transition-colors ${activeTab === 'history' ? 'text-ios-blue' : 'text-gray-400'}`}
                >
                    <List size={24} />
                    <span className="text-[10px] font-medium">History</span>
                </button>
            </nav>
        </div>
    );
}

export default App;
