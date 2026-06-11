"use client";
import Sidebar from "@/components/Sidebar";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { assetService } from "@/services/assetService";
import { employeeService } from "@/services/employeeService";

interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    department: string;
}


interface AssetCategory {
    id: number;
    category_name: string;
}

interface Asset {
    id: number;
    asset_name: string;
    category_id: AssetCategory;
    description?: string;
    purchase_date?: string;
    purchase_price?: number;
    location?: string;
    assigned_to?: Employee;
    notes?: string;
}

export default function HRAssetsPage() {
    const [loading, setLoading] = useState(true);

    // Data State
    const [assets, setAssets] = useState<Asset[]>([]);
    const [categories, setCategories] = useState<AssetCategory[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);

    // Filters
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("All Categories");

    // Modal State
    const [showModal, setShowModal] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Form State
    const [formData, setFormData] = useState({
        asset_name: "",
        category_id: "",
        description: "",
        purchase_date: "",
        purchase_price: "",
        location: "",
        assigned_to: "",
        notes: ""
    });

    // Custom Category State
    const [showCategoryModal, setShowCategoryModal] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState("");
    const [isSubmittingCategory, setIsSubmittingCategory] = useState(false);

    // Quick Add Employee State
    const [showEmployeeModal, setShowEmployeeModal] = useState(false);
    const [isSubmittingEmployee, setIsSubmittingEmployee] = useState(false);
    const [newPersonName, setNewPersonName] = useState("");

    const fetchDashboardData = useCallback(async () => {
        try {
            const [assetsData, categoriesData, empData] = await Promise.all([
                assetService.getAssets(),
                assetService.getCategories(),
                employeeService.getAllEmployees()
            ]);

            setAssets(assetsData);
            setCategories(categoriesData);
            setEmployees(empData);
        } catch (error) {
            console.error("Error fetching HR asset data:", error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        setLoading(true);
        fetchDashboardData();
    }, [fetchDashboardData]);

    const filteredAssets = useMemo(() => {
        return assets.filter(asset => {
            const searchMatch =
                asset.asset_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                asset.assigned_to?.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                asset.assigned_to?.lastName?.toLowerCase().includes(searchQuery.toLowerCase());

            const categoryMatch = selectedCategory === "All Categories" || asset.category_id?.category_name === selectedCategory;

            return searchMatch && categoryMatch;
        });
    }, [assets, searchQuery, selectedCategory]);

    const handleOpenModal = (asset?: Asset) => {
        if (asset) {
            setEditingId(asset.id);
            setFormData({
                asset_name: asset.asset_name || "",
                category_id: asset.category_id?.id.toString() || "",
                description: asset.description || "",
                purchase_date: asset.purchase_date || "",
                purchase_price: asset.purchase_price ? asset.purchase_price.toString() : "",
                location: asset.location || "",
                assigned_to: asset.assigned_to?.id.toString() || "",
                notes: asset.notes || ""
            });
        } else {
            setEditingId(null);
            setFormData({
                asset_name: "",
                category_id: "",
                description: "",
                purchase_date: "",
                purchase_price: "",
                location: "",
                assigned_to: "",
                notes: ""
            });
        }
        setShowModal(true);
    };

    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this asset?")) return;
        try {
            await assetService.deleteAsset(id);
            setAssets(prev => prev.filter(a => a.id !== id));
        } catch (error) {
            console.error("Error deleting asset:", error);
        }
    };

    const handleFormSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            // Clean up empty fields
            const payload: Record<string, string> = { ...formData };
            if (!payload.assigned_to) delete payload.assigned_to;
            if (payload.purchase_price) payload.purchase_price = payload.purchase_price.toString();

            if (editingId) {
                await assetService.updateAsset(editingId, payload);
            } else {
                await assetService.createAsset(payload);
            }

            setShowModal(false);
            fetchDashboardData();
        } catch (error) {
            const axiosError = error as { response?: { data?: { message?: string } }; message?: string };
            console.error("Error saving asset:", axiosError);
            alert(axiosError.response?.data?.message || axiosError.message || "An error occurred while saving.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAddCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        setIsSubmittingCategory(true);
        try {
            const newCat = await assetService.createCategory({ category_name: newCategoryName.trim() });
            setCategories(prev => [...prev, newCat].sort((a, b) => a.category_name.localeCompare(b.category_name)));
            setFormData(prev => ({ ...prev, category_id: newCat.id.toString() }));
            setShowCategoryModal(false);
            setNewCategoryName("");
        } catch (error) {
            const axiosError = error as { response?: { data?: { message?: string } } };
            console.error("Error adding category:", axiosError);
            alert(axiosError.response?.data?.message || "Failed to add category.");
        } finally {
            setIsSubmittingCategory(false);
        }
    };

    const handleAddQuickEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newPersonName.trim()) return;
        
        setIsSubmittingEmployee(true);
        try {
            const parts = newPersonName.trim().split(" ");
            const firstName = parts[0] || "Unknown";
            const lastName = parts.length > 1 ? parts.slice(1).join(" ") : "";
            const emailToUse = `user_${Date.now()}@external.acme.com`;
            
            const newEmp = await employeeService.createEmployee({
                firstName,
                lastName,
                email: emailToUse,
                department: "External",
                role: "Contractor"
            });
            
            setEmployees(prev => [...prev, newEmp as Employee].sort((a, b) => a.firstName.localeCompare(b.firstName)));
            setFormData(prev => ({ ...prev, assigned_to: newEmp.id.toString() }));
            setShowEmployeeModal(false);
            setNewPersonName("");
        } catch (error) {
            const axiosError = error as { response?: { data?: { message?: string } } };
            console.error("Error adding employee:", axiosError);
            alert(axiosError.response?.data?.message || "Failed to create quick person.");
        } finally {
            setIsSubmittingEmployee(false);
        }
    };

    

    
    return (
        <div className="flex h-screen bg-[#080808] text-white overflow-hidden font-sans">
            {/* Sidebar */}
            <Sidebar />

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto w-full relative">
                <div className="absolute top-0 inset-x-0 h-96 bg-gradient-to-b from-[#19A4FF]/5 to-transparent pointer-events-none"></div>

                <div className="p-8 max-w-7xl mx-auto min-h-full flex flex-col relative z-10">
                    {/* Header */}
                    <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-white mb-1 drop-shadow-sm">HR Book</h1>
                            <p className="text-[#8E8E8E] text-sm font-medium">Track internal property and employee assignments.</p>
                        </div>
                        <button onClick={() => handleOpenModal()} className="bg-[#FF7615] hover:bg-[#E66A13] text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-[#FF7615]/20 transition-all flex items-center gap-2 hover-lift glow-orange text-sm">
                            <span className="material-symbols-outlined text-[20px]">add</span>
                            Add New Asset
                        </button>
                    </header>

                    {/* Filter Bar */}
                    <div className="bg-[#121212] p-4 rounded-xl border border-[#1F1F1F] mb-6 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                        <div className="flex-1 w-full relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8E8E]">search</span>
                            <input
                                type="text"
                                placeholder="Search assets or employees..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#19A4FF] transition-colors placeholder:text-[#8E8E8E]"
                            />
                        </div>
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="relative min-w-[200px]">
                                <select
                                    title="Filter by Category"
                                    className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg pl-4 pr-10 py-2.5 text-sm text-white appearance-none focus:outline-none focus:border-[#19A4FF] transition-colors cursor-pointer"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                >
                                    <option value="All Categories">All Categories</option>
                                    {categories.map(cat => (
                                        <option key={cat.id} value={cat.category_name}>{cat.category_name}</option>
                                    ))}
                                </select>
                                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8E8E] pointer-events-none">expand_more</span>
                            </div>
                        </div>
                    </div>

                    {/* Asset Table */}
                    <section className="bg-[#121212] border border-[#1F1F1F] rounded-2xl shadow-xl overflow-hidden flex-1 flex flex-col min-h-0 bg-opacity-80 backdrop-blur-sm">
                        <div className="overflow-x-auto flex-1">
                            <table className="w-full text-left border-collapse whitespace-nowrap">
                                <thead>
                                    <tr className="bg-[#080808]/50 border-b border-[#1F1F1F]">
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Asset Name</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Category</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Purchase Date</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Price (PKR)</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Location</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Assigned To</th>
                                        <th className="px-6 py-4 text-xs font-semibold text-[#8E8E8E] uppercase tracking-wider">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1F1F1F]/50">
                                    {loading ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-[#8E8E8E]">Loading assets...</td></tr>
                                    ) : filteredAssets.length === 0 ? (
                                        <tr><td colSpan={7} className="text-center py-8 text-[#8E8E8E]">No assets found.</td></tr>
                                    ) : (
                                        filteredAssets.map((asset) => (
                                            <tr key={asset.id} className="hover-lift transition-all group">
                                                <td className="px-6 py-4 font-medium text-white">{asset.asset_name}</td>
                                                <td className="px-6 py-4 text-sm text-[#8E8E8E]">
                                                    <div className="flex flex-col gap-1 items-start">
                                                        <span className="bg-[#19A4FF]/10 text-[#19A4FF] px-2.5 py-1 rounded-md text-xs font-medium">
                                                            {asset.category_id?.category_name || "Uncategorized"}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 text-sm text-[#8E8E8E]">{asset.purchase_date || "—"}</td>
                                                <td className="px-6 py-4 text-sm text-[#8E8E8E]">
                                                    {asset.purchase_price ? `Rs ${asset.purchase_price.toLocaleString()}` : "—"}
                                                </td>
                                                <td className="px-6 py-4 text-sm text-[#8E8E8E]">{asset.location || "—"}</td>
                                                <td className="px-6 py-4">
                                                    {asset.assigned_to ? (
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-6 h-6 rounded-full bg-[#1A1A1A] border border-[#1F1F1F] flex items-center justify-center text-[10px] font-bold text-[#8E8E8E]">
                                                                {(asset.assigned_to.firstName?.[0] || "") + (asset.assigned_to.lastName?.[0] || "")}
                                                            </div>
                                                            <span className="text-sm text-white">{asset.assigned_to.firstName} {asset.assigned_to.lastName}</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-sm text-[#8E8E8E] italic">Unassigned</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4">
                                                    <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <button onClick={() => handleOpenModal(asset)} className="p-1.5 bg-[#1A1A1A] hover:bg-[#19A4FF]/20 text-[#8E8E8E] hover:text-[#19A4FF] rounded transition-colors" title="Edit Asset">
                                                            <span className="material-symbols-outlined text-[16px]">edit</span>
                                                        </button>
                                                        <button onClick={() => handleDelete(asset.id)} className="p-1.5 bg-[#1A1A1A] hover:bg-red-500/20 text-[#8E8E8E] hover:text-red-500 rounded transition-colors" title="Delete Asset">
                                                            <span className="material-symbols-outlined text-[16px]">delete</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                        <div className="px-6 py-4 border-t border-[#1F1F1F] flex items-center justify-between bg-[#121212]">
                            <p className="text-xs text-[#8E8E8E]">Showing {filteredAssets.length} assets</p>
                        </div>
                    </section>
                </div>
            </main>

            {/* Main Asset Modal */}
            {showModal && (
                <div className="fixed inset-0 bg-black/80 flex items-start justify-center z-50 py-8 px-4 backdrop-blur-sm overflow-y-auto">

                    <div className="bg-[#121212] border border-[#1F1F1F] rounded-2xl shadow-2xl w-full max-w-2xl my-8">
                        <header className="px-6 py-5 border-b border-[#1F1F1F] flex justify-between items-center sticky top-0 bg-[#121212] z-10 rounded-t-2xl">
                            <h2 className="text-xl font-bold text-white">{editingId ? 'Edit Asset' : 'Add New Asset'}</h2>
                            <button onClick={() => setShowModal(false)} className="text-[#8E8E8E] hover:text-white transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </header>

                        <form onSubmit={handleFormSubmit} className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Left Column */}
                                <div className="space-y-4 min-w-0">

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Asset Name *</label>
                                        <input type="text" required value={formData.asset_name} onChange={e => setFormData({ ...formData, asset_name: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors" placeholder="e.g. MacBook Pro M3" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Category *</label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-1 min-w-0">

                                                <select title="Select Category" required value={formData.category_id} onChange={e => setFormData({ ...formData, category_id: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg pl-4 pr-10 py-2.5 text-white appearance-none focus:outline-none focus:border-[#19A4FF] transition-colors cursor-pointer">
                                                    <option value="" disabled>Select a category</option>
                                                    {categories.map(cat => (
                                                        <option key={cat.id} value={cat.id}>{cat.category_name}</option>
                                                    ))}
                                                </select>
                                                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8E8E] pointer-events-none">expand_more</span>
                                            </div>
                                            <button type="button" onClick={() => setShowCategoryModal(true)} className="px-3 bg-[#1A1A1A] border border-[#1F1F1F] hover:border-[#FF7615] hover:text-[#FF7615] rounded-lg transition-colors flex items-center justify-center text-[#8E8E8E]" title="Add New Category">
                                                <span className="material-symbols-outlined text-[20px]">add</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* Subcategory removed as per request */}

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Purchase Date</label>
                                        <input type="date" title="Purchase Date" value={formData.purchase_date} onChange={e => setFormData({ ...formData, purchase_date: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Purchase Price (PKR)</label>
                                        <input type="number" min="0" step="0.01" value={formData.purchase_price} onChange={e => setFormData({ ...formData, purchase_price: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors" placeholder="e.g. 150000" />
                                    </div>
                                </div>

                                {/* Right Column */}
                                <div className="space-y-4 min-w-0">

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Assigned To</label>
                                        <div className="flex gap-2">
                                            <div className="relative flex-1 min-w-0">

                                                <select title="Assign to Employee" value={formData.assigned_to} onChange={e => setFormData({ ...formData, assigned_to: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg pl-4 pr-10 py-2.5 text-white appearance-none focus:outline-none focus:border-[#19A4FF] transition-colors cursor-pointer">
                                                    <option value="">-- Unassigned --</option>
                                                    {employees.map(emp => (
                                                        <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName}</option>
                                                    ))}
                                                </select>
                                                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-[#8E8E8E] pointer-events-none">expand_more</span>
                                            </div>
                                            <button type="button" onClick={() => setShowEmployeeModal(true)} className="px-3 bg-[#1A1A1A] border border-[#1F1F1F] hover:border-[#FF7615] hover:text-[#FF7615] rounded-lg transition-colors flex items-center justify-center text-[#8E8E8E]" title="Add Person / Employee">
                                                <span className="material-symbols-outlined text-[20px]">person_add</span>
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Location</label>
                                        <input type="text" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors" placeholder="e.g. Head Office / Remote" />
                                    </div>

                                    <div>
                                        <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Description</label>
                                        <textarea rows={2} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors resize-none" placeholder="Make, model, serial number..."></textarea>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-[#BBBBBB] mb-1">Internal Notes</label>
                                <textarea rows={2} value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors resize-none" placeholder="Condition, maintenance schedule..."></textarea>
                            </div>

                            <div className="pt-4 border-t border-[#1F1F1F] flex justify-end gap-3">
                                <button type="button" onClick={() => setShowModal(false)} className="px-5 py-2.5 text-sm font-medium text-white bg-[#1A1A1A] border border-[#1F1F1F] hover:bg-[#2A2A2A] rounded-xl transition-colors">
                                    Cancel
                                </button>
                                <button type="submit" disabled={isSubmitting} className={`px-5 py-2.5 text-sm font-bold text-white bg-[#19A4FF] hover:bg-[#128BE0] rounded-xl shadow-lg shadow-[#19A4FF]/20 transition-all ${isSubmitting ? 'opacity-50 cursor-not-allowed' : 'hover-lift'}`}>
                                    {isSubmitting ? 'Saving...' : 'Save Asset'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Sub-modal for New Category */}
            {showCategoryModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
                    <div className="bg-[#121212] border border-[#1F1F1F] rounded-2xl shadow-2xl w-full max-w-sm">
                        <header className="px-6 py-4 border-b border-[#1F1F1F] flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">New Category</h3>
                            <button onClick={() => setShowCategoryModal(false)} className="text-[#8E8E8E] hover:text-white transition-colors">
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </header>
                        <form onSubmit={handleAddCategory} className="p-6">
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-[#BBBBBB] mb-2">Category Name *</label>
                                <input autoFocus type="text" required value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#FF7615] transition-colors" placeholder="e.g. Mobile Devices" />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button type="button" onClick={() => setShowCategoryModal(false)} className="px-4 py-2 text-sm font-medium text-white hover:bg-[#1A1A1A] rounded-lg transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmittingCategory} className={`px-4 py-2 text-sm font-bold text-white bg-[#FF7615] hover:bg-[#E66A13] rounded-lg transition-colors ${isSubmittingCategory ? 'opacity-50' : ''}`}>
                                    {isSubmittingCategory ? 'Adding...' : 'Add'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Sub-modal for Quick Add Person */}
            {showEmployeeModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4 backdrop-blur-sm">
                    <div className="bg-[#121212] border border-[#1F1F1F] rounded-2xl shadow-2xl w-full max-w-sm">
                        <header className="px-6 py-4 border-b border-[#1F1F1F] flex justify-between items-center">
                            <h3 className="text-lg font-bold text-white">Quick Add Person</h3>
                            <button onClick={() => setShowEmployeeModal(false)} className="text-[#8E8E8E] hover:text-white transition-colors">
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </header>
                        <form onSubmit={handleAddQuickEmployee} className="p-6">
                            <div className="mb-6">
                                <label className="block text-sm font-medium text-[#BBBBBB] mb-2">Full Name *</label>
                                <input autoFocus type="text" required value={newPersonName} onChange={e => setNewPersonName(e.target.value)} className="w-full bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg px-4 py-2.5 text-white focus:outline-none focus:border-[#19A4FF] transition-colors" placeholder="e.g. John Doe" />
                            </div>
                            <div className="flex justify-end gap-3">
                                <button type="button" onClick={() => setShowEmployeeModal(false)} className="px-4 py-2 text-sm font-medium text-white hover:bg-[#1A1A1A] rounded-lg transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmittingEmployee} className={`px-4 py-2 text-sm font-bold text-white bg-[#19A4FF] hover:bg-[#128BE0] rounded-lg shadow-lg shadow-[#19A4FF]/20 transition-colors ${isSubmittingEmployee ? 'opacity-50' : ''}`}>
                                    {isSubmittingEmployee ? 'Saving...' : 'Add & Assign'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

    
        </div>
    );
}
