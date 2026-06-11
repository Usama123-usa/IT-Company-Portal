"use client";
import Sidebar from "@/components/Sidebar";
import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { financeService, Transaction, Category, FinanceSummary } from "@/services/financeService";
import { invoiceService, Invoice } from "@/services/invoiceService";
import { clientService, Client } from "@/services/clientService";
import { getErrorMessage } from "@/utils/error";

// Metadata interfaces for form selections
interface MetaCategory {
    id: number;
    name: string;
    mainType: string;
}

interface MetaSubcategory {
    id: number;
    name: string;
    categoryId: { id: number; name: string };
}

interface LineItem {
    description: string;
    qty: number;
    price: number;
}

// --- Utility Functions ---

const formatPKR = (amount: number) => {
    return new Intl.NumberFormat('en-PK', {
        style: 'currency',
        currency: 'PKR',
        minimumFractionDigits: 0
    }).format(amount).replace('PKR', 'PKR ');
};

const fetchExchangeRate = async (from: string, amount: number) => {
    if (from === 'PKR') return { pkrAmount: amount, rate: 1 };
    const fallbacks: Record<string, number> = {
        'USD': 279.5, 'EUR': 324.5, 'GBP': 380.0, 'AUD': 185.0,
        'CAD': 205.0, 'SGD': 208.0, 'AED': 76.1, 'SAR': 74.5
    };
    const defaultRate = fallbacks[from] || 1;
    try {
        const apiKey = "25de6d31dd393d307e45880c";
        const res = await fetch(`https://v6.exchangerate-api.com/v6/${apiKey}/pair/${from}/PKR/${amount}`);
        if (!res.ok) return { pkrAmount: amount * defaultRate, rate: defaultRate };
        const data = await res.json();
        if (data.result === "success") return { pkrAmount: data.conversion_result, rate: data.conversion_rate };
        return { pkrAmount: amount * defaultRate, rate: defaultRate };
    } catch {
        return { pkrAmount: amount * defaultRate, rate: defaultRate };
    }
};

// --- Sub-components ---

function DashboardStatCard({ icon, label, value, trend, color, glow, active, onClick }: {
    icon: string;
    label: string;
    value: string;
    trend: string;
    color: string;
    glow?: string;
    active?: boolean;
    onClick?: () => void;
}) {
    return (
        <div 
            onClick={onClick}
            className={`cursor-pointer group relative p-5 bg-panel-dark/40 border transition-all rounded-xl duration-500 hover:-translate-y-1 ${active ? 'border-primary ring-1 ring-primary/20 bg-primary/[0.03]' : 'border-white/5 hover:border-white/10 hover:bg-white/[0.04]'}`}
        >
            <div className={`absolute -inset-px rounded-xl opacity-0 group-hover:opacity-100 transition-opacity blur-xl pointer-events-none ${glow || 'bg-white/5'}`}></div>
            <div className="relative flex flex-col gap-3">
                <div className="flex items-center justify-between">
                    <div className={`p-2 rounded-lg bg-black/40 border border-white/5 ${color}`}>
                        <span className="material-symbols-outlined text-xl">{icon}</span>
                    </div>
                </div>
                <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-1">{label}</h3>
                    <p className="text-lg font-black text-slate-100 group-hover:text-white transition-colors tracking-tight">{value}</p>
                </div>
                <div className="flex items-center gap-1.5 border-t border-white/5 pt-3 mt-1">
                    <span className="material-symbols-outlined text-[10px] text-slate-600">info</span>
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">{trend}</span>
                </div>
            </div>
        </div>
    );
}

// --- Page Component ---

export default function FinanceDashboardPage() {
    return (
        <Suspense fallback={
            <div className="h-screen bg-background-dark flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
            </div>
        }>
            <FinanceContent />
        </Suspense>
    );
}

function FinanceContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const sectionParam = searchParams.get("section");

    const [loading, setLoading] = useState(true);
    const [editingEntry, setEditingEntry] = useState<Transaction | null>(null);
    const [summary, setSummary] = useState<FinanceSummary>({
        Assets: 0, Liabilities: 0, Expenses: 0, Revenue: 0, Equity: 0, Invoice: 0, InvoiceCount: 0, TotalSalaries: 0, NetProfit: 0
    });
    const [selectedSection, setSelectedSection] = useState<string>(sectionParam || "Invoice");

    // Synchronize local state with URL search parameters
    useEffect(() => {
        if (sectionParam && sectionParam !== selectedSection) {
            setSelectedSection(sectionParam || "Invoice");
        }
    }, [sectionParam, selectedSection]);

    // Unified handler for section changes that forces a refresh and updates URL
    const handleSectionChange = useCallback((section: string) => {
        setSelectedSection(section);
        router.push(`/finance?section=${section}`, { scroll: false });
    }, [router]);

    const [invoices, setInvoices] = useState<Invoice[]>([]);
    const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
    const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
    const [globalDateFilter, setGlobalDateFilter] = useState<string>("all");
    const [globalDateFrom, setGlobalDateFrom] = useState<string>("");
    const [globalDateTo, setGlobalDateTo] = useState<string>("");

    const [hierarchy, setHierarchy] = useState<Category[]>([]);
    const [expandedCategories, setExpandedCategories] = useState<Set<number>>(new Set());
    const [expandedSubcategories, setExpandedSubcategories] = useState<Set<number>>(new Set());

    // Modals
    const [showEntryModal, setShowEntryModal] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const params: { mainType: string; filter?: string; from?: string; to?: string } = { mainType: selectedSection };
            if (globalDateFilter !== 'all') {
                params.filter = globalDateFilter;
                if (globalDateFilter === 'custom') {
                    if (globalDateFrom) params.from = globalDateFrom;
                    if (globalDateTo) params.to = globalDateTo;
                }
            }

            const [sumData, hierData, invoicesData] = await Promise.all([
                financeService.getSummary(params),
                financeService.getHierarchy(params),
                invoiceService.getAllInvoices(params)
            ]);

            setSummary(sumData);
            setHierarchy(hierData);
            setInvoices(invoicesData);
        } catch (error) {
            console.error("Error fetching finance data:", error);
        } finally {
            setLoading(false);
        }
    }, [selectedSection, globalDateFilter, globalDateFrom, globalDateTo]);




    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const toggleCategory = (id: number) => {
        setExpandedCategories(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleSubcategory = (id: number) => {
        setExpandedSubcategories(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleDeleteEntry = async (id: number) => {
        if (!confirm("Are you sure you want to delete this entry?")) return;
        try {
            await financeService.deleteEntry(id);
            fetchData();
        } catch (err) {
            console.error("Error deleting entry:", err);
            alert("Failed to delete entry");
        }
    };

    const handleDeleteCategory = async (id: number, name: string) => {
        if (!confirm(`Delete category \"${name}\" and all its subcategories and entries?`)) return;
        try {
            await financeService.deleteCategory(id);
            fetchData();
        } catch (error) {
            console.error("Error deleting category:", error);
            alert("Failed to delete category");
        }
    };

    const handleDeleteSubcategory = async (id: number, name: string) => {
        if (!confirm(`Delete subcategory \"${name}\" and all its entries?`)) return;
        try {
            await financeService.deleteSubcategory(id);
            fetchData();
        } catch (error) {
            console.error("Error deleting subcategory:", error);
            alert("Failed to delete subcategory");
        }
    };

    const handleEditEntry = (entry: Transaction) => {
        setEditingEntry(entry);
        setShowEntryModal(true);
    };

    const handleToggleInvoiceStatus = async (inv: Invoice) => {
        const newStatus = inv.status === 'Paid' ? 'Pending' : 'Paid';
        try {
            await invoiceService.patchInvoice(inv.id, { status: newStatus });
            fetchData();
        } catch (error) {
            console.error("Error updating invoice status:", error);
        }
    };

    const handleDeleteInvoice = async (id: number) => {
        if (!confirm("Delete this invoice forever?")) return;
        try {
            await invoiceService.deleteInvoice(id);
            fetchData();
        } catch (err: unknown) {
            console.error("Invoice creation error:", err);
            const message = err instanceof Error 
                ? (err as { response?: { data?: { message?: string } } }).response?.data?.message || err.message 
                : "Failed to create invoice";
            alert(message);
        }
    };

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
                <header className="h-16 flex-shrink-0 border-b border-white/10 flex items-center justify-between px-8 bg-background-dark/50 backdrop-blur-md">
                    <div className="flex-1 max-w-md">
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
                            <input
                                className="w-full bg-white/5 border border-white/5 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary placeholder:text-slate-600 outline-none transition-all"
                                placeholder="Search financial records..."
                                type="text"
                            />
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="flex flex-col gap-6 mb-8">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-2xl font-black text-slate-100 tracking-tight">Finance Dashboard</h2>
                                <p className="text-slate-500 mt-1 text-sm">Managing chart of accounts and corporate transactions</p>
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={() => { handleSectionChange('Invoice'); setIsGeneratingInvoice(true); }}

                                    className="flex items-center gap-2 px-4 py-2 bg-white/5 border border-white/10 rounded-lg text-sm font-bold hover:bg-white/10 transition-colors text-slate-100"
                                >
                                    <span className="material-symbols-outlined text-lg text-accent-blue">description</span>
                                    <span>Create Invoice</span>
                                </button>
                                <button
                                    onClick={() => { setEditingEntry(null); setShowEntryModal(true); }}
                                    className="flex items-center gap-2 px-4 py-2 bg-primary text-background-dark rounded-lg text-sm font-black shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                                >
                                    <span className="material-symbols-outlined text-lg">add</span>
                                    <span>New Entry</span>
                                </button>
                            </div>
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white/[0.02] p-4 rounded-xl border border-white/5">
                            <div className="flex flex-wrap gap-2">
                                {[
                                    { label: "All", key: "all" },
                                    { label: "30 Days", key: "30d" },
                                    { label: "60 Days", key: "60d" },
                                    { label: "90 Days", key: "90d" },
                                    { label: "6 Months", key: "6m" },
                                    { label: "1 Year", key: "1y" },
                                    { label: "YTD (Since June)", key: "ytd" },
                                    { label: "Custom", key: "custom" },
                                ].map(f => (
                                    <button
                                        key={f.key}
                                        onClick={() => setGlobalDateFilter(f.key)}
                                        className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border ${globalDateFilter === f.key ? "bg-primary text-background-dark border-primary shadow-lg" : "bg-white/5 text-slate-400 border-white/10 hover:bg-white/10"}`}
                                    >
                                        {f.label}
                                    </button>
                                ))}
                            </div>
                            {globalDateFilter === "custom" && (
                                <div className="flex gap-4 items-center">
                                    <input aria-label="Start Date" type="date" value={globalDateFrom} onChange={e => setGlobalDateFrom(e.target.value)} className="bg-background-dark border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-primary transition-colors" />
                                    <input aria-label="End Date" type="date" value={globalDateTo} onChange={e => setGlobalDateTo(e.target.value)} className="bg-background-dark border border-white/10 rounded-lg px-3 py-1.5 text-xs text-slate-100 outline-none focus:border-primary transition-colors" />
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-6 mb-8">
                        <DashboardStatCard icon="description" label="Actual Revenue" value={formatPKR(summary.Invoice)} trend={`Paid: ${summary.InvoiceCount}`} color="text-accent-blue" active={selectedSection === 'Invoice'} onClick={() => handleSectionChange('Invoice')} />
                        <DashboardStatCard icon="account_balance" label="Assets" value={formatPKR(summary.Assets)} trend="Total" color="text-emerald-500" active={selectedSection === 'Assets'} onClick={() => handleSectionChange('Assets')} />
                        <DashboardStatCard icon="trending_down" label="Liabilities" value={formatPKR(summary.Liabilities)} trend="Debts" color="text-rose-500" active={selectedSection === 'Liabilities'} onClick={() => handleSectionChange('Liabilities')} />
                        <DashboardStatCard icon="payments" label="Expenses" value={formatPKR(summary.Expenses)} trend="Corporate" color="text-rose-400" active={selectedSection === 'Expenses'} onClick={() => handleSectionChange('Expenses')} />
                        <DashboardStatCard icon="trending_up" label="Revenue" value={formatPKR(summary.Revenue)} trend="Income" color="text-primary" glow="glow-orange" active={selectedSection === 'Revenue'} onClick={() => handleSectionChange('Revenue')} />
                        <DashboardStatCard icon="savings" label="Equity" value={formatPKR(summary.Equity)} trend="Value" color="text-amber-500" active={selectedSection === 'Equity'} onClick={() => handleSectionChange('Equity')} />

                    </div>

                    <div className="bg-panel-dark/40 border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
                        <div className="p-6 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-primary">analytics</span>
                                <h3 className="text-lg font-bold text-slate-100">{selectedSection} Breakdown</h3>
                                <div className="bg-primary/20 text-primary px-3 py-1 rounded-full text-xs font-black">
                                    {formatPKR((summary as unknown as Record<string, number>)[selectedSection] || 0)}
                                </div>
                            </div>
                        </div>

                        {selectedSection === 'Invoice' ? (
                            <div className="p-6">
                                {isGeneratingInvoice ? (
                                    <InvoiceGenerator
                                        onClose={() => { setIsGeneratingInvoice(false); setEditingInvoice(null); }}
                                        onRefresh={fetchData}
                                        editingInvoice={editingInvoice}
                                    />
                                ) : (
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap gap-3 items-center justify-between bg-white/[0.02] p-4 rounded-xl border border-white/5">
                                            <div className="flex flex-col">
                                                <h4 className="text-sm font-bold text-slate-100 uppercase tracking-widest">Invoices Master List</h4>
                                            </div>
                                            <button onClick={() => setIsGeneratingInvoice(true)} className="bg-primary/10 text-primary border border-primary/20 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest hover:bg-primary/20 transition-all flex items-center gap-2">
                                                <span className="material-symbols-outlined text-sm">add</span> New Invoice
                                            </button>
                                        </div>

                                        <div className="overflow-x-auto">
                                            {invoices.length === 0 ? (
                                                <div className="py-12 text-center border border-white/5 rounded-xl bg-white/[0.01]">
                                                    <span className="material-symbols-outlined text-4xl text-slate-700 mb-2">inventory_2</span>
                                                    <p className="text-sm font-bold text-slate-500 uppercase tracking-widest">No invoices found</p>
                                                    <p className="text-[10px] text-slate-600 mt-1">Generate your first invoice to see it here.</p>
                                                </div>
                                            ) : (
                                                <table className="min-w-full divide-y divide-white/10">
                                                    <thead>
                                                        <tr>
                                                            <th className="px-4 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-widest">Inv #</th>
                                                            <th className="px-4 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-widest">Client</th>
                                                            <th className="px-4 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-widest">Date</th>
                                                            <th className="px-4 py-3 text-left text-xs font-black text-slate-500 uppercase tracking-widest text-right">Amount (PKR)</th>
                                                            <th className="px-4 py-3 text-center text-xs font-black text-slate-500 uppercase tracking-widest">Status</th>
                                                            <th className="px-4 py-3 text-center text-xs font-black text-slate-500 uppercase tracking-widest">Actions</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody className="divide-y divide-white/5">
                                                        {invoices.map(inv => (
                                                            <tr key={inv.id} className="hover:bg-white/[0.02] transition-colors">
                                                                <td className="px-4 py-4 text-xs font-bold text-slate-400">{inv.invoiceNumber}</td>
                                                                <td className="px-4 py-4 text-sm font-bold text-accent-blue">{inv.clientName}</td>
                                                                <td className="px-4 py-4 text-xs text-slate-500 whitespace-nowrap">{new Date(inv.issueDate).toLocaleDateString()}</td>
                                                                <td className="px-4 py-4 text-right">
                                                                    <div className="flex flex-col items-end">
                                                                        <span className="text-sm font-black text-slate-100">{formatPKR(inv.pkrAmount || inv.totalAmount)}</span>
                                                                        <span className="text-[10px] text-slate-600 font-bold uppercase">{inv.currency} {inv.totalAmount.toLocaleString()}</span>
                                                                    </div>
                                                                </td>
                                                                <td className="px-4 py-4 text-center">
                                                                    <button
                                                                        onClick={() => handleToggleInvoiceStatus(inv)}
                                                                        className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${inv.status === 'Paid' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'}`}
                                                                    >
                                                                        {inv.status}
                                                                    </button>
                                                                </td>
                                                                <td className="px-4 py-4">
                                                                    <div className="flex justify-center gap-2">
                                                                        <button onClick={() => { setEditingInvoice(inv); setIsGeneratingInvoice(true); }} className="p-1.5 text-slate-500 hover:text-primary transition-colors">
                                                                            <span className="material-symbols-outlined text-sm">edit</span>
                                                                        </button>
                                                                        <button onClick={() => handleDeleteInvoice(inv.id)} className="p-1.5 text-slate-500 hover:text-rose-500 transition-colors">
                                                                            <span className="material-symbols-outlined text-sm">delete</span>
                                                                        </button>
                                                                    </div>
                                                                </td>
                                                            </tr>
                                                        ))}
                                                    </tbody>
                                                </table>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="p-6">
                                {hierarchy.length === 0 ? (
                                    <div className="py-20 text-center opacity-30">
                                        <p className="font-bold uppercase tracking-widest text-slate-100">No data found in this category</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {hierarchy.map(cat => (
                                            <div key={cat.id} className="border border-white/5 rounded-xl overflow-hidden bg-white/[0.01]">
                                                <div className="p-4 flex items-center justify-between cursor-pointer hover:bg-white/[0.02]" onClick={() => toggleCategory(cat.id)}>
                                                    <div className="flex items-center gap-3">
                                                        <span className={`material-symbols-outlined transition-transform text-slate-500 ${expandedCategories.has(cat.id) ? 'rotate-90' : ''}`}>chevron_right</span>
                                                        <span className="text-sm font-black text-slate-100 uppercase tracking-widest">{cat.name}</span>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <span className="text-sm font-bold text-primary">{formatPKR(cat.total || 0)}</span>
                                                        <button onClick={(e) => { e.stopPropagation(); handleDeleteCategory(cat.id, cat.name); }} className="text-slate-600 hover:text-rose-500">
                                                            <span className="material-symbols-outlined text-sm">delete</span>
                                                        </button>
                                                    </div>
                                                </div>
                                                {expandedCategories.has(cat.id) && (
                                                    <div className="p-4 pt-0 space-y-2 pl-8 border-t border-white/[0.02] bg-white/[0.01]">
                                                        {cat.subcategories?.map(sub => (
                                                            <div key={sub.id} className="group p-3 rounded-lg hover:bg-white/[0.03] transition-all border border-transparent hover:border-white/5">
                                                                <div className="flex items-center justify-between mb-2 cursor-pointer" onClick={() => toggleSubcategory(sub.id)}>
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="material-symbols-outlined text-slate-600 text-xs translate-y-[1px]">subdirectory_arrow_right</span>
                                                                        <span className="text-xs font-bold text-slate-400 group-hover:text-slate-200 uppercase tracking-tight">{sub.name}</span>
                                                                        <span className={`material-symbols-outlined text-xs transition-transform ${expandedSubcategories.has(sub.id) ? 'rotate-180' : ''}`}>expand_more</span>
                                                                    </div>
                                                                    <div className="flex items-center gap-3">
                                                                        <span className="text-xs font-black text-slate-500">{formatPKR(sub.total || 0)}</span>
                                                                        <button onClick={(e) => { e.stopPropagation(); handleDeleteSubcategory(sub.id, sub.name); }} className="text-slate-700 hover:text-rose-500 opacity-0 group-hover:opacity-100 transition-all">
                                                                            <span className="material-symbols-outlined text-[14px]">delete</span>
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                                {expandedSubcategories.has(sub.id) && (
                                                                    <div className="mt-3 space-y-2 pl-4">
                                                                        {sub.entries?.map(entry => (
                                                                            <div key={entry.id} className="flex items-center justify-between text-[11px] p-2 bg-white/[0.02] rounded group/entry">
                                                                                <div className="flex flex-col">
                                                                                    <span className="text-slate-300 font-medium">{entry.description}</span>
                                                                                    <span className="text-[9px] text-slate-600 uppercase font-black">{new Date(entry.date).toLocaleDateString()}</span>
                                                                                </div>
                                                                                <div className="flex items-center gap-3">
                                                                                    <span className="font-bold text-slate-100">{formatPKR(entry.amount)}</span>
                                                                                    <div className="flex gap-1 opacity-0 group-hover/entry:opacity-100 transition-all">
                                                                                        <button onClick={() => handleEditEntry(entry)} className="p-1 hover:text-primary"><span className="material-symbols-outlined text-[12px]">edit</span></button>
                                                                                        <button onClick={() => handleDeleteEntry(entry.id)} className="p-1 hover:text-rose-500"><span className="material-symbols-outlined text-[12px]">delete</span></button>
                                                                                    </div>
                                                                                </div>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {/* Modals Container */}
            {showEntryModal && (
                <FinanceEntryModal
                    onClose={() => { setShowEntryModal(false); setEditingEntry(null); }}
                    onRefresh={fetchData}
                    currentMain={selectedSection}
                    entry={editingEntry}
                />
            )}
        </div>
    );
}

// --- Components ---

function InvoiceGenerator({ onClose, onRefresh, editingInvoice }: {
    onClose: () => void,
    onRefresh: () => void,
    editingInvoice?: Invoice | null
}) {
    const [clients, setClients] = useState<Client[]>([]);
    const [isNewClient, setIsNewClient] = useState(false);
    const [clientName, setClientName] = useState(editingInvoice?.clientName || "");
    const [newClientAddress, setNewClientAddress] = useState("");
    const [billingAddress, setBillingAddress] = useState(editingInvoice?.billingAddress || "");
    const [recipientEmail, setRecipientEmail] = useState(editingInvoice?.recipientEmail || "");
    const [invoiceNumber, setInvoiceNumber] = useState(editingInvoice?.invoiceNumber || "");
    const [issueDate, setIssueDate] = useState(() => editingInvoice?.issueDate ? new Date(editingInvoice.issueDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    const [dueDate, setDueDate] = useState(() => editingInvoice?.dueDate ? new Date(editingInvoice.dueDate).toISOString().split('T')[0] : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    const [currency, setCurrency] = useState(editingInvoice?.currency || "PKR");
    const [taxRate, setTaxRate] = useState(0);
    const [lineItems, setLineItems] = useState<LineItem[]>(
        editingInvoice?.lineItems?.map(i => ({ description: i.description, qty: i.qty, price: i.amount })) || 
        [{ description: "", qty: 1, price: 0 }]
    );

    // Scheduling State
    const [isScheduled, setIsScheduled] = useState(editingInvoice?.isScheduled || false);
    const [scheduledDate, setScheduledDate] = useState(editingInvoice?.scheduledDate ? new Date(editingInvoice.scheduledDate).toISOString().split('T')[0] : "");
    const [isRecurring, setIsRecurring] = useState(editingInvoice?.isRecurring || false);
    const [recurringInterval, setRecurringInterval] = useState(editingInvoice?.recurringInterval || "None");

    useEffect(() => {
        const loadInitialData = async () => {
            try {
                const clientsData = await clientService.getAllClients();
                setClients(clientsData);

                if (!editingInvoice) {
                    const data = await invoiceService.getNextInvoiceNumber();
                    setInvoiceNumber(data.nextNumber);
                }
            } catch (error) {
                console.error("Error loading initial invoice data:", error);
            }
        };
        loadInitialData();
    }, [editingInvoice]);

    const handleClientChange = (val: string) => {
        setClientName(val);
        const selected = clients.find(c => c.clientName === val);
        if (selected) {
            setBillingAddress(selected.fullAddress || "");
            setRecipientEmail(selected.email || "");
        }
    };

    const handleAddClient = async () => {
        try {
            const newC = await clientService.createClient({ clientName, fullAddress: newClientAddress });
            setClients([...clients, newC]);
            setIsNewClient(false);
            setBillingAddress(newClientAddress);
        } catch (error) {
            console.error("Error adding client:", error);
            alert("Failed to add client");
        }
    };

    const addLineItem = () => setLineItems([...lineItems, { description: "", qty: 1, price: 0 }]);
    const updateLineItem = (idx: number, field: keyof LineItem, val: string | number) => {
        const next = [...lineItems];
        next[idx] = { ...next[idx], [field]: val };
        setLineItems(next);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const subtotal = lineItems.reduce((acc, item) => acc + (item.qty * item.price), 0);
        const taxAmount = subtotal * (taxRate / 100);
        const totalAmount = subtotal + taxAmount;

        const { pkrAmount, rate } = await fetchExchangeRate(currency, totalAmount);

        const payload = {
            clientName,
            billingAddress,
            invoiceNumber,
            issueDate,
            dueDate,
            currency,
            totalAmount,
            pkrAmount,
            exchangeRate: rate,
            taxAmount,
            lineItems: lineItems.map(i => ({ description: i.description, qty: i.qty, amount: i.price })),
            status: editingInvoice?.status || 'Unpaid',
            recipientEmail,
            isScheduled,
            scheduledDate: isScheduled ? scheduledDate : undefined,
            isRecurring,
            recurringInterval: isRecurring ? recurringInterval : 'None'
        };

        try {
            if (editingInvoice) {
                await invoiceService.patchInvoice(editingInvoice.id, payload);
            } else {
                await invoiceService.createInvoice(payload);
            }
            onRefresh();
            onClose();
        } catch (err: unknown) {
            console.error("Invoice error:", err);
            alert(getErrorMessage(err));
        }
    };

    return (
        <div className="animate-in fade-in zoom-in duration-300">
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-black text-slate-100 uppercase tracking-tighter">
                    {editingInvoice ? 'Edit' : 'Create'} Professional Invoice
                </h3>
                <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                    <span className="material-symbols-outlined">close</span>
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <div className="flex justify-between items-center">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Client Information</label>
                            <button type="button" onClick={() => setIsNewClient(!isNewClient)} className="text-primary text-[10px] font-bold hover:underline">
                                {isNewClient ? "Select Existing" : "+ New Client"}
                            </button>
                        </div>
                        {isNewClient ? (
                            <div className="space-y-2">
                                <input
                                    aria-label="New Client Name"
                                    title="New Client Name"
                                    placeholder="Client/Company Name..."
                                    className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                                    value={clientName}
                                    onChange={e => setClientName(e.target.value)}
                                />
                                <textarea
                                    aria-label="New Client Address"
                                    title="New Client Address"
                                    placeholder="Full Address..."
                                    className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                                    value={newClientAddress}
                                    onChange={e => setNewClientAddress(e.target.value)}
                                />
                                <button
                                    type="button"
                                    onClick={handleAddClient}
                                    className="w-full bg-primary/20 hover:bg-primary/30 text-primary font-bold py-2 rounded-lg transition-colors text-xs"
                                >
                                    Save Client
                                </button>
                            </div>
                        ) : (
                            <select
                                aria-label="Select Client"
                                title="Select Client"
                                value={clientName}
                                onChange={(e) => handleClientChange(e.target.value)}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                            >
                                <option value="">Select a client...</option>
                                {clients.map(c => <option key={c.id} value={c.clientName} className="bg-background-dark">{c.clientName}</option>)}
                            </select>
                        )}
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Recipient Email (Auto-filled or Custom)</label>
                        <input
                            aria-label="Recipient Email"
                            title="Recipient Email"
                            placeholder="client@example.com"
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                            type="email"
                            value={recipientEmail}
                            onChange={e => setRecipientEmail(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Invoice Number</label>
                        <input
                            aria-label="Invoice Number"
                            title="Invoice Number"
                            placeholder="Invoice Number"
                            readOnly
                            className="w-full bg-background-dark/50 border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                            type="text"
                            value={invoiceNumber}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Currency</label>
                        <select
                            aria-label="Select Currency"
                            title="Select Currency"
                            value={currency}
                            onChange={(e) => setCurrency(e.target.value)}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                        >
                            <option value="PKR">PKR (Pakistani Rupee)</option>
                            <option value="USD">USD (US Dollar)</option>
                            <option value="EUR">EUR (Euro)</option>
                            <option value="GBP">GBP (British Pound)</option>
                        </select>
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Tax Rate (%)</label>
                        <input
                            aria-label="Tax Rate Percentage"
                            title="Tax Rate Percentage"
                            placeholder="Tax Rate"
                            type="number"
                            value={taxRate}
                            onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Billing Address</label>
                    <textarea
                        aria-label="Billing Address"
                        title="Billing Address"
                        placeholder="Billing Address"
                        className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all resize-none"
                        rows={2}
                        value={billingAddress}
                        onChange={(e) => setBillingAddress(e.target.value)}
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Issue Date</label>
                        <input
                            aria-label="Issue Date"
                            title="Issue Date"
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                            type="date"
                            value={issueDate}
                            onChange={(e) => setIssueDate(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Due Date</label>
                        <input
                            aria-label="Due Date"
                            title="Due Date"
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all outline-none"
                            type="date"
                            value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)}
                        />
                    </div>
                </div>

                {/* Scheduling Section */}
                <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-primary text-sm">schedule</span>
                            <span className="text-[10px] font-black uppercase tracking-widest text-slate-100">Schedule Invoice</span>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" className="sr-only peer" checked={isScheduled} onChange={e => setIsScheduled(e.target.checked)} aria-label="Schedule Invoice" title="Schedule Invoice" />
                            <div className="w-8 h-4 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary"></div>
                        </label>
                    </div>

                    {isScheduled && (
                        <div className="animate-in slide-in-from-top-2 duration-300">
                            <input
                                aria-label="Scheduled Date"
                                type="date"
                                value={scheduledDate}
                                onChange={e => setScheduledDate(e.target.value)}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-primary transition-all"
                            />
                        </div>
                    )}

                    <div className="border-t border-white/5 pt-4">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-sm">repeat</span>
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-100">Recurring Project</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} aria-label="Recurring Project" title="Recurring Project" />
                                <div className="w-8 h-4 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>
                        
                        {isRecurring && (
                            <div className="animate-in slide-in-from-top-2 duration-300">
                                <select
                                    aria-label="Recurring Interval"
                                    value={recurringInterval}
                                    onChange={e => setRecurringInterval(e.target.value)}
                                    className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-primary transition-all"
                                >
                                    <option value="None">No Repeat</option>
                                    <option value="Daily">Every Day</option>
                                    <option value="Weekly">Every Week</option>
                                    <option value="Monthly">Every Month</option>
                                    <option value="Quarterly">Every Quarter</option>
                                    <option value="Yearly">Every Year</option>
                                </select>
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-6 pt-6 border-t border-white/5">
                    <div className="flex justify-between items-center">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Line Items</label>
                        <button
                            type="button"
                            onClick={addLineItem}
                            className="text-primary hover:text-white transition-colors flex items-center gap-1 text-[10px] font-black uppercase tracking-widest"
                        >
                            <span className="material-symbols-outlined text-sm">add_circle</span> Add Item
                        </button>
                    </div>

                    <div className="space-y-3">
                        {lineItems.map((item, idx) => (
                            <div key={idx} className="flex gap-3 items-start group">
                                <input
                                    aria-label={`Item ${idx + 1} description`}
                                    title={`Item ${idx + 1} description`}
                                    className="flex-1 bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 focus:ring-1 focus:ring-primary transition-all"
                                    placeholder="Item description..."
                                    value={item.description}
                                    onChange={(e) => updateLineItem(idx, 'description', e.target.value)}
                                />
                                <input
                                    aria-label={`Item ${idx + 1} quantity`}
                                    title={`Item ${idx + 1} quantity`}
                                    className="w-20 bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 text-center"
                                    type="number"
                                    placeholder="Qty"
                                    value={item.qty}
                                    onChange={(e) => updateLineItem(idx, 'qty', parseInt(e.target.value) || 0)}
                                />
                                <input
                                    aria-label={`Item ${idx + 1} price`}
                                    title={`Item ${idx + 1} price`}
                                    className="w-32 bg-background-dark border border-white/10 rounded-lg px-4 py-2.5 text-sm text-slate-200 text-right"
                                    type="number"
                                    placeholder="Price"
                                    value={item.price}
                                    onChange={(e) => updateLineItem(idx, 'price', parseFloat(e.target.value) || 0)}
                                />
                                <button
                                    type="button"
                                    onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                                    className="p-2.5 text-slate-600 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                                >
                                    <span className="material-symbols-outlined text-sm">remove_circle</span>
                                </button>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="pt-6 border-t border-white/5">
                    <div className="flex justify-between items-center mb-6">
                        <div className="text-slate-500">
                            <p className="text-[10px] font-black uppercase tracking-widest">Total Amount</p>
                            <p className="text-xs">{currency} {(lineItems.reduce((acc, i) => acc + (i.qty * i.price), 0) * (1 + taxRate/100)).toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Estimated PKR</p>
                            <p className="text-2xl font-black text-primary">
                                {formatPKR(lineItems.reduce((acc, i) => acc + (i.qty * i.price), 0) * (1 + taxRate/100) * (currency === 'PKR' ? 1 : 279.5))}
                            </p>
                        </div>
                    </div>
                    <button type="submit" className="w-full bg-primary text-background-dark font-black py-4 rounded-xl shadow-xl shadow-primary/20 hover:scale-[1.01] transition-all uppercase tracking-widest">
                        {editingInvoice ? 'Update' : 'Finalize & Generate'} Invoice
                    </button>
                </div>
            </form>
        </div>
    );
}

function FinanceEntryModal({ onClose, onRefresh, currentMain, entry }: {
    onClose: () => void,
    onRefresh: () => void,
    currentMain: string,
    entry?: Transaction | null
}) {
    const [amount, setAmount] = useState(entry?.amount.toString() || "");
    const [description, setDescription] = useState(entry?.description || "");
    const [recipientEmail, setRecipientEmail] = useState(entry?.recipientEmail || "");
    const [date, setDate] = useState(entry?.date ? new Date(entry.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]);
    const [activeMainType, setActiveMainType] = useState(entry?.mainType || currentMain);
    const [units, setUnits] = useState(entry?.units?.toString() || "1");

    
    const [categories, setCategories] = useState<MetaCategory[]>([]);
    const [subcategories, setSubcategories] = useState<MetaSubcategory[]>([]);
    const [loadingCategories, setLoadingCategories] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    
    const [selectedCategory, setSelectedCategory] = useState<string>(() => {
        if (!entry?.categoryId) return "";
        return typeof entry.categoryId === 'object' ? entry.categoryId.id.toString() : entry.categoryId.toString();
    });
    const [selectedSubcategory, setSelectedSubcategory] = useState<string>(() => {
        if (!entry?.subcategoryId) return "";
        return typeof entry.subcategoryId === 'object' ? entry.subcategoryId.id.toString() : entry.subcategoryId.toString();
    });

    // Scheduling State
    const [isScheduled, setIsScheduled] = useState(entry?.isScheduled || false);
    const [scheduledDate, setScheduledDate] = useState(entry?.scheduledDate ? new Date(entry.scheduledDate).toISOString().split('T')[0] : "");
    const [isRecurring, setIsRecurring] = useState(entry?.isRecurring || false);
    const [recurringInterval, setRecurringInterval] = useState(entry?.recurringInterval || "None");

    useEffect(() => {
        const fetchCategories = async () => {
            setLoadingCategories(true);
            setError("");
            try {
                const data = await financeService.getCategories(activeMainType);
                setCategories(data);
            } catch (err) {
                console.error("Category fetch error:", err);
                setError("Could not load categories. Please check your connection.");
            } finally {
                setLoadingCategories(false);
            }
        };
        fetchCategories();
    }, [activeMainType]);


    useEffect(() => {
        if (selectedCategory) {
            const fetchSubs = async () => {
                try {
                    const data = await financeService.getSubcategories(parseInt(selectedCategory));
                    setSubcategories(data as unknown as MetaSubcategory[]);
                } catch (err) {
                    console.error("Subcategory fetch error:", err);
                }
            };
            fetchSubs();
        } else {
            setSubcategories([]);
        }
    }, [selectedCategory]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        setError("");
        try {
            const payload = {
                amount: parseFloat(amount),
                description,
                date,
                categoryId: parseInt(selectedCategory),
                subcategoryId: parseInt(selectedSubcategory),
                mainType: activeMainType,
                units: parseFloat(units) || 1,
                recipientEmail,
                isScheduled,
                scheduledDate: isScheduled ? scheduledDate : undefined,
                isRecurring,
                recurringInterval: isRecurring ? recurringInterval : 'None'
            };

            if (entry) {
                await financeService.updateEntry(entry.id, payload);
            } else {
                await financeService.createEntry(payload);
            }

            onRefresh();
            onClose();
        } catch (err: unknown) {
            console.error("Submit error:", err);
            setError(getErrorMessage(err));
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-background-dark/80 backdrop-blur-sm overflow-y-auto py-8">
            <div className="w-full max-w-lg bg-panel-dark border border-white/10 rounded-2xl shadow-2xl animate-in zoom-in-95 duration-200">

                <div className="p-6 border-b border-white/5 flex items-center justify-between">
                    <h3 className="text-lg font-bold text-slate-100">{entry ? 'Edit' : 'New'} Financial Entry</h3>
                    <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors"><span className="material-symbols-outlined">close</span></button>
                </div>
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    {error && (
                        <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-500 text-xs font-bold animate-in fade-in slide-in-from-top-1">
                            <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-sm">error</span>
                                {error}
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Transaction Type</label>
                            <select
                                required
                                value={activeMainType}
                                onChange={e => {
                                    setActiveMainType(e.target.value);
                                    setSelectedCategory("");
                                    setSelectedSubcategory("");
                                }}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none cursor-pointer"
                                aria-label="Select Transaction Type"
                                title="Select Transaction Type"
                            >
                                {['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].map(type => (
                                    <option key={type} value={type}>{type}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Number of Units</label>
                            <input
                                required
                                value={units}
                                onChange={e => setUnits(e.target.value)}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                                type="number"
                                step="any"
                                min="0"
                                placeholder="1"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">

                        <div className="space-y-2 min-w-0">
                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Amount (PKR)</label>
                            <input
                                required
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                                type="number"
                                placeholder="0.00"
                            />
                        </div>
                        <div className="space-y-2 min-w-0">

                            <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Date</label>
                            <input
                                required
                                value={date}
                                onChange={e => setDate(e.target.value)}
                                className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                                type="date"
                                aria-label="Transaction Date"
                                title="Transaction Date"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Category</label>
                        <select
                            required
                            value={selectedCategory}
                            onChange={e => {
                                const val = e.target.value;
                                setSelectedCategory(val);
                                if (!val) setSubcategories([]);
                            }}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                            aria-label="Select Category"
                            title="Select Category"
                        >
                            <option value="">Select Category</option>
                            {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Subcategory</label>
                        <select
                            required
                            value={selectedSubcategory}
                            onChange={e => setSelectedSubcategory(e.target.value)}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                            aria-label="Select Subcategory"
                            title="Select Subcategory"
                        >
                            <option value="">Select Subcategory</option>
                            {subcategories.map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Recipient Email (Optional)</label>
                        <input
                            value={recipientEmail}
                            onChange={e => setRecipientEmail(e.target.value)}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none"
                            type="email"
                            placeholder="recipient@example.com"
                            aria-label="Recipient Email"
                            title="Recipient Email"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">Description</label>
                        <textarea
                            required
                            value={description}
                            onChange={e => setDescription(e.target.value)}
                            className="w-full bg-background-dark border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary outline-none h-24 resize-none"
                            placeholder="Transactional details..."
                        />
                    </div>

                    {/* Scheduling Section */}
                    <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span className="material-symbols-outlined text-primary text-sm">schedule</span>
                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-100">Schedule Entry</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" className="sr-only peer" checked={isScheduled} onChange={e => setIsScheduled(e.target.checked)} aria-label="Schedule Entry" title="Schedule Entry" />
                                <div className="w-8 h-4 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary"></div>
                            </label>
                        </div>

                        {isScheduled && (
                            <div className="animate-in slide-in-from-top-2 duration-300">
                                <input
                                    aria-label="Scheduled Date"
                                    type="date"
                                    value={scheduledDate}
                                    onChange={e => setScheduledDate(e.target.value)}
                                    className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-primary transition-all"
                                />
                            </div>
                        )}

                        <div className="border-t border-white/5 pt-4">
                            <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary text-sm">repeat</span>
                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-100">Recurring Transaction</span>
                                </div>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" className="sr-only peer" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} aria-label="Recurring Transaction" title="Recurring Transaction" />
                                    <div className="w-8 h-4 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-slate-400 after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-primary"></div>
                                </label>
                            </div>
                            
                            {isRecurring && (
                                <div className="animate-in slide-in-from-top-2 duration-300">
                                    <select
                                        aria-label="Recurring Interval"
                                        value={recurringInterval}
                                        onChange={e => setRecurringInterval(e.target.value)}
                                        className="w-full bg-background-dark border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-200 outline-none focus:border-primary transition-all"
                                    >
                                        <option value="None">No Repeat</option>
                                        <option value="Daily">Every Day</option>
                                        <option value="Weekly">Every Week</option>
                                        <option value="Monthly">Every Month</option>
                                        <option value="Quarterly">Every Quarter</option>
                                        <option value="Yearly">Every Year</option>
                                    </select>
                                </div>
                            )}
                        </div>
                    </div>

                    <button 
                        type="submit" 
                        disabled={isSubmitting || loadingCategories}
                        className={`w-full bg-primary text-background-dark font-black py-4 rounded-xl shadow-xl shadow-primary/20 hover:scale-[1.01] transition-all uppercase tracking-widest flex items-center justify-center gap-2 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                        {isSubmitting ? (
                            <>
                                <div className="size-4 border-2 border-background-dark border-t-transparent rounded-full animate-spin"></div>
                                Processing...
                            </>
                        ) : (
                            <>
                                {entry ? 'Save Changes' : 'Record Transaction'}
                                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
