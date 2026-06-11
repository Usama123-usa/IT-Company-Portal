"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { holidayService } from "@/services/holidayService";

interface Holiday {
    id: number;
    holiday_name: string;
    holiday_date: string;
    description: string;
}

export default function ManageHolidays() {
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    
    const [formData, setFormData] = useState({
        holiday_name: "",
        holiday_date: "",
        description: ""
    });

    const fetchHolidays = async () => {
        try {
            const data = await holidayService.getAllHolidays();
            setHolidays(data);
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || "An unknown error occurred");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHolidays();
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        try {
            await holidayService.createHoliday(formData);
            setFormData({ holiday_name: "", holiday_date: "", description: "" });
            fetchHolidays();
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || "An unknown error occurred");
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this holiday?")) return;

        try {
            await holidayService.deleteHoliday(id);
            fetchHolidays();
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || "An unknown error occurred");
        }
    };

    return (
        <div className="flex h-screen bg-[#080808] text-slate-200">
            <Sidebar />
            <main className="flex-1 overflow-y-auto p-8 lg:p-12">
                <div className="max-w-4xl mx-auto">
                    <header className="mb-10">
                        <h1 className="text-3xl font-black text-white mb-2 tracking-tight">MANAGE HOLIDAYS</h1>
                        <p className="text-slate-400 font-medium">Add and maintain public holidays for the attendance system.</p>
                    </header>

                    {error && (
                        <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center gap-3">
                            <span className="material-symbols-outlined">error</span>
                            <span className="text-sm font-bold">{error}</span>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                        {/* Holiday Form */}
                        <section className="bg-[#121212] rounded-2xl border border-white/10 p-6 shadow-2xl">
                            <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary">add_circle</span>
                                Add New Holiday
                            </h2>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-[#8E8E8E] mb-2 px-1">Holiday Name</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary/50 outline-none transition-all"
                                        placeholder="e.g. Pakistan Day"
                                        value={formData.holiday_name}
                                        onChange={(e) => setFormData({ ...formData, holiday_name: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-[#8E8E8E] mb-2 px-1">Holiday Date</label>
                                    <input
                                        type="date"
                                        required
                                        title="Holiday Date"
                                        placeholder="Pick a date"
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary/50 outline-none transition-all color-scheme-dark"
                                        value={formData.holiday_date}
                                        onChange={(e) => setFormData({ ...formData, holiday_date: e.target.value })}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] uppercase font-black tracking-widest text-[#8E8E8E] mb-2 px-1">Description</label>
                                    <textarea
                                        rows={3}
                                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:border-primary/50 outline-none transition-all resize-none"
                                        placeholder="Brief description of the holiday"
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    />
                                </div>
                                <button
                                    type="submit"
                                    title="Add Holiday"
                                    className="w-full bg-primary hover:bg-[#E66A13] text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-primary/20 flex items-center justify-center gap-2 mt-2"
                                >
                                    <span className="material-symbols-outlined text-[18px]">save</span>
                                    Add Holiday
                                </button>
                            </form>Section
                        </section>

                        {/* Holiday List */}
                        <section className="bg-[#121212] rounded-2xl border border-white/10 p-6 shadow-2xl h-full flex flex-col">
                            <h2 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[#19A4FF]">event_note</span>
                                Upcoming Holidays
                            </h2>
                            
                            {loading ? (
                                <div className="flex-1 flex items-center justify-center py-12">
                                    <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                </div>
                            ) : holidays.length === 0 ? (
                                <div className="flex-1 flex flex-col items-center justify-center py-12 text-slate-500">
                                    <span className="material-symbols-outlined text-4xl mb-3 opacity-20">event_busy</span>
                                    <p className="text-xs font-bold uppercase tracking-widest">No holidays scheduled</p>
                                </div>
                            ) : (
                                <div className="space-y-3 overflow-y-auto max-h-[400px] pr-2 custom-scrollbar">
                                    {holidays.map((holiday) => (
                                        <div key={holiday.id} className="group p-4 bg-white/5 rounded-xl border border-white/5 hover:border-white/10 transition-all flex items-center justify-between">
                                            <div>
                                                <h3 className="text-sm font-bold text-white mb-0.5">{holiday.holiday_name}</h3>
                                                <div className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-[14px] text-primary">calendar_today</span>
                                                    <span className="text-[11px] font-bold text-slate-400">{new Date(holiday.holiday_date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => handleDelete(holiday.id)}
                                                className="size-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                                            >
                                                <span className="material-symbols-outlined text-[18px]">delete</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </main>

            <style jsx global>{`
                .color-scheme-dark {
                    color-scheme: dark;
                }
                .custom-scrollbar::-webkit-scrollbar {
                    width: 4px;
                }
                .custom-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb {
                    background: rgba(255, 255, 255, 0.1);
                    border-radius: 10px;
                }
                .custom-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: rgba(255, 255, 255, 0.2);
                }
            `}</style>
        </div>
    );
}
