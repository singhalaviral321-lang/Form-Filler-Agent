import React, { useState } from 'react';
import { Upload, Wand2, Download, Check, Split, FileText, Loader2 } from 'lucide-react';
import { api } from '../api/client';

const Resume = () => {
    const [file, setFile] = useState(null);
    const [jobDescription, setJobDescription] = useState("");
    const [jobTitle, setJobTitle] = useState("");
    const [company, setCompany] = useState("");
    const [tailoring, setTailoring] = useState(null);
    const [isTailoring, setIsTailoring] = useState(false);
    const [resumeId, setResumeId] = useState(null);

    const handleUpload = async (e) => {
        const f = e.target.files[0];
        if (!f) return;
        setFile(f);
        try {
            const { data } = await api.uploadResume(f);
            setResumeId(data.resume_id);
        } catch (err) {
            alert("Upload failed");
        }
    };

    const handleTailor = async () => {
        if (!resumeId || !jobDescription) return;
        setIsTailoring(true);
        try {
            const { data } = await api.tailorResume({
                resume_id: resumeId,
                job_description: jobDescription,
                job_title: jobTitle,
                company: company
            });
            setTailoring(data);
        } catch (err) {
            alert("Tailoring failed");
        } finally {
            setIsTailoring(false);
        }
    };

    const handleApprove = async () => {
        try {
            const { data } = await api.approveResume({
                resume_id: resumeId,
                tailored_content: tailoring.tailored
            });
            // Trigger download
            window.open(`http://localhost:8000${data.pdf_url}`, '_blank');
        } catch (err) {
            alert("Approval failed");
        }
    };

    return (
        <div className="p-8 max-w-7xl mx-auto h-[calc(100vh-2rem)] flex flex-col">
            <h1 className="text-3xl font-bold text-white mb-8">Resume Tailor</h1>

            {!tailoring ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1">
                    {/* Left: Input */}
                    <div className="glass-card p-8 rounded-2xl flex flex-col gap-6">
                        <div>
                            <label className="text-sm font-bold text-slate-400 mb-2 block">1. Upload Base Resume</label>
                            {!file ? (
                                <label className="border-2 border-dashed border-slate-700 bg-slate-900/50 rounded-xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500/50 transition-all">
                                    <input type="file" className="hidden" onChange={handleUpload} />
                                    <Upload className="text-slate-500 mb-4" size={32} />
                                    <span className="text-slate-400 font-medium">Click to upload .docx or .pdf</span>
                                </label>
                            ) : (
                                <div className="bg-blue-600/10 border border-blue-600/30 p-4 rounded-xl flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-blue-600 rounded-lg"><FileText size={18} /></div>
                                        <span className="text-white font-medium">{file.name}</span>
                                    </div>
                                    <button onClick={() => setFile(null)} className="text-xs text-slate-500 hover:text-white underline">Change</button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-sm font-bold text-slate-400 mb-2 block">Job Title</label>
                                <input
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
                                    placeholder="e.g. Senior Frontend Engineer"
                                    value={jobTitle}
                                    onChange={(e) => setJobTitle(e.target.value)}
                                />
                            </div>
                            <div>
                                <label className="text-sm font-bold text-slate-400 mb-2 block">Company</label>
                                <input
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-blue-500 outline-none"
                                    placeholder="e.g. Google"
                                    value={company}
                                    onChange={(e) => setCompany(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="flex-1 flex flex-col">
                            <label className="text-sm font-bold text-slate-400 mb-2 block">2. Paste Job Description</label>
                            <textarea
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-xl p-4 text-white focus:border-blue-500 outline-none resize-none"
                                placeholder="Paste the full job description here..."
                                value={jobDescription}
                                onChange={(e) => setJobDescription(e.target.value)}
                            />
                        </div>

                        <button
                            onClick={handleTailor}
                            disabled={!resumeId || !jobDescription || isTailoring}
                            className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 text-white font-bold py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-blue-600/20"
                        >
                            {isTailoring ? <><Loader2 className="animate-spin" /> Analyzing & Rewriting...</> : <><Wand2 size={20} /> Tailor Resume Now</>}
                        </button>
                    </div>

                    <div className="glass-card p-8 rounded-2xl flex flex-col items-center justify-center text-center opacity-50 border-dashed">
                        <div className="w-20 h-20 bg-slate-800 rounded-full flex items-center justify-center mb-6">
                            <Split size={40} className="text-slate-600" />
                        </div>
                        <h3 className="text-xl font-bold text-white mb-2">Live Preview</h3>
                        <p className="text-slate-500 max-w-xs">Fill out the details on the left to see the AI magic happen here.</p>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1 overflow-hidden">
                    {/* Comparison View */}
                    <div className="flex flex-col gap-4 overflow-hidden">
                        <h3 className="text-sm font-bold text-slate-500 uppercase flex items-center gap-2">Original <span className="h-0.5 flex-1 bg-slate-800" /></h3>
                        <div className="flex-1 bg-slate-900/50 rounded-xl p-6 overflow-y-auto font-mono text-xs text-slate-400 border border-slate-800">
                            {tailoring.original}
                        </div>
                    </div>

                    <div className="flex flex-col gap-4 overflow-hidden">
                        <h3 className="text-sm font-bold text-blue-500 uppercase flex items-center gap-2">Tailored Version <span className="h-0.5 flex-1 bg-blue-900/30" /></h3>
                        <div className="flex-1 bg-slate-900 rounded-xl p-6 overflow-y-auto font-mono text-xs text-white border border-blue-600/30 shadow-[0_0_20px_rgba(59,130,246,0.1)]">
                            {tailoring.tailored}
                        </div>
                    </div>

                    <div className="lg:col-span-2 glass p-4 rounded-xl flex justify-between items-center">
                        <div className="flex gap-2">
                            {tailoring.changes.map((c, i) => (
                                <span key={i} className="px-2 py-1 bg-green-900/30 text-green-500 text-[10px] font-bold rounded uppercase border border-green-900/50">✓ {c}</span>
                            ))}
                        </div>
                        <div className="flex gap-4">
                            <button onClick={() => setTailoring(null)} className="px-6 py-2 text-slate-400 font-bold hover:text-white">Discard</button>
                            <button onClick={handleApprove} className="bg-green-600 hover:bg-green-500 text-white px-8 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-green-600/20">
                                <Check size={18} /> Approve & Export PDF
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Resume;
