"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { clientService, Client } from "@/services/clientService";
import { invoiceService, Invoice } from "@/services/invoiceService";

export default function BillingPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [clients, setClients] = useState<Client[]>([]);
    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [searchQuery, setSearchQuery] = useState("");

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [clientsData, invoicesData] = await Promise.all([
                clientService.getAllClients(),
                invoiceService.getAllInvoices()
            ]);
            setClients(clientsData);
            setInvoices(invoicesData);
        } catch (error) {
            console.error("Error fetching billing data:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null;
        if (!token) {
            router.push("/");
            return;
        }
        fetchData();
    }, [router, fetchData]);

    const formatPKR = (amount: number) => {
        return new Intl.NumberFormat('en-PK', {
            style: 'currency',
            currency: 'PKR',
            minimumFractionDigits: 0
        }).format(amount).replace('PKR', 'PKR ');
    };

    const stats = React.useMemo(() => {
        const unpaid = invoices.filter(inv => inv.status !== 'Paid');
        const paid = invoices.filter(inv => inv.status === 'Paid');
        const overdue = unpaid.filter(inv => new Date(inv.dueDate) < new Date());
        
        return {
            totalOutstanding: unpaid.reduce((acc, inv) => acc + (inv.pkrAmount || inv.totalAmount), 0),
            totalPaid: paid.reduce((acc, inv) => acc + (inv.pkrAmount || inv.totalAmount), 0),
            overdueCount: overdue.length,
            pendingReview: unpaid.length
        };
    }, [invoices]);

    const filteredClients = clients.filter(c => 
        c.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading) {
        return (
            <div className="h-screen bg-background-dark flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden bg-background-dark">
            <Sidebar />

            <main className="flex-1 flex flex-col overflow-hidden bg-background-dark">
                <header className="h-16 border-b border-white/10 flex items-center justify-between px-8 bg-background-dark/50 backdrop-blur-md">
                    <h2 className="text-lg font-bold text-slate-100">Client Billing Management</h2>
                    <div className="flex items-center gap-4">
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">search</span>
                            <input
                                className="bg-white/5 border-white/10 rounded-lg pl-9 pr-4 py-1.5 text-xs text-slate-300 w-64 focus:ring-1 focus:ring-primary border placeholder:text-slate-600 outline-none transition-all"
                                placeholder="Search clients..."
                                type="text"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <button
                            className="bg-primary text-background-dark text-xs font-black px-4 py-2 rounded-lg shadow-lg shadow-primary/20 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
                            onClick={() => router.push("/finance/billing/add")}
                        >
                            <span className="material-symbols-outlined text-sm">person_add</span> Add Client
                        </button>
                    </div>
                </header>

                <div className="p-8 pb-0">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        <StatsCard label="Total Outstanding" value={formatPKR(stats.totalOutstanding)} trend="Current unpaid" color="text-slate-100" trendColor="text-rose-500" icon="trending_up" />
                        <StatsCard label="Total Paid" value={formatPKR(stats.totalPaid)} trend="Successful collections" color="text-slate-100" trendColor="text-emerald-500" icon="check_circle" />
                        <StatsCard label="Overdue Invoices" value={stats.overdueCount.toString()} trend="Action required" color="text-rose-500" trendColor="text-rose-400" icon="warning" />
                        <StatsCard label="Unpaid Count" value={stats.pendingReview.toString()} trend="Pending payment" color="text-primary" trendColor="text-slate-500" icon="schedule" />
                    </div>
                </div>

                <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
                    <div className="bg-panel-dark/40 border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-white/10 bg-white/[0.02]">
                                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">Client Details</th>
                                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest">Contact Info</th>
                                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-right">Outstanding</th>
                                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-center">Status</th>
                                    <th className="px-6 py-4 text-xs font-black text-slate-500 uppercase tracking-widest text-center">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredClients.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3 opacity-30">
                                                <span className="material-symbols-outlined text-4xl text-slate-600">person_off</span>
                                                <p className="text-sm font-bold uppercase tracking-widest text-slate-500">No Clients Found</p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    filteredClients.map(client => {
                                        const clientInvoices = invoices.filter(inv => inv.clientName === client.clientName);
                                        const outstanding = clientInvoices.filter(inv => inv.status !== 'Paid').reduce((acc, inv) => acc + (inv.pkrAmount || inv.totalAmount), 0);
                                        
                                        return (
                                            <tr key={client.id} className="hover:bg-white/[0.01] transition-colors">
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-bold text-slate-100">{client.clientName}</span>
                                                        <span className="text-[10px] text-slate-500 uppercase">{client.fullAddress || "No address provided"}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex flex-col">
                                                        <span className="text-xs text-slate-300">{client.email}</span>
                                                        <span className="text-[10px] text-slate-500">{client.phone}</span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-right">
                                                    <span className={`text-sm font-black ${outstanding > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
                                                        {formatPKR(outstanding)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <span className={`px-2 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${outstanding > 0 ? 'bg-rose-500/10 text-rose-500 border border-rose-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'}`}>
                                                        {outstanding > 0 ? 'Defaulter' : 'Cleared'}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    <div className="flex justify-center gap-2">
                                                        <button onClick={() => router.push(`/finance?section=Invoice`)} className="p-1.5 text-slate-500 hover:text-primary transition-colors" title="View Invoices">
                                                            <span className="material-symbols-outlined text-sm">receipt</span>
                                                        </button>
                                                        <button onClick={() => router.push(`/finance/billing/edit/${client.id}`)} className="p-1.5 text-slate-500 hover:text-emerald-500 transition-colors" title="Edit Client">
                                                            <span className="material-symbols-outlined text-sm">edit</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
}

function StatsCard({ label, value, trend, color, trendColor, icon }: { label: string, value: string, trend: string, color: string, trendColor: string, icon: string }) {
    return (
        <div className="bg-panel-dark/40 border border-white/10 p-5 rounded-2xl hover:-translate-y-1 transition-all duration-300 shadow-xl group">
             <div className="flex items-center justify-between mb-3">
                <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest">{label}</p>
                <div className={`p-1.5 rounded-lg bg-black/40 border border-white/5 ${color}`}>
                    <span className="material-symbols-outlined text-sm font-bold">{icon}</span>
                </div>
            </div>
            <p className={`text-xl font-black tracking-tight ${color}`}>{value}</p>
            <div className={`flex items-center gap-1.5 mt-3 pt-3 border-t border-white/5 text-[9px] font-bold uppercase tracking-wider ${trendColor}`}>
                {trend}
            </div>
        </div>
    );
}
