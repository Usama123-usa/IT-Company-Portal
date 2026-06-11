"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { reportService } from "@/services/reportService";
import { assetService } from "@/services/assetService";
import { financeService } from "@/services/financeService";
import { invoiceService } from "@/services/invoiceService";

// --- Types ---
interface Asset {
    id: number;
    asset_name: string;
    description: string;
    serial_number: string;
    category_id: { id?: number, category_name: string };
    subcategory_id?: { id?: number, subcategory_name: string };
    assigned_to?: { firstName: string, lastName: string };
    status: string;
    purchase_date?: string;
    purchase_price?: number;
    location?: string;
}

interface Invoice {
    id: number;
    invoiceNumber: string;
    clientName: string;
    issueDate: string;
    dueDate: string;
    totalAmount: number;
    currency: string;
    status: string;
}

interface Transaction {
    id: number;
    date: string;
    description: string;
    amount: number;
    categoryId: { id?: number, name: string };
    subcategoryId?: { id?: number, name: string };
    mainType: string;
}

interface AttendanceReport {
    employee: {
        id: number;
        employee_id: string;
        name: string;
        department: string;
        baseSalary?: number;
        accountNumber?: string;
        iban?: string;
        totalWorkingDays: number;
    };
    present: number;
    halfLeave: number;
    holidayCount: number;
    leave: number;
    absent: number;
}

type ReportType = 'Attendance' | 'HR Book' | 'Assets' | 'Invoices' | 'Liabilities' | 'Expenses' | 'Revenue' | 'Equity';
type ReportData = Asset | Invoice | Transaction | AttendanceReport;


