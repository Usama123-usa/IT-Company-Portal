"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { clientService } from "@/services/clientService";

export default function EditClientPage() {
    const router = useRouter();
    const params = useParams();
    const id = params?.id as string;

    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [formData, setFormData] = useState({
        clientName: "",
        companyName: "",
        email: "",
        phone: "",
        alternatePhone: "",
        website: "",
        clientType: "Company",
        status: "Active",
        country: "",
        state: "",
        city: "",
        postalCode: "",
        fullAddress: "",
        currency: "PKR",
        paymentTerms: "Net 30"
    });

    const fetchClient = useCallback(async () => {
        try {
            const data = await clientService.getClientById(Number(id));
            setFormData({
                clientName: data.clientName || "",
                companyName: data.companyName || "",
                email: data.email || "",
                phone: data.phone || "",
                alternatePhone: data.alternatePhone || "",
                website: data.website || "",
                clientType: data.clientType || "Company",
                status: data.status || "Active",
                country: data.country || "",
                state: data.state || "",
                city: data.city || "",
                postalCode: data.postalCode || "",
                fullAddress: data.fullAddress || "",
                currency: data.currency || "PKR",
                paymentTerms: data.paymentTerms || "Net 30"
            });
        } catch {
            setError("Failed to load client data. Please go back and try again.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) fetchClient();
    }, [id, fetchClient]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");
        setSuccess("");

        try {
            await clientService.updateClient(Number(id), formData);
            setSuccess("Client updated successfully!");
            setTimeout(() => router.push("/clients"), 1200);
        } catch (err: unknown) {
            const errorMessage = err instanceof Error 
                ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message 
                : "An unknown error occurred";
            setError(errorMessage);
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return (
            <div className="h-screen bg-[#080808] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden bg-[#080808]">
            {/* Sidebar */}
            <Sidebar />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Header */}
                <div className="sticky top-0 z-10 bg-[#080808]/95 backdrop-blur-md border-b border-white/10 px-8 py-5 flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
                            <button onClick={() => router.push("/clients")} className="hover:text-primary transition-colors">Clients</button>
                            <span className="material-symbols-outlined text-xs">chevron_right</span>
                            <span className="text-primary font-medium">Edit Client</span>
                        </div>
                        <h2 className="text-white font-black text-xl tracking-tight">Edit Client Record</h2>
                    </div>
                    <button onClick={() => router.push("/clients")} className="flex items-center gap-2 px-4 py-2 border border-white/10 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg text-sm font-medium transition-all">
                        <span className="material-symbols-outlined text-sm">arrow_back</span>
                        Back to Clients
                    </button>
                </div>

                <div className="px-8 py-8 max-w-4xl">
                    {/* Toast messages */}
                    {error && (
                        <div className="mb-6 flex items-center gap-3 bg-rose-500/10 border border-rose-500/30 text-rose-400 px-5 py-4 rounded-xl text-sm font-medium">
                            <span className="material-symbols-outlined text-lg">error</span>
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="mb-6 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 px-5 py-4 rounded-xl text-sm font-medium">
                            <span className="material-symbols-outlined text-lg">check_circle</span>
                            {success}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {/* Client Information */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">person</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Client Information</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Client Name *</label>
                                    <input name="clientName" required className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="Full name" value={formData.clientName} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Company Name</label>
                                    <input name="companyName" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="Company Ltd." value={formData.companyName} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Email *</label>
                                    <input name="email" type="email" required className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="email@example.com" value={formData.email} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Phone Number *</label>
                                    <input name="phone" required className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="+92 300 0000000" value={formData.phone} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Alternate Phone</label>
                                    <input name="alternatePhone" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="+92 300 0000000" value={formData.alternatePhone} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Website</label>
                                    <input name="website" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="https://example.com" value={formData.website} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Client Type</label>
                                    <select name="clientType" title="Client Type" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer" value={formData.clientType} onChange={handleChange}>
                                        <option value="Company">Company</option>
                                        <option value="Individual">Individual</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Status</label>
                                    <select name="status" title="Status" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer" value={formData.status} onChange={handleChange}>
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
                        </section>

                        {/* Address */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">location_on</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Address Details</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Country</label>
                                    <input name="country" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="Pakistan" value={formData.country} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">State</label>
                                    <input name="state" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="Sindh" value={formData.state} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">City</label>
                                    <input name="city" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="Karachi" value={formData.city} onChange={handleChange} />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Postal Code</label>
                                    <input name="postalCode" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all outline-none" placeholder="75500" value={formData.postalCode} onChange={handleChange} />
                                </div>
                                <div className="md:col-span-2">
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Full Address</label>
                                    <textarea name="fullAddress" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-700 transition-all resize-none outline-none" placeholder="Street, Block, Area..." rows={3} value={formData.fullAddress} onChange={handleChange}></textarea>
                                </div>
                            </div>
                        </section>

                        {/* Billing Details */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">payments</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Billing Details</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Currency</label>
                                    <select name="currency" title="Currency" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer" value={formData.currency} onChange={handleChange}>
                                        <option value="PKR">PKR (Pakistani Rupee)</option>
                                        <option value="USD">USD (US Dollar)</option>
                                        <option value="EUR">EUR (Euro)</option>
                                        <option value="GBP">GBP (British Pound)</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widests mb-2 leading-none">Payment Terms</label>
                                    <select name="paymentTerms" title="Payment Terms" className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer" value={formData.paymentTerms} onChange={handleChange}>
                                        <option value="Immediate">Immediate / Due on Receipt</option>
                                        <option value="Net 15">Net 15</option>
                                        <option value="Net 30">Net 30</option>
                                        <option value="Net 45">Net 45</option>
                                        <option value="Net 60">Net 60</option>
                                    </select>
                                </div>
                            </div>
                        </section>

                        {/* Action Buttons */}
                        <div className="flex items-center justify-end gap-4 pt-4 pb-20 border-t border-white/10">
                            <button type="button" onClick={() => router.push("/clients")} className="px-8 py-3 rounded-lg border border-white/10 text-slate-500 font-bold uppercase tracking-widest text-[10px] hover:bg-white/5 transition-all">
                                Cancel
                            </button>
                            <button type="submit" disabled={submitting} className="px-8 py-3 bg-primary hover:bg-primary/90 disabled:opacity-60 text-[#080808] font-black rounded-lg shadow-xl shadow-primary/20 transition-all flex items-center gap-2 uppercase tracking-widest text-[10px]">
                                {submitting ? (
                                    <><span className="material-symbols-outlined text-sm animate-spin">sync</span> Saving...</>
                                ) : (
                                    <><span className="material-symbols-outlined text-sm">save</span> Update Client</>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}
