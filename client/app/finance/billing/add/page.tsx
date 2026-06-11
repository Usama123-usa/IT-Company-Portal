"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clientService } from "@/services/clientService";

export default function AddClientPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    // Form State based on requested fields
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

    useEffect(() => {
        setLoading(false);
    }, []);

    
    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");

        try {
            await clientService.createClient(formData);
            router.push("/clients");
        } catch (err: any) {
            const errorMessage = err.response?.data?.message || err.message || "An unknown error occurred";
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
            {/* Sidebar Navigation */}
            <Sidebar />

            {/* Main Content */}
            <main className="flex-1 flex flex-col bg-[#080808] overflow-y-auto custom-scrollbar">
                {/* Header */}
                <header className="h-16 shrink-0 border-b border-white/10 flex items-center justify-between px-8 bg-[#080808]/80 backdrop-blur-md sticky top-0 z-10">
                    <div className="flex items-center gap-4">
                        <nav aria-label="Breadcrumb" className="flex">
                            <ol className="flex items-center space-x-2">
                                <li><button className="text-slate-500 hover:text-slate-300 text-[10px] font-black uppercase tracking-widest" onClick={() => router.push("/clients")}>Clients</button></li>
                                <li className="text-slate-700 font-bold">/</li>
                                <li className="text-slate-100 font-black text-[10px] uppercase tracking-widest">Add New Client</li>
                            </ol>
                        </nav>
                    </div>
                    <div className="flex items-center gap-6">
                        <button
                            className="flex items-center gap-2 text-slate-500 hover:text-white transition-colors group"
                            onClick={() => router.push("/clients")}
                        >
                            <span className="material-symbols-outlined text-sm">arrow_back</span>
                            <span className="text-[10px] font-black uppercase tracking-widest">Back to Clients</span>
                        </button>
                        <div className="h-6 w-px bg-white/10 mx-2"></div>
                        <div className="flex items-center gap-3">
                            <div className="text-right hidden md:block">
                                <p className="text-[10px] font-black text-slate-100 uppercase tracking-widest leading-none">Admin User</p>
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-tight mt-1">Administrator</p>
                            </div>
                            <div className="size-8 rounded-full bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center">
                                <span className="material-symbols-outlined text-slate-400 text-lg">person</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Form Content */}
                <div className="max-w-6xl w-full mx-auto px-8 py-10">
                    <div className="mb-10">
                        <h2 className="text-4xl font-black text-white tracking-tight mb-2 uppercase">Create New Client</h2>
                        <p className="text-slate-500 max-w-2xl text-sm font-medium">Establish a new client profile in the ERP system. Ensure all fiscal and contact information is accurate for seamless invoicing and communication.</p>
                    </div>

                    {error && (
                        <div className="mb-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-3 text-rose-500">
                            <span className="material-symbols-outlined">error</span>
                            <span className="text-sm font-bold">{error}</span>
                        </div>
                    )}

                    <form className="space-y-10" onSubmit={handleSubmit}>
                        {/* Section: Basic Information */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all shadow-sm">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">person_book</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Basic Information</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Client Name *</label>
                                    <input
                                        name="clientName"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="Full Name / Display Name"
                                        type="text"
                                        required
                                        value={formData.clientName}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Company Name</label>
                                    <input
                                        name="companyName"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="Legal Company Entity"
                                        type="text"
                                        value={formData.companyName}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Website</label>
                                    <input
                                        name="website"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="www.example.com"
                                        type="text"
                                        value={formData.website}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Email *</label>
                                    <input
                                        name="email"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="client@email.com"
                                        type="email"
                                        required
                                        value={formData.email}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Phone Number *</label>
                                    <input
                                        name="phone"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="+92 000 0000000"
                                        type="tel"
                                        required
                                        value={formData.phone}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Alternate Phone</label>
                                    <input
                                        name="alternatePhone"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="+92 000 0000000"
                                        type="tel"
                                        value={formData.alternatePhone}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Client Type</label>
                                    <select
                                        id="clientType"
                                        name="clientType"
                                        title="Client Type"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer"
                                        value={formData.clientType}
                                        onChange={handleChange}
                                    >
                                        <option value="Company">Company</option>
                                        <option value="Individual">Individual</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Status</label>
                                    <select
                                        id="status"
                                        name="status"
                                        title="Status"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Inactive">Inactive</option>
                                    </select>
                                </div>
                            </div>
                        </section>

                        {/* Section: Address Details */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all shadow-sm">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">location_on</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Address Details</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Country</label>
                                    <input
                                        name="country"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="Pakistan"
                                        type="text"
                                        value={formData.country}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">State</label>
                                    <input
                                        name="state"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="Sindh/Punjab"
                                        type="text"
                                        value={formData.state}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">City</label>
                                    <input
                                        name="city"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="Karachi/Lahore"
                                        type="text"
                                        value={formData.city}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div>
                                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Postal Code</label>
                                    <input
                                        name="postalCode"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all outline-none"
                                        placeholder="75500"
                                        type="text"
                                        value={formData.postalCode}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Full Address</label>
                                <textarea
                                    name="fullAddress"
                                    className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 placeholder:text-slate-800 transition-all resize-none outline-none"
                                    placeholder="Enter complete office/billing address..."
                                    rows={3}
                                    value={formData.fullAddress}
                                    onChange={handleChange}
                                ></textarea>
                            </div>
                        </section>

                        {/* Section: Billing Details */}
                        <section className="bg-white/[0.02] rounded-2xl border border-white/10 p-8 hover:border-white/20 transition-all shadow-sm">
                            <div className="flex items-center gap-3 mb-8">
                                <span className="material-symbols-outlined text-primary">payments</span>
                                <h3 className="text-lg font-black text-primary uppercase tracking-widest">Billing Details</h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label htmlFor="currency" className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Currency</label>
                                    <select
                                        id="currency"
                                        name="currency"
                                        title="Currency"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer"
                                        value={formData.currency}
                                        onChange={handleChange}
                                    >
                                        <option value="PKR">PKR (Pakistani Rupee)</option>
                                        <option value="USD">USD (US Dollar)</option>
                                        <option value="EUR">EUR (Euro)</option>
                                        <option value="GBP">GBP (British Pound)</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="paymentTerms" className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Payment Terms</label>
                                    <select
                                        id="paymentTerms"
                                        name="paymentTerms"
                                        title="Payment Terms"
                                        className="w-full bg-[#080808] border border-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 rounded-lg px-4 py-3 text-slate-100 transition-all appearance-none outline-none cursor-pointer"
                                        value={formData.paymentTerms}
                                        onChange={handleChange}
                                    >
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
                        <div className="flex items-center justify-end gap-4 pt-6 pb-20 border-t border-white/10">
                            <button
                                className="px-8 py-3 rounded-lg border border-white/10 text-slate-500 font-bold uppercase tracking-widest text-[10px] hover:bg-white/5 transition-all"
                                type="button"
                                onClick={() => router.push("/clients")}
                            >
                                Cancel
                            </button>
                            <button
                                className="px-10 py-3 rounded-lg bg-primary hover:bg-primary/90 text-[#080808] font-black uppercase tracking-widest text-[10px] shadow-lg shadow-primary/20 transition-all transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
                                type="submit"
                                disabled={submitting}
                            >
                                {submitting ? "Saving Discovery..." : "Store Client Database"}
                            </button>
                        </div>
                    </form>
                </div>
            </main>
        </div >
    );
}
