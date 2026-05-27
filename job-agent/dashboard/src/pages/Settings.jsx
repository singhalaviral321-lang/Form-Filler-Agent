import React, { useState, useEffect } from 'react';
import { api } from '../api/client';
import { Key, Globe, Shield, Zap, Terminal, Sliders } from 'lucide-react';

const Settings = () => {
    const [keys, setKeys] = useState({ gemini: "", groq: "" });
    const [health, setHealth] = useState(null);

    useEffect(() => {
        fetchHealth();
    }, []);

    const fetchHealth = async () => {
        try {
            const { data } = await api.getHealth();
            setHealth(data);
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="p-8 max-w-4xl mx-auto">
            <h1 className="text-3xl font-bold text-white mb-2">Settings</h1>
            <p className="text-slate-500 mb-12">Manage your AI keys and agent preferences.</p>

            <div className="space-y-8">
                <section className="glass-card p-8 rounded-2xl border border-slate-800">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-2 bg-blue-600/20 rounded-lg text-blue-500"><Key size={20} /></div>
                        <h2 className="text-xl font-bold text-white">AI Configuration</h2>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Gemini 2.0 Flash API Key</label>
                            <input
                                type="password"
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:border-blue-500 outline-none"
                                placeholder="Paste your key from Google AI Studio..."
                            />
                        </div>
                        <div>
                            <label className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-2 block">Groq Llama 3 API Key (Fallback)</label>
                            <input
                                type="password"
                                className="w-full bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:border-blue-500 outline-none"
                                placeholder="Paste your key from Groq Console..."
                            />
                        </div>
                        <div className="flex items-center justify-between p-4 bg-slate-900/50 rounded-xl border border-slate-800">
                            <div className="flex items-center gap-3">
                                <div className={`w-3 h-3 rounded-full ${health?.ai !== 'not_configured' ? 'bg-green-500' : 'bg-red-500'}`} />
                                <span className="text-sm font-medium text-slate-300">Active Model: <span className="text-white font-bold uppercase">{health?.ai || 'None'}</span></span>
                            </div>
                            <button className="text-xs font-bold text-blue-500 hover:underline">Re-link APIs</button>
                        </div>
                    </div>
                </section>

                <section className="glass-card p-8 rounded-2xl border border-slate-800">
                    <div className="flex items-center gap-3 mb-8">
                        <div className="p-2 bg-purple-600/20 rounded-lg text-purple-500"><Zap size={20} /></div>
                        <h2 className="text-xl font-bold text-white">Agent Behavior</h2>
                    </div>

                    <div className="space-y-6">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-bold text-white">Automatic Re-fill</p>
                                <p className="text-xs text-slate-500">Re-fill fields automatically when form mutations are detected.</p>
                            </div>
                            <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                            </div>
                        </div>
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-sm font-bold text-white">Simulate Human Typing</p>
                                <p className="text-xs text-slate-500">Adds random delays between keystrokes to bypass bot detection.</p>
                            </div>
                            <div className="w-12 h-6 bg-blue-600 rounded-full relative">
                                <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full" />
                            </div>
                        </div>
                    </div>
                </section>

                <div className="flex justify-end">
                    <button className="bg-slate-800 hover:bg-slate-700 text-white px-8 py-3 rounded-xl font-bold transition-all border border-slate-700">
                        Save All Preferences
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Settings;
