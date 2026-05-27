import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Calendar, Building2, MapPin, MoreVertical, Plus } from 'lucide-react';

const COLUMNS = [
    { id: 'Applied', color: 'bg-blue-500' },
    { id: 'Phone Screen', color: 'bg-indigo-500' },
    { id: 'Interview', color: 'bg-amber-500' },
    { id: 'Offer', color: 'bg-green-500' },
    { id: 'Rejected', color: 'bg-red-500' }
];

const Applications = () => {
    const [apps, setApps] = useState([]);

    useEffect(() => {
        fetchApps();
    }, []);

    const fetchApps = async () => {
        try {
            const { data } = await api.getApplications();
            setApps(data);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="p-8 h-screen flex flex-col overflow-hidden">
            <div className="flex justify-between items-center mb-8">
                <h1 className="text-3xl font-bold text-white">Application Tracker</h1>
                <button className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-xl font-bold flex items-center gap-2">
                    <Plus size={20} /> New Application
                </button>
            </div>

            <div className="flex-1 flex gap-6 overflow-x-auto pb-6 scrollbar-thin scrollbar-thumb-slate-800">
                {COLUMNS.map((col) => (
                    <div key={col.id} className="w-80 flex-shrink-0 flex flex-col gap-4">
                        <div className="flex items-center justify-between px-2">
                            <div className="flex items-center gap-2">
                                <div className={`w-2 h-2 rounded-full ${col.color}`} />
                                <h3 className="font-bold text-slate-300 uppercase text-xs tracking-wider">{col.id}</h3>
                                <span className="bg-slate-800 text-slate-500 text-[10px] px-1.5 py-0.5 rounded font-bold">
                                    {apps.filter(a => a.status === col.id).length}
                                </span>
                            </div>
                            <button className="text-slate-600 hover:text-white"><MoreVertical size={14} /></button>
                        </div>

                        <div className="flex-1 bg-slate-900/30 border border-slate-800/50 rounded-2xl p-3 flex flex-col gap-3 min-h-[100px] overflow-y-auto">
                            {apps.filter(a => a.status === col.id).map((app) => (
                                <div key={app.id} className="glass border border-slate-700 p-4 rounded-xl hover:border-slate-500 transition-all cursor-pointer group">
                                    <div className="flex items-start justify-between mb-3">
                                        <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center border border-slate-700 overflow-hidden">
                                            <img src={`https://logo.clearbit.com/${app.company.toLowerCase().replace(' ', '')}.com`} alt={app.company} className="w-8 h-8 object-contain" onError={(e) => e.target.src = 'https://via.placeholder.com/40?text=' + app.company[0]} />
                                        </div>
                                        <span className="text-[10px] text-slate-500 font-mono">#{app.id}</span>
                                    </div>
                                    <h4 className="font-bold text-white text-sm group-hover:text-blue-400 transition-colors uppercase leading-tight">{app.job_title}</h4>
                                    <p className="text-xs text-slate-400 mb-4">{app.company}</p>

                                    <div className="flex items-center justify-between pt-3 border-t border-slate-800">
                                        <div className="flex items-center gap-1.5 text-slate-500 uppercase text-[9px] font-bold">
                                            <Calendar size={10} /> {new Date(app.applied_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                        </div>
                                        <div className="text-[9px] px-1.5 py-0.5 bg-slate-800 rounded text-slate-400 font-bold uppercase tracking-tighter">
                                            {app.resume_used || 'Standard'}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Applications;
