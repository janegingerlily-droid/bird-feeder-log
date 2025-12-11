import React, { useEffect, useState } from 'react';
import { Calendar, CloudRain, Clock, Bird, Image as ImageIcon, Edit2, Save, X, Camera, Trash2 } from 'lucide-react';
import { fetchHistory, submitFeedingLog } from '../services/api';
import { compressImage } from '../utils/imageUtils';

const HistoryView = ({ configUrl }) => {
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Edit State
    const [editingIndex, setEditingIndex] = useState(null); // Stores uniqueKey (rowIndex)
    const [editForm, setEditForm] = useState(null);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        try {
            const data = await fetchHistory(configUrl);

            // Filter out potential header rows (where peanuts is not a number)
            const validData = data.filter(item => {
                const peanuts = parseFloat(item.peanuts);
                // Keep if peanuts is a number OR if it's 0. 
                // If it is NaN (like "Peanuts" string), remove it.
                return !isNaN(peanuts);
            });

            // Sort by Feeding Date (descending)
            const sorted = validData.sort((a, b) => new Date(b.date) - new Date(a.date));
            setHistory(sorted);
        } catch (err) {
            setError('Failed to load history');
        } finally {
            setLoading(false);
        }
    };

    const handleEditClick = (item, uniqueKey) => {
        setEditingIndex(uniqueKey);

        // Convert stored date to YYYY-MM-DDThh:mm for input
        let dateValue = '';
        try {
            const d = new Date(item.date);
            d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
            dateValue = d.toISOString().slice(0, 16);
        } catch (e) {
            console.error("Date parse error", e);
        }

        setEditForm({
            ...item,
            date: dateValue,
            newBeforeImage: null,
            newAfterImage: null
        });
    };

    const handleCancelEdit = () => {
        setEditingIndex(null);
        setEditForm(null);
    };

    const handleImageSelect = async (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        try {
            const compressed = await compressImage(file);
            setEditForm(prev => ({
                ...prev,
                [type === 'before' ? 'newBeforeImage' : 'newAfterImage']: compressed
            }));
        } catch (error) {
            console.error("Image processing failed", error);
            alert("Failed to process image");
        }
    };

    const handleDelete = async () => {
        if (!window.confirm("정말 이 기록을 삭제하시겠습니까? \n삭제된 데이터는 복구할 수 없습니다.")) {
            return;
        }

        setSaving(true);
        try {
            const payload = {
                action: 'delete',
                rowIndex: editForm._rowIndex
            };

            await submitFeedingLog(configUrl, payload);
            handleCancelEdit();
            loadHistory();
        } catch (err) {
            alert("삭제에 실패했습니다. 인터넷 연결을 확인해주세요.");
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleSaveEdit = async () => {
        setSaving(true);
        try {
            const payload = {
                action: 'edit',
                rowIndex: editForm._rowIndex,
                date: editForm.date,
                peanuts: editForm.peanuts,
                notes: editForm.notes,
                beforeImage: editForm.newBeforeImage || editForm.beforeImage || "",
                afterImage: editForm.newAfterImage || editForm.afterImage || ""
            };

            await submitFeedingLog(configUrl, payload);
            handleCancelEdit();
            loadHistory();
        } catch (err) {
            alert("Failed to save changes. Please check internet connection.");
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    // Helper to convert Drive View URL to Direct Image URL
    const getDirectImageUrl = (url) => {
        if (!url) return null;
        try {
            let id = null;
            const match1 = url.match(/\/d\/([-_\w]+)/);
            if (match1 && match1[1]) id = match1[1];

            if (!id) {
                const match2 = url.match(/id=([-_\w]+)/);
                if (match2 && match2[1]) id = match2[1];
            }

            if (id) {
                return `https://drive.google.com/thumbnail?sz=w800&id=${id}`;
            }
            return url;
        } catch (e) {
            return url;
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-400">Loading history...</div>;
    if (error) return <div className="p-8 text-center text-red-400">{error}</div>;
    if (history.length === 0) return <div className="p-8 text-center text-gray-400">No records found.</div>;

    // Group by Month: { "2023-12": [item, item], "2023-11": [item] }
    const groupedHistory = history.reduce((acc, item) => {
        try {
            const d = new Date(item.date);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            if (!acc[key]) acc[key] = [];
            acc[key].push(item);
        } catch (e) {
            const key = 'Unknown';
            if (!acc[key]) acc[key] = [];
            acc[key].push(item);
        }
        return acc;
    }, {});

    // Sort keys descending (newest month first)
    const sortedKeys = Object.keys(groupedHistory).sort((a, b) => b.localeCompare(a));

    return (
        <div className="space-y-6 pb-20">
            {sortedKeys.map(monthKey => {
                const monthItems = groupedHistory[monthKey];

                // Format Month Header
                let monthLabel = monthKey;
                if (monthKey !== 'Unknown') {
                    const [y, m] = monthKey.split('-');
                    const date = new Date(parseInt(y), parseInt(m) - 1);
                    monthLabel = date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
                }

                return (
                    <div key={monthKey} className="space-y-4">
                        <h2 className="text-xl font-bold text-gray-800 sticky top-0 bg-ios-bg/95 backdrop-blur-sm py-2 z-[5] px-1">
                            {monthLabel}
                        </h2>

                        <div className="space-y-4">
                            {monthItems.map((item, index) => {
                                const uniqueKey = item._rowIndex || `${monthKey}-${index}`;
                                const isEditing = editingIndex === uniqueKey;

                                if (isEditing) {
                                    return (
                                        <div key={uniqueKey} className="card space-y-4 border-2 border-ios-blue shadow-lg">
                                            <div className="flex justify-between items-center mb-2">
                                                <h3 className="font-bold text-lg">Edit Entry</h3>
                                                <button onClick={handleCancelEdit} className="text-gray-400 p-1"><X size={20} /></button>
                                            </div>

                                            {/* Date */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-500">Date & Time</label>
                                                <input
                                                    type="datetime-local"
                                                    className="input-field w-full box-border"
                                                    value={editForm.date}
                                                    onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                                                />
                                            </div>

                                            {/* Peanuts */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-500">Peanuts (Tins)</label>
                                                <div className="flex items-center space-x-4">
                                                    <button onClick={() => setEditForm({ ...editForm, peanuts: Math.max(0, editForm.peanuts - 0.5) })} className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xl text-ios-blue">-</button>
                                                    <span className="text-xl font-bold w-12 text-center">{editForm.peanuts}</span>
                                                    <button onClick={() => setEditForm({ ...editForm, peanuts: editForm.peanuts + 0.5 })} className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xl text-ios-blue">+</button>
                                                </div>
                                            </div>

                                            {/* Notes */}
                                            <div className="space-y-1">
                                                <label className="text-xs font-semibold text-gray-500">Notes</label>
                                                <textarea
                                                    className="input-field"
                                                    rows={2}
                                                    value={editForm.notes}
                                                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                                                />
                                            </div>

                                            {/* Images Edit */}
                                            <div className="grid grid-cols-2 gap-4">
                                                {['before', 'after'].map(type => {
                                                    const rawKey = type + 'Image';
                                                    const newKey = 'new' + type.charAt(0).toUpperCase() + type.slice(1) + 'Image';
                                                    const preview = editForm[newKey] || getDirectImageUrl(editForm[rawKey]);

                                                    return (
                                                        <div key={type} className="space-y-1">
                                                            <label className="text-xs font-semibold text-gray-500 capitalize">{type}</label>
                                                            <div className="relative aspect-square bg-gray-50 rounded-lg border-2 border-dashed border-gray-200 flex flex-col items-center justify-center overflow-hidden">
                                                                {preview ? (
                                                                    <>
                                                                        <img src={preview} className="w-full h-full object-cover" alt="preview" />
                                                                        <button
                                                                            onClick={() => setEditForm(prev => ({ ...prev, [newKey]: null, [rawKey]: "" }))}
                                                                            className="absolute top-1 right-1 bg-black/50 text-white rounded-full p-1"
                                                                        >
                                                                            <Trash2 size={12} />
                                                                        </button>
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                        <Camera size={20} className="text-gray-400" />
                                                                        <input
                                                                            type="file"
                                                                            accept="image/*"
                                                                            className="absolute inset-0 opacity-0"
                                                                            onChange={(e) => handleImageSelect(e, type)}
                                                                        />
                                                                    </>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )
                                                })}
                                            </div>

                                            <div className="flex space-x-3 pt-2">
                                                <button
                                                    onClick={handleDelete}
                                                    disabled={saving}
                                                    className="flex-1 bg-red-50 text-red-500 py-3 rounded-xl font-bold flex justify-center items-center space-x-2 border border-red-100"
                                                >
                                                    <Trash2 size={18} /> <span>Delete</span>
                                                </button>
                                                <button
                                                    onClick={handleSaveEdit}
                                                    disabled={saving}
                                                    className="flex-[2] btn-primary flex justify-center items-center space-x-2"
                                                >
                                                    {saving ? <span>Saving...</span> : <><Save size={18} /> <span>Save Changes</span></>}
                                                </button>
                                            </div>
                                        </div>
                                    );
                                }

                                // Normal View Card
                                const dateObj = new Date(item.date);
                                const dateStr = dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
                                const timeStr = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
                                const beforeDirect = getDirectImageUrl(item.beforeImage);
                                const afterDirect = getDirectImageUrl(item.afterImage);

                                return (
                                    <div key={uniqueKey} className="card flex flex-col space-y-3 relative group">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center space-x-2 text-gray-500 text-sm">
                                                <Calendar size={14} />
                                                <span>{dateStr}</span>
                                                <span className="text-gray-300">•</span>
                                                <Clock size={14} />
                                                <span>{timeStr}</span>
                                            </div>
                                            <div className="flex items-center space-x-3">
                                                <div className="bg-ios-blue/10 text-ios-blue px-2.5 py-1 rounded-lg text-xs font-bold">
                                                    {item.peanuts} Tins
                                                </div>
                                                <button
                                                    onClick={() => handleEditClick(item, uniqueKey)}
                                                    className="text-gray-300 hover:text-ios-blue transition-colors"
                                                >
                                                    <Edit2 size={16} />
                                                </button>
                                            </div>
                                        </div>

                                        {item.notes && (
                                            <p className="text-gray-700 text-sm bg-gray-50 p-3 rounded-lg">
                                                "{item.notes}"
                                            </p>
                                        )}

                                        {(beforeDirect || afterDirect) && (
                                            <div className="flex gap-2 mt-2">
                                                {beforeDirect && (
                                                    <a href={item.beforeImage} target="_blank" rel="noopener noreferrer" className="relative block w-16 h-16 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                                                        <img
                                                            src={beforeDirect}
                                                            alt="Before"
                                                            className="w-full h-full object-cover"
                                                            referrerPolicy="no-referrer"
                                                            onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.style.backgroundColor = '#fecaca'; e.target.parentElement.innerText = 'Broken Link'; }}
                                                        />
                                                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-[10px] text-white text-center py-0.5">Before</div>
                                                    </a>
                                                )}
                                                {afterDirect && (
                                                    <a href={item.afterImage} target="_blank" rel="noopener noreferrer" className="relative block w-16 h-16 rounded-lg overflow-hidden bg-gray-100 border border-gray-200">
                                                        <img
                                                            src={afterDirect}
                                                            alt="After"
                                                            className="w-full h-full object-cover"
                                                            referrerPolicy="no-referrer"
                                                            onError={(e) => { e.target.style.display = 'none'; e.target.parentElement.style.backgroundColor = '#fecaca'; e.target.parentElement.innerText = 'Broken Link'; }}
                                                        />
                                                        <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-[10px] text-white text-center py-0.5">After</div>
                                                    </a>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

export default HistoryView;