export default function ReportsPage() {
    const router = useRouter();
    const { isAuthenticated, loading: authLoading } = useAuth();
    
    const [selectedReport, setSelectedReport] = useState<ReportType>('Attendance');
    const [data, setData] = useState<ReportData[]>([]);
    const [loading, setLoading] = useState(false);

    // New Filter State
    const [categories, setCategories] = useState<{id: string, name: string}[]>([]);
    const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>("All Categories");
    const [durationFilter, setDurationFilter] = useState<string>("1 Year");
    const [customStartDate, setCustomStartDate] = useState<string>("");
    const [customEndDate, setCustomEndDate] = useState<string>("");

    // Attendance specific filters
    const [month, setMonth] = useState<number>(new Date().getMonth() + 1);
    const [year, setYear] = useState<number>(new Date().getFullYear());
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text).then(() => {
            showToast("IBAN copied to clipboard", "success");
        }).catch(() => {
            showToast("Failed to copy IBAN", "error");
        });
    };

    useEffect(() => {
        if (!authLoading && !isAuthenticated) {
            router.push('/');
        }
    }, [isAuthenticated, authLoading, router]);

    useEffect(() => {
        if (isAuthenticated) {
            fetchReportData();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedReport, month, year, isAuthenticated]);

    // Fetch Categories based on selected tab
    useEffect(() => {
        const fetchCategories = async () => {
            if (!isAuthenticated) return;
            try {
                if (selectedReport === 'HR Book') {
                    const json = await assetService.getCategories();
                    setCategories(json.map((c: { id: number, category_name: string }) => ({ id: c.id.toString(), name: c.category_name })));
                } else if (['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport)) {
                    const json = await financeService.getCategories();
                    const filteredCats = json.filter((c: { mainType: string }) => c.mainType === selectedReport);
                    setCategories(filteredCats.map((c: { id: number, name: string }) => ({ id: c.id.toString(), name: c.name })));
                } else {
                    setCategories([]); 
                }
                setSelectedCategoryFilter("All Categories"); 
            } catch (error) {
                console.error("Error fetching categories:", error);
            }
        };
        fetchCategories();
    }, [selectedReport, isAuthenticated]);

    const fetchReportData = async () => {
        setLoading(true);
        try {
            if (selectedReport === 'Attendance') {
                const json = await reportService.getAttendanceReport({ month, year });
                setData(json.report || []);
            } else if (selectedReport === 'HR Book') {
                const json = await assetService.getAssets();
                setData(json || []);
            } else if (selectedReport === 'Invoices') {
                const invoices = await invoiceService.getAllInvoices({});
                setData(invoices || []);
            } else if (['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport)) {
                const json = await financeService.getTransactions({ mainType: selectedReport });
                setData((json as unknown as ReportData[]) || []);
            }
        } catch (error: unknown) {
            console.error("Error fetching report data:", error);
            setData([]);
            alert("Failed to load report data.");
        } finally {
            setLoading(false);
        }
    };

    const filteredData = React.useMemo(() => {
        const safeData = Array.isArray(data) ? data : [];
        let filtered = [...safeData];

        // Category Filter
        if (selectedCategoryFilter !== "All Categories") {
            if (selectedReport === 'HR Book') {
                filtered = filtered.filter(item => (item as Asset).category_id?.id?.toString() === selectedCategoryFilter); 
            } else if (['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport)) {
                filtered = filtered.filter(item => (item as Transaction).categoryId?.id?.toString() === selectedCategoryFilter);
            }
        }

        // Duration Filter
        if (selectedReport !== 'HR Book' && durationFilter !== 'All Time') {
            const cutoffDate = new Date();
            let isCustom = false;
            let start = new Date(0);
            let end = new Date(2100,0,1);

            if (durationFilter === '1 Month') cutoffDate.setMonth(cutoffDate.getMonth() - 1);
            else if (durationFilter === '3 Months') cutoffDate.setMonth(cutoffDate.getMonth() - 3);
            else if (durationFilter === '6 Months') cutoffDate.setMonth(cutoffDate.getMonth() - 6);
            else if (durationFilter === '1 Year') cutoffDate.setFullYear(cutoffDate.getFullYear() - 1);
            else if (durationFilter === 'Custom') {
                isCustom = true;
                if (customStartDate) start = new Date(customStartDate);
                if (customEndDate) {
                    end = new Date(customEndDate);
                    end.setHours(23, 59, 59, 999);
                }
            }

            filtered = filtered.filter(item => {
                let itemDateStr = '';
                if (selectedReport === 'Invoices') itemDateStr = (item as Invoice).issueDate;
                else if (['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport)) itemDateStr = (item as Transaction).date;
                else return true; // Should not happen given outer condition, but for safety
                
                // Exclude items without a valid date record if a strict duration filter is applied
                if (!itemDateStr) return false;

                const itemDate = new Date(itemDateStr);
                if (isCustom) {
                    if (!customStartDate && !customEndDate) return true;
                    if (!customStartDate) return itemDate <= end;
                    if (!customEndDate) return itemDate >= start;
                    return itemDate >= start && itemDate <= end;
                } else {
                    return itemDate >= cutoffDate;
                }
            });
        }

        return filtered;
    }, [data, selectedReport, selectedCategoryFilter, durationFilter, customStartDate, customEndDate]);

    const downloadPDF = () => {
        const doc = new jsPDF();
        
        // Document Title
        doc.setFontSize(18);
        doc.text(`zeltacode - ${selectedReport} Report`, 14, 22);
        
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

        let yPos = 36;
        let filterText = `Duration: ${durationFilter === 'Custom' ? `${customStartDate || 'Any'} to ${customEndDate || 'Any'}` : durationFilter}`;
        if (categories.length > 0) {
            const catName = categories.find(c => c.id === selectedCategoryFilter)?.name || "All Categories";
            filterText += ` | Category: ${catName}`;
        }
        doc.text(filterText, 14, yPos);
        yPos += 6;

        let head: string[][] = [];
        let body: (string | number)[][] = [];

        if (selectedReport === 'HR Book') {
            head = [['Asset Name', 'Category Subcategory', 'Purchase Date', 'Price (PKR)', 'Location', 'Assigned To']];
            body = (filteredData as Asset[]).map((item) => [
                item.asset_name || 'N/A',
                `${item.category_id?.category_name || 'N/A'} - ${item.subcategory_id?.subcategory_name || 'N/A'}`,
                item.purchase_date ? new Date(item.purchase_date).toLocaleDateString() : 'N/A',
                item.purchase_price ? `${item.purchase_price.toLocaleString()}` : '0',
                item.location || 'N/A',
                item.assigned_to ? `${item.assigned_to.firstName} ${item.assigned_to.lastName}` : 'Unassigned'
            ]);
        } else if (selectedReport === 'Invoices') {
            head = [['Invoice #', 'Client', 'Issue Date', 'Due Date', 'Amount', 'Status']];
            body = (filteredData as Invoice[]).map((item) => [
                item.invoiceNumber,
                item.clientName,
                new Date(item.issueDate).toLocaleDateString(),
                new Date(item.dueDate).toLocaleDateString(),
                `${item.currency || 'PKR'} ${(item.totalAmount || 0).toLocaleString()}`,
                item.status
            ]);
        } else if (['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport)) {
            head = [['Date', 'Description', 'Category', 'Subcategory', 'Amount']];
            body = (filteredData as Transaction[]).map((item) => [
                new Date(item.date).toLocaleDateString(),
                item.description,
                item.categoryId?.name || 'N/A',
                item.subcategoryId?.name || 'N/A',
                `PKR ${(item.amount || 0).toLocaleString()}`
            ]);
        } else if (selectedReport === 'Attendance') {
            head = [['Emp ID', 'Name', 'Dept', 'Present', 'Absent', 'Leave', 'Account Number']];
            body = (filteredData as AttendanceReport[]).map((item) => [
                `EMP-${item.employee?.employee_id || item.employee?.id?.toString().padStart(5, '0') || '00000'}`,
                item.employee?.name || 'Unknown',
                item.employee?.department || 'Unknown',
                item.present,
                item.absent,
                item.leave,
                item.employee?.accountNumber || 'N/A'
            ]);
        }

        autoTable(doc, {
            head: head,
            body: body,
            startY: yPos,
            theme: 'grid',
            headStyles: { fillColor: [255, 118, 20] }, // Primary orange color
            styles: { fontSize: 9, cellPadding: 3 }
        });

        doc.save(`${selectedReport}_Report_${new Date().getTime()}.pdf`);
    };

    if (authLoading) return null;

    return (
        <div className="flex h-screen overflow-hidden bg-background-dark">
            <Sidebar activePath="/reports" />

            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="h-16 flex-shrink-0 border-b border-border-dark flex items-center justify-between px-8 bg-panel-dark">
                    <h2 className="text-lg font-bold text-slate-100">Analytics & Reports</h2>
                    <div className="flex items-center gap-4">
                        {categories.length > 0 && selectedReport !== 'HR Book' && (
                            <select
                                title="Select Category Filter"
                                aria-label="Select Category Filter"
                                value={selectedCategoryFilter}
                                onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                                className="bg-white/5 border border-white/10 text-slate-200 text-sm rounded-lg px-3 py-2 outline-none focus:border-primary cursor-pointer w-[160px]"
                            >
                                <option value="All Categories">All Categories</option>
                                {categories.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </select>
                        )}
                        
                        {selectedReport !== 'HR Book' && (
                            <div className="flex items-center gap-2">
                                <select
                                    title="Select Duration Filter"
                                    aria-label="Select Duration Filter"
                                    value={durationFilter}
                                    onChange={(e) => setDurationFilter(e.target.value)}
                                    className="bg-white/5 border border-white/10 text-slate-200 text-sm rounded-lg px-3 py-2 outline-none focus:border-primary cursor-pointer w-[140px]"
                                >
                                    <option value="All Time">All Time</option>
                                    <option value="1 Month">Past 1 Month</option>
                                    <option value="3 Months">Past 3 Months</option>
                                    <option value="6 Months">Past 6 Months</option>
                                    <option value="1 Year">Past 1 Year</option>
                                    <option value="Custom">Custom Range</option>
                                </select>

                                {durationFilter === 'Custom' && (
                                    <div className="flex items-center gap-2">
                                        <input type="date" title="Custom Start Date" aria-label="Custom Start Date" value={customStartDate} onChange={e => setCustomStartDate(e.target.value)} className="bg-white/5 border border-white/10 text-slate-200 text-sm rounded-lg px-2 py-1.5 outline-none cursor-pointer" />
                                        <span className="text-slate-400 text-sm">to</span>
                                        <input type="date" title="Custom End Date" aria-label="Custom End Date" value={customEndDate} onChange={e => setCustomEndDate(e.target.value)} className="bg-white/5 border border-white/10 text-slate-200 text-sm rounded-lg px-2 py-1.5 outline-none cursor-pointer" />
                                    </div>
                                )}
                            </div>
                        )}

                        <button 
                            onClick={downloadPDF}
                            disabled={loading || filteredData.length === 0}
                            className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors disabled:opacity-50"
                        >
                            <span className="material-symbols-outlined text-sm">download</span>
                            Export PDF
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="flex gap-4 mb-8 overflow-x-auto pb-2 custom-scrollbar">
                        {['Attendance', 'HR Book', 'Assets', 'Invoices', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].map((type) => (
                            <button
                                key={type}
                                onClick={() => setSelectedReport(type as ReportType)}
                                className={`px-5 py-2.5 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${
                                    selectedReport === type 
                                    ? 'bg-primary text-white shadow-lg shadow-primary/20' 
                                    : 'bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10'
                                }`}
                            >
                                {type}
                            </button>
                        ))}
                    </div>

                    {selectedReport === 'Attendance' && (
                        <div className="flex items-center gap-4 mb-6 p-4 bg-white/5 border border-white/10 rounded-xl w-fit">
                            <div className="flex items-center gap-2">
                                <label className="text-slate-400 font-medium text-sm">Month:</label>
                                <select 
                                    aria-label="Select Month"
                                    value={month} 
                                    onChange={(e) => setMonth(Number(e.target.value))}
                                    className="bg-panel-dark border border-white/10 text-slate-200 text-sm rounded-lg px-3 py-1.5 focus:border-primary outline-none"
                                >
                                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                                        <option key={m} value={m}>{new Date(0, m - 1).toLocaleString('default', { month: 'long' })}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex items-center gap-2">
                                <label className="text-slate-400 font-medium text-sm">Year:</label>
                                <select 
                                    aria-label="Select Year"
                                    value={year} 
                                    onChange={(e) => setYear(Number(e.target.value))}
                                    className="bg-panel-dark border border-white/10 text-slate-200 text-sm rounded-lg px-3 py-1.5 focus:border-primary outline-none"
                                >
                                    {[year - 1, year, year + 1].map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    )}

                    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden shadow-2xl">
                        {loading ? (
                            <div className="h-64 flex items-center justify-center">
                                <div className="animate-pulse flex flex-col items-center gap-4">
                                    <div className="size-10 bg-primary/20 rounded-full flex items-center justify-center">
                                        <span className="material-symbols-outlined text-primary animate-spin">sync</span>
                                    </div>
                                    <p className="text-slate-400 font-medium text-sm">Generating Report Data...</p>
                                </div>
                            </div>
                        ) : filteredData.length === 0 ? (
                            <div className="h-64 flex items-center justify-center">
                                <p className="text-slate-500 font-medium">No records found for the selected view.</p>
                            </div>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="bg-black/20 text-slate-400 text-xs uppercase tracking-wider">
                                            {selectedReport === 'HR Book' && (
                                                <>
                                                    <th className="p-4 border-b border-white/5 font-bold">Asset Name</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Category Subcategory</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Purchase Date</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Price (PKR)</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Location</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Assigned To</th>
                                                </>
                                            )}
                                            {selectedReport === 'Invoices' && (
                                                <>
                                                    <th className="p-4 border-b border-white/5 font-bold">Invoice #</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Client</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Issue Date</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Amount</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Status</th>
                                                </>
                                            )}
                                            {['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport) && (
                                                <>
                                                    <th className="p-4 border-b border-white/5 font-bold">Date</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Description</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Category</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Subcategory</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Amount</th>
                                                </>
                                            )}
                                             {selectedReport === 'Attendance' && (
                                                <>
                                                    <th className="p-4 border-b border-white/5 font-bold">Emp ID</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Name</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Dept</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Present</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Absent</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Leave</th>
                                                    <th className="p-4 border-b border-white/5 font-bold">Account / IBAN</th>
                                                </>
                                            )}
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-white/5">
                                        {selectedReport === 'HR Book' && (filteredData as Asset[]).map((item, idx) => (
                                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 text-sm text-slate-200 font-bold">{item.asset_name || 'N/A'}</td>
                                                <td className="p-4 text-sm text-slate-300">
                                                    <span className="px-2 py-1 bg-white/10 rounded-md text-xs">{item.category_id?.category_name || 'N/A'}</span>
                                                    {item.subcategory_id && (
                                                        <span className="ml-2 px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs text-slate-400">{item.subcategory_id.subcategory_name}</span>
                                                    )}
                                                </td>
                                                <td className="p-4 text-sm text-slate-400">
                                                    {item.purchase_date ? new Date(item.purchase_date).toLocaleDateString() : 'N/A'}
                                                </td>
                                                <td className="p-4 text-sm text-slate-100 font-bold">
                                                    {item.purchase_price ? `${item.purchase_price.toLocaleString()}` : '0'}
                                                </td>
                                                <td className="p-4 text-sm text-slate-400">
                                                    {item.location || 'N/A'}
                                                </td>
                                                <td className="p-4 text-sm text-slate-400">
                                                    {item.assigned_to ? `${item.assigned_to.firstName} ${item.assigned_to.lastName}` : 'Unassigned'}
                                                </td>
                                            </tr>
                                        ))}
                                        {selectedReport === 'Invoices' && (filteredData as Invoice[]).map((item, idx) => (
                                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 text-sm text-slate-300 font-medium">{item.invoiceNumber}</td>
                                                <td className="p-4 text-sm text-slate-300">{item.clientName}</td>
                                                <td className="p-4 text-sm text-slate-400">{new Date(item.issueDate).toLocaleDateString()}</td>
                                                <td className="p-4 text-sm text-slate-100 font-bold">{item.currency || 'PKR'} {(item.totalAmount || 0).toLocaleString()}</td>
                                                <td className="p-4 text-sm">
                                                    <span className={`px-2 py-1 rounded border text-xs font-bold uppercase tracking-wider ${
                                                        item.status === 'Paid' ? 'bg-green-500/10 text-green-500 border-green-500/20' : 
                                                        item.status === 'Pending' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                                                        'bg-red-500/10 text-red-500 border-red-500/20'
                                                    }`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                        {['Assets', 'Liabilities', 'Expenses', 'Revenue', 'Equity'].includes(selectedReport) && (filteredData as Transaction[]).map((item, idx) => (
                                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 text-sm text-slate-400">{new Date(item.date).toLocaleDateString()}</td>
                                                <td className="p-4 text-sm text-slate-300 font-medium">{item.description}</td>
                                                <td className="p-4 text-sm text-slate-300">
                                                    <span className="px-2 py-1 bg-white/10 rounded-md text-xs">{item.categoryId?.name || 'N/A'}</span>
                                                </td>
                                                <td className="p-4 text-sm text-slate-300">
                                                    <span className="px-2 py-1 bg-white/5 border border-white/10 rounded-md text-xs">{item.subcategoryId?.name || '-'}</span>
                                                </td>
                                                <td className="p-4 text-sm text-slate-100 font-bold">PKR {(item.amount || 0).toLocaleString()}</td>
                                            </tr>
                                        ))}
                                        {selectedReport === 'Attendance' && (filteredData as AttendanceReport[]).map((item, idx) => (
                                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                                                <td className="p-4 text-sm text-slate-300 font-medium">EMP-{item.employee?.employee_id || item.employee?.id?.toString().padStart(5, '0') || '00000'}</td>
                                                <td className="p-4 text-sm text-slate-200 font-bold">{item.employee?.name || 'Unknown'}</td>
                                                <td className="p-4 text-sm text-slate-400">{item.employee?.department || 'N/A'}</td>
                                                <td className="p-4 text-sm text-emerald-400 font-bold">{item.present || 0}</td>
                                                <td className="p-4 text-sm text-red-400 font-bold">{item.absent || 0}</td>
                                                <td className="p-4 text-sm text-amber-400 font-bold">{item.leave || 0}</td>
                                                <td className="p-4 text-sm">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-slate-300 text-xs font-mono">{item.employee?.accountNumber || "N/A"}</span>
                                                        <div className="flex items-center gap-2 group/iban">
                                                            <span className="text-[10px] text-slate-500 font-mono italic truncate max-w-[120px]">{item.employee?.iban || "No IBAN"}</span>
                                                            {item.employee?.iban && (
                                                                <button 
                                                                    onClick={() => copyToClipboard(item.employee?.iban || "")}
                                                                    className="text-primary opacity-0 group-hover/iban:opacity-100 transition-opacity"
                                                                    title="Copy IBAN"
                                                                >
                                                                    <span className="material-symbols-outlined text-xs">content_copy</span>
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            </main>

            {toast && (
                <div className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-300 border backdrop-blur-md ${
                    toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 
                    toast.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-400' : 
                    'bg-primary/10 border-primary/20 text-primary'
                }`}>
                    <span className="material-symbols-outlined">{toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info'}</span>
                    <p className="text-sm font-bold uppercase tracking-widest">{toast.message}</p>
                </div>
            )}
        </div>
    );
}
