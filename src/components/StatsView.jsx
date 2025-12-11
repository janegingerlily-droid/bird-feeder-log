import React, { useEffect, useState } from 'react';
import { Award, TrendingUp, Calendar } from 'lucide-react';
import { fetchStats } from '../services/api';

const StatsView = ({ configUrl }) => {
    const [stats, setStats] = useState({ totalTins: 0, totalVisits: 0 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const loadStats = async () => {
            try {
                const data = await fetchStats(configUrl);

                // Fallback: If backend returns Array (Old GAS version fetching all history), calculate stats locally
                if (Array.isArray(data)) {
                    // Filter out header row (where peanuts is 'Peanuts' or date is 'Date')
                    const validData = data.filter(item => item.peanuts !== 'Peanuts' && item.date !== 'Date');

                    const totalTins = validData.reduce((sum, item) => sum + (parseFloat(item.peanuts) || 0), 0);
                    setStats({
                        totalTins,
                        totalVisits: validData.length
                    });
                } else {
                    // Start of New Logic
                    setStats(data);
                }
            } catch (err) {
                setError('Failed to load stats');
            } finally {
                setLoading(false);
            }
        };
        loadStats();
    }, [configUrl]);

    if (loading) return <div className="p-8 text-center text-gray-400">Loading stats...</div>;
    if (error) return <div className="p-8 text-center text-red-400">{error}</div>;

    return (
        <div className="space-y-6 pb-20 pt-4">
            {/* Main Hero Card - Total Tins */}
            <div className="card text-center py-10 space-y-2 border-2 border-ios-blue/20 bg-gradient-to-br from-white to-blue-50">
                <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 rounded-full bg-ios-blue text-white flex items-center justify-center shadow-lg">
                        <TrendingUp size={32} />
                    </div>
                </div>
                <h2 className="text-gray-500 font-medium">Total Tins Given</h2>
                <div className="text-5xl font-bold text-ios-bg-dark font-display">
                    {stats.totalTins}
                </div>
                <p className="text-sm text-gray-400 mt-2">Thanks for caring!</p>
            </div>

            {/* Grid for other stats */}
            <div className="grid grid-cols-1 gap-4">
                <div className="card flex items-center space-x-4">
                    <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                        <Calendar size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Total Visits</p>
                        <p className="text-2xl font-bold">{stats.totalVisits}</p>
                    </div>
                </div>

                {/* Placeholder for future specific stats */}
                <div className="card flex items-center space-x-4 opacity-50">
                    <div className="p-3 bg-orange-100 rounded-xl text-orange-600">
                        <Award size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Top Feeder</p>
                        <p className="text-lg font-bold">You!</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StatsView;
