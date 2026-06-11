"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { clientService } from "@/services/clientService";

interface Client {
    id: number;
    clientName: string;
    companyName?: string;
    email: string;
    phone: string;
    status: string;
    clientType: string;
    createdDate?: string;
}

export default function ClientManagementPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [clients, setClients] = useState<Client[]>([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [emailSearch, setEmailSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");
    
    
    const fetchClients = async () => {
        try {
            const data = await clientService.getAllClients();
            setClients(data);
        } catch (error) {
            console.error("Error fetching clients:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = typeof window !== 'undefined' ? localStorage.getItem("token") : null;
        if (!token) {
            router.push("/");
            return;
        }
        fetchClients();
    }, [router]);

    
    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this client?")) return;
        try {
            await clientService.deleteClient(Number(id));
            setClients(prev => prev.filter(c => c.id !== Number(id)));
        } catch (error) {
            console.error("Error deleting client:", error);
            alert("Error connecting to server.");
        }
    };

    const handleEdit = (id: string) => {
        router.push(`/clients/edit/${id}`);
    };

    const filteredClients = clients.filter(client => {
        const matchesName = client.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (client.companyName && client.companyName.toLowerCase().includes(searchTerm.toLowerCase()));
        const matchesEmail = client.email.toLowerCase().includes(emailSearch.toLowerCase());
        const matchesStatus = statusFilter === "All" || client.status === statusFilter;
        return matchesName && matchesEmail && matchesStatus;
    });

    const activeCount = clients.filter(c => c.status === 'Active').length;
    const inactiveCount = clients.filter(c => c.status === 'Inactive').length;

    if (loading) {
        return (
            <div className="h-screen bg-[#080808] flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden bg-[#080808] text-slate-100">
            {/* Sidebar Navigation */}
            <Sidebar />

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden bg-[#080808]">
                {/* Header */}
                <header className="h-16 shrink-0 border-b border-white/10 flex items-center justify-between px-8 bg-[#080808]/50 backdrop-blur-md sticky top-0 z-10">
                    <div>
                        <h2 className="text-xl font-black text-slate-100 uppercase tracking-tight">Client Management</h2>
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mt-1">Enterprise Customer Database</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <button
                            className="bg-primary hover:bg-primary/90 text-[#080808] font-black py-2 px-6 rounded-lg flex items-center gap-2 transition-all shadow-lg shadow-primary/20 active:scale-[0.98]"
                            onClick={() => router.push("/finance/billing/add")}
                        >
                            <span className="material-symbols-outlined font-bold">person_add</span>
                            <span className="text-sm">Add New Client</span>
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    {/* Summary Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                        <SummaryCard title="Total Clients" value={clients.length.toString()} icon="groups" color="text-info" />
                        <SummaryCard title="Active Clients" value={activeCount.toString()} icon="check_circle" color="text-emerald-500" />
                        <SummaryCard title="Inactive Clients" value={inactiveCount.toString()} icon="cancel" color="text-rose-500" />
                    </div>

                    {/* Filters & Search */}
                    <div className="bg-white/5 p-6 rounded-2xl border border-white/10 mb-8 flex flex-wrap gap-4 items-end hover:border-white/20 transition-all">
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Search Client / Company</label>
                            <div className="relative">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg">search</span>
                                <input
                                    type="text"
                                    placeholder="Enter name or company..."
                                    className="w-full bg-[#080808] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary focus:border-primary transition-all outline-none placeholder:text-slate-800"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex-1 min-w-[200px]">
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Search Email</label>
                            <div className="relative">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-lg">mail</span>
                                <input
                                    type="text"
                                    placeholder="Enter email address..."
                                    className="w-full bg-[#080808] border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary focus:border-primary transition-all outline-none placeholder:text-slate-800"
                                    value={emailSearch}
                                    onChange={(e) => setEmailSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="w-full md:w-48">
                            <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 leading-none">Status</label>
                            <select
                                className="w-full bg-[#080808] border border-white/10 rounded-lg px-4 py-2 text-sm text-slate-100 focus:ring-1 focus:ring-primary focus:border-primary transition-all outline-none appearance-none cursor-pointer"
                                value={statusFilter}
                                onChange={(e) => setStatusFilter(e.target.value)}
                                aria-label="Filter by Status"
                            >
                                <option value="All">All statuses</option>
                                <option value="Active">Active only</option>
                                <option value="Inactive">Inactive only</option>
                            </select>
                        </div>
                    </div>

                    {/* Data Table */}
                    <div className="bg-white/5 rounded-2xl border border-white/10 overflow-hidden hover:border-white/20 transition-all">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-white/[0.02] border-b border-white/10 text-slate-500 uppercase text-[10px] font-black tracking-widest">
                                    <tr>
                                        <th className="px-6 py-5">Client ID</th>
                                        <th className="px-6 py-5">Client Name</th>
                                        <th className="px-6 py-5">Company Name</th>
                                        <th className="px-6 py-5">Email</th>
                                        <th className="px-6 py-5">Phone Number</th>
                                        <th className="px-6 py-5">Status</th>
                                        <th className="px-6 py-5">Type</th>
                                        <th className="px-6 py-5 text-center">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5 text-sm">
                                    {filteredClients.length > 0 ? (
                                        filteredClients.map((client) => (
                                            <ClientRow
                                                key={client.id}
                                                id={`#C-${client.id.toString().padStart(4, '0')}`}
                                                name={client.clientName}
                                                company={client.companyName || "N/A"}
                                                email={client.email}
                                                phone={client.phone}
                                                status={client.status}
                                                type={client.clientType}
                                                onDelete={() => handleDelete(client.id.toString())}
                                                onEdit={() => handleEdit(client.id.toString())}
                                            />
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={8} className="px-6 py-12 text-center text-slate-600 italic">
                                                No clients found matching your search.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                        {/* Pagination */}
                        <div className="px-6 py-4 bg-white/[0.02] border-t border-white/10 flex items-center justify-between">
                            <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Showing {filteredClients.length} entries</p>
                            <div className="flex gap-2">
                                <button className="p-1 border border-white/10 rounded-lg hover:bg-white/5 text-slate-500 disabled:opacity-30" disabled>
                                    <span className="material-symbols-outlined text-sm">chevron_left</span>
                                </button>
                                <button className="size-8 flex items-center justify-center bg-primary text-[#080808] text-xs font-black rounded-lg">1</button>
                                <button className="p-1 border border-white/10 rounded-lg hover:bg-white/5 text-slate-500">
                                    <span className="material-symbols-outlined text-sm">chevron_right</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function SummaryCard({ title, value, icon, color, glow }: { title: string, value: string, icon: string, color: string, glow?: string }) {
    return (
        <div className={`bg-white/5 p-6 rounded-2xl border border-white/10 shadow-sm flex items-center gap-5 transition-all hover:translate-y-[-2px] hover:border-white/20 ${glow || ""}`}>
            <div className={`size-12 rounded-xl bg-white/[0.03] flex items-center justify-center shrink-0 border border-white/5`}>
                <span className={`material-symbols-outlined text-2xl ${color}`}>{icon}</span>
            </div>
            <div>
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest leading-none">{title}</p>
                <p className="text-xl font-bold text-slate-100 mt-2 tracking-tight">{value}</p>
            </div>
        </div>
    );
}

function ClientRow({ id, name, company, email, phone, status, type, onDelete, onEdit }: { id: string, name: string, company: string, email: string, phone: string, status: string, type: string, onDelete: () => void, onEdit: () => void }) {
    return (
        <tr className="hover:bg-white/[0.02] transition-colors group">
            <td className="px-6 py-4 font-mono text-[10px] text-slate-500">{id}</td>
            <td className="px-6 py-4 font-bold text-slate-100">{name}</td>
            <td className="px-6 py-4 text-slate-400">{company}</td>
            <td className="px-6 py-4 text-slate-400">{email}</td>
            <td className="px-6 py-4 text-slate-400">{phone}</td>
            <td className="px-6 py-4">
                <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${status === 'Active' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                    {status}
                </span>
            </td>
            <td className="px-6 py-4">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{type}</span>
            </td>
            <td className="px-6 py-4">
                <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button className="p-1.5 text-primary hover:bg-primary/10 rounded-lg transition-colors" title="Edit" onClick={onEdit}>
                        <span className="material-symbols-outlined text-lg">edit</span>
                    </button>
                    <button className="p-1.5 text-rose-500 hover:bg-rose-500/10 rounded-lg transition-colors" title="Delete" onClick={onDelete}>
                        <span className="material-symbols-outlined text-lg">delete</span>
                    </button>
                </div>
            </td>
        </tr>
    );
}
