"use client";
import Sidebar from "@/components/Sidebar";
import React, { useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { employeeService, Employee } from "@/services/employeeService";
import { getErrorMessage } from "@/utils/error";
import { fileService } from "@/services/fileService";
import jsPDF from "jspdf";

import autoTable from "jspdf-autotable";

// Local interface removed, using centralized Employee interface from employeeService

export default function EmployeesPage() {
    const router = useRouter();
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [searchQuery, setSearchQuery] = useState("");
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
    const [uploadingField, setUploadingField] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    };

    // Comprehensive Form State
    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        gender: "Select gender",
        address: "",
        city: "",
        zipCode: "",
        country: "",
        role: "",
        department: "Engineering",
        status: "Active" as "Active" | "On Leave" | "Inactive",
        imageUrl: "",
        hireDate: "",
        workLocation: "Remote",
        bankName: "",
        accountNumber: "",
        iban: "",
        baseSalary: 0,
        currency: "PKR",
        payFrequency: "Monthly",
        contractStartDate: "",
        contractEndDate: "",
        contractType: "Full-time",
        cnicNumber: "",
        cnicFile: "",
        contractFile: "",
        dateOfBirth: "",
        portalAccess: true,
        managerPermissions: false
    });

    const fetchEmployees = useCallback(async () => {
        try {
            const data = await employeeService.getAllEmployees();
            setEmployees(data);
        } catch (error) {
            console.error("Error fetching employees:", error);
            showToast("Cannot reach server. Please ensure the backend is running.", 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchEmployees();
    }, [router, fetchEmployees]);

    const handleSaveEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;
        
        if (!formData.firstName.trim() || !formData.lastName.trim()) {
            showToast('First and last name are required.', 'error'); return;
        }
        if (!formData.email.trim()) {
            showToast('Email is required.', 'error'); return;
        }
        if (!formData.role.trim()) {
            showToast('Role is required.', 'error'); return;
        }

        setIsSubmitting(true);
        try {
            const payload = {
                ...formData,
                name: `${formData.firstName.trim()} ${formData.lastName.trim()}`
            };

            if (editingEmployee) {
                await employeeService.updateEmployee(editingEmployee.id, payload);
            } else {
                await employeeService.createEmployee(payload);
            }

            setIsModalOpen(false);
            setEditingEmployee(null);
            resetForm();
            fetchEmployees();
            showToast(editingEmployee ? 'Employee updated successfully!' : 'Employee added successfully!', 'success');
        } catch (error: unknown) {
            console.error("Save error:", error);
            showToast(getErrorMessage(error), 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const resetForm = () => {
        setFormData({
            firstName: "", lastName: "", email: "", phone: "", gender: "Select gender",
            address: "", city: "", zipCode: "", country: "",
            role: "", department: "Engineering", status: "Active", imageUrl: "",
            hireDate: "", workLocation: "Remote", bankName: "", accountNumber: "",
            iban: "", baseSalary: 0, currency: "PKR", payFrequency: "Monthly",
            contractStartDate: "", contractEndDate: "", contractType: "Full-time",
            cnicNumber: "", cnicFile: "", contractFile: "", dateOfBirth: "", portalAccess: true, managerPermissions: false
        });
    };

    const handleFileUpload = async (file: File, field: string) => {
        setUploadingField(field);
        const uploadData = new FormData();
        uploadData.append("file", file);
        try {
            const { url } = await fileService.upload(uploadData);
            setFormData(prev => ({ ...prev, [field]: url }));
            const fieldLabel = field === 'imageUrl' ? 'Profile photo' : field === 'cnicFile' ? 'CNIC' : 'Contract';
            showToast(`${fieldLabel} uploaded successfully!`, 'success');
        } catch (error: unknown) {
            console.error("Upload error:", error);
            showToast(`Upload failed: ${getErrorMessage(error)}`, 'error');
        } finally {
            setUploadingField(null);
        }
    };

    const handleDeleteEmployee = async (id: number) => {
        if (!window.confirm("Are you sure you want to delete this employee?")) return;
        try {
            await employeeService.deleteEmployee(id);
            fetchEmployees();
            showToast('Employee deleted successfully!', 'success');
        } catch (error: unknown) {
            console.error("Delete error:", error);
            showToast(`Delete failed: ${getErrorMessage(error)}`, 'error');
        }
    };

    const handleExportPDF = () => {
        const doc = new jsPDF();
        doc.text("Employee Directory", 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Role', 'Department', 'Email', 'Salary', 'Location', 'Hire Date', 'Status']],
            body: filteredEmployees.map(emp => [
                emp.name,
                emp.role,
                emp.department,
                emp.email,
                `PKR ${emp.baseSalary?.toLocaleString() || "0"}`,
                emp.workLocation,
                emp.hireDate ? new Date(emp.hireDate).toLocaleDateString() : 'N/A',
                emp.status
            ]),
        });
        doc.save("employee_report.pdf");
    };

    const filteredEmployees = useMemo(() => {
        return employees.filter(emp =>
            emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
            emp.email.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [employees, searchQuery]);

    const totalMonthlyPayroll = useMemo(() => {
        return employees.reduce((sum, emp) => sum + Number(emp.baseSalary || 0), 0);
    }, [employees]);

    const activeCount = useMemo(() => {
        return employees.filter(e => e.status === 'Active').length;
    }, [employees]);

    const departmentCount = useMemo(() => {
        return Array.from(new Set(employees.map(e => e.department))).length;
    }, [employees]);

    const departmentColors: Record<string, string> = {
        "Product Design": "bg-primary/40",
        Engineering: "bg-accent-blue/40",
        "Human Resources": "bg-amber-500/40",
        Operations: "bg-slate-500/40",
        Marketing: "bg-emerald-500/40",
    };

    if (loading) return (
        <div className="min-h-screen bg-background-dark flex items-center justify-center text-white">
            <div className="animate-pulse flex flex-col items-center gap-4">
                <div className="size-12 bg-primary rounded-lg"></div>
                <p className="text-sm font-bold opacity-50 uppercase tracking-widest">zeltacode Loading...</p>
            </div>
        </div>
    );

    return (
        <div className="bg-background-dark text-slate-100 min-h-screen flex overflow-hidden font-display">
            {toast && (
                <div className={`fixed top-6 right-6 z-[100] flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border text-sm font-bold transition-all animate-slide-in max-w-sm
                    ${toast.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
                        toast.type === 'error' ? 'bg-red-500/10 border-red-500/30 text-red-400' :
                            'bg-accent-blue/10 border-accent-blue/30 text-accent-blue'}`}>
                    <span className="material-symbols-outlined text-xl shrink-0">
                        {toast.type === 'success' ? 'check_circle' : toast.type === 'error' ? 'error' : 'info'}
                    </span>
                    <span className="text-slate-200 font-medium">{toast.message}</span>
                    <button onClick={() => setToast(null)} className="ml-auto text-slate-500 hover:text-slate-200 transition-colors">
                        <span className="material-symbols-outlined text-base">close</span>
                    </button>
                </div>
            )}
            <Sidebar />

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <header className="bg-background-dark/50 backdrop-blur-md flex items-center justify-between px-8 shrink-0 py-4">
                    <div className="flex items-center gap-2">
                        <span className="text-slate-500 font-medium">Directory</span>
                        <span className="material-symbols-outlined text-slate-600 text-sm">chevron_right</span>
                        <span className="text-slate-100 font-semibold">Employee Management</span>
                    </div>
                    <div className="flex items-center gap-6">
                        <button className="relative p-1.5 hover:bg-white/5 rounded-lg transition-colors group">
                            <span className="material-symbols-outlined text-slate-400 group-hover:text-primary">notifications</span>
                            <span className="absolute top-1 right-1 size-2 bg-primary rounded-full border-2 border-[#080808]"></span>
                        </button>
                        <div className="size-8 rounded-full bg-white/5 border border-white/10"></div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                        <StatCard icon="groups" label="Total Personnel" value={employees.length} trend="+12%" color="text-primary" glow="glow-orange" />
                        <StatCard icon="verified" label="Active Staff" value={activeCount} color="text-emerald-500" />
                        <StatCard icon="payments" label="Monthly Payroll" value={`PKR ${totalMonthlyPayroll.toLocaleString()}`} color="text-accent-blue" glow="glow-blue" />
                        <StatCard icon="hub" label="Departments" value={departmentCount} color="text-amber-500" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                        <div className="flex items-center gap-4 flex-1">
                            <div className="relative max-w-md w-full">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xl">search</span>
                                <input
                                    className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-sm text-slate-100 focus:border-accent-blue focus:ring-1 focus:ring-accent-blue outline-none transition-all"
                                    placeholder="Search by name, ID, role..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                            <button onClick={handleExportPDF} className="bg-white/5 border border-white/10 px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm text-slate-300 hover:text-accent-blue hover:border-accent-blue/30 transition-all">
                                <span className="material-symbols-outlined text-xl">picture_as_pdf</span> PDF Report
                            </button>
                        </div>
                        <button
                            onClick={() => { resetForm(); setEditingEmployee(null); setIsModalOpen(true); }}
                            className="bg-primary hover:bg-[#FF8615] text-white px-6 py-2.5 rounded-lg flex items-center gap-2 font-black transition-all shadow-lg shadow-primary/20 hover:shadow-primary/40 active:scale-95 uppercase text-[11px] tracking-widest glow-orange"
                        >
                            <span className="material-symbols-outlined text-lg">person_add</span> Add New Employee
                        </button>
                    </div>

                    <div className="bg-background-dark border border-white/10 rounded-xl overflow-hidden shadow-2xl overflow-x-auto">
                        <table className="w-full text-left border-collapse min-w-[1000px]">
                            <thead>
                                <tr className="border-b border-white/10 bg-white/[0.02]">
                                    <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Employee Info</th>
                                    <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Role & Dept</th>
                                    <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Finance</th>
                                    <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500">Documentation</th>
                                    <th className="px-6 py-4 text-[11px] font-black uppercase text-slate-500 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5">
                                {filteredEmployees.map((emp) => (
                                    <tr key={emp.id} onClick={() => router.push(`/employees/${emp.id}`)} className="group hover:bg-white/[0.02] transition-colors border-l-2 border-l-transparent hover:border-l-primary cursor-pointer">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="size-10 rounded-full overflow-hidden bg-white/5 relative border border-white/10">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={emp.imageUrl || "https://ui-avatars.com/api/?name=" + encodeURIComponent(emp.name || 'U') + "&background=ff7614&color=fff"}
                                                        alt={emp.name}
                                                        className="w-full h-full object-cover"
                                                        onError={(e) => { (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(emp.name || 'U') + '&background=ff7614&color=fff'; }}
                                                    />
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-slate-100">{emp.name}</p>
                                                    <p className="text-[11px] text-slate-500 uppercase tracking-tight">{emp.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm text-slate-100 font-medium">{emp.role}</p>
                                            <div className="flex items-center gap-2 mt-0.5">
                                                <span className={`size-1.5 rounded-full ${departmentColors[emp.department] || "bg-slate-500/40"}`}></span>
                                                <span className="text-[11px] text-slate-500">{emp.department}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <p className="text-sm font-bold text-slate-100">PKR {Number(emp.baseSalary || 0).toLocaleString()}</p>
                                            <p className="text-[10px] text-slate-500 uppercase font-black">{emp.payFrequency}</p>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-center gap-1.5" title={emp.cnicFile ? "CNIC Uploaded" : "CNIC Missing"}>
                                                    <span className={`material-symbols-outlined text-lg ${emp.cnicFile ? 'text-emerald-500' : 'text-slate-600'}`}>
                                                        {emp.cnicFile ? 'badge' : 'badge'}
                                                    </span>
                                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${emp.cnicFile ? 'text-emerald-500/80' : 'text-slate-600'}`}>CNIC</span>
                                                </div>
                                                <div className="flex items-center gap-1.5" title={emp.contractFile ? "Contract Uploaded" : "Contract Missing"}>
                                                    <span className={`material-symbols-outlined text-lg ${emp.contractFile ? 'text-emerald-500' : 'text-slate-600'}`}>
                                                        {emp.contractFile ? 'description' : 'description'}
                                                    </span>
                                                    <span className={`text-[10px] font-bold uppercase tracking-widest ${emp.contractFile ? 'text-emerald-500/80' : 'text-slate-600'}`}>Contract</span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => {
                                                    setEditingEmployee(emp);
                                                    setFormData({
                                                        firstName: emp.firstName || "",
                                                        lastName: emp.lastName || "",
                                                        email: emp.email || "",
                                                        phone: emp.phone || "",
                                                        gender: emp.gender || "Select gender",
                                                        address: emp.address || "",
                                                        city: emp.city || "",
                                                        zipCode: emp.zipCode || "",
                                                        country: emp.country || "",
                                                        role: emp.role || "",
                                                        department: emp.department || "Engineering",
                                                        status: emp.status || "Active",
                                                        imageUrl: emp.imageUrl || "",
                                                        hireDate: emp.hireDate ? emp.hireDate.split('T')[0] : "",
                                                        workLocation: emp.workLocation || "Remote",
                                                        bankName: emp.bankName || "",
                                                        accountNumber: emp.accountNumber || "",
                                                        iban: emp.iban || "",
                                                        baseSalary: emp.baseSalary || 0,
                                                        currency: emp.currency || "PKR",
                                                        payFrequency: emp.payFrequency || "Monthly",
                                                        contractStartDate: emp.contractStartDate ? emp.contractStartDate.split('T')[0] : "",
                                                        contractEndDate: emp.contractEndDate ? emp.contractEndDate.split('T')[0] : "",
                                                        contractType: emp.contractType || "Full-time",
                                                        cnicNumber: emp.cnicNumber || "",
                                                        cnicFile: emp.cnicFile || "",
                                                        contractFile: emp.contractFile || "",
                                                        dateOfBirth: emp.dateOfBirth ? emp.dateOfBirth.split('T')[0] : "",
                                                        portalAccess: emp.portalAccess ?? true,
                                                        managerPermissions: emp.managerPermissions ?? false
                                                    });
                                                    setIsModalOpen(true);
                                                }} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"><span className="material-symbols-outlined text-lg">edit</span></button>
                                                <button onClick={() => handleDeleteEmployee(emp.id)} className="p-1.5 hover:bg-white/10 rounded-lg text-slate-400 hover:text-red-400"><span className="material-symbols-outlined text-lg">delete</span></button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>

            {isModalOpen && (
                <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto py-10">

                    <div className="bg-[#080808] border border-white/10 w-full max-w-[800px] max-h-[90vh] overflow-y-auto rounded-xl shadow-2xl flex flex-col">
                        <div className="flex items-center justify-between p-6 border-b border-white/5 sticky top-0 bg-[#080808] z-10">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">{editingEmployee ? "edit_note" : "person_add"}</span>
                                    {editingEmployee ? "Refine Profile" : "Add New Employee"}
                                </h2>
                                <p className="text-slate-400 text-sm mt-1">{editingEmployee ? "Update professional profile and permissions." : "Create a new profile and assign work permissions."}</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSaveEmployee} className="p-8 space-y-10 bg-[#080808]">
                            <section>
                                <div className="flex flex-col items-center mb-8">
                                    <label className="relative group cursor-pointer">
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], "imageUrl")}
                                        />
                                        <div className="w-24 h-24 rounded-full bg-[#262626] border-2 border-dashed border-white/20 flex items-center justify-center overflow-hidden group-hover:border-primary transition-colors">
                                            {uploadingField === "imageUrl" ? (
                                                <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                            ) : formData.imageUrl ? (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img
                                                    src={formData.imageUrl}
                                                    alt="Profile Preview"
                                                    className="w-full h-full object-cover"
                                                />

                                            ) : (
                                                <span className="material-symbols-outlined text-slate-500 text-3xl group-hover:text-primary transition-colors">add_a_photo</span>
                                            )}
                                        </div>
                                        <div className="absolute bottom-0 right-0 bg-primary text-white p-1.5 rounded-full shadow-lg"><span className="material-symbols-outlined text-xs">edit</span></div>
                                    </label>
                                    <p className="text-xs text-slate-500 mt-2">Upload Profile Photo</p>
                                </div>

                                <div className="flex items-center gap-2 mb-6 border-primary pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Personal Information</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">First Name</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. Jonathan" type="text" value={formData.firstName} onChange={e => setFormData({ ...formData, firstName: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Last Name</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. Doe" type="text" value={formData.lastName} onChange={e => setFormData({ ...formData, lastName: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 md:col-span-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Email Address</label>

                                        <div className="relative">
                                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm">mail</span>
                                            <input aria-label="Email Address" className="w-full bg-[#262626] border border-white/10 rounded-lg h-12 pl-11 pr-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="j.doe@company.com" type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="phone">Phone Number</label>

                                        <input id="phone" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="+1 (555) 000-0000" type="tel" title="Phone Number" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="gender">Gender</label>

                                        <select id="gender" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Gender" value={formData.gender} onChange={e => setFormData({ ...formData, gender: e.target.value })}>
                                            <option>Select gender</option>
                                            <option>Male</option>
                                            <option>Female</option>
                                            <option>Other</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="dob">Date of Birth</label>

                                        <input id="dob" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all [color-scheme:dark]" type="date" title="Date of Birth" placeholder="Select date" value={formData.dateOfBirth} onChange={e => setFormData({ ...formData, dateOfBirth: e.target.value })} />
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-primary pl-4 border-l-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Address Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 md:col-span-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="address">Residential Address</label>

                                        <input id="address" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. 123 Main St, Apt 4B" type="text" title="Residential Address" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="city">City</label>

                                        <input id="city" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. New York" type="text" title="City" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="zipCode">Zip / Postal Code</label>

                                        <input id="zipCode" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. 10001" type="text" title="Zip / Postal Code" value={formData.zipCode} onChange={e => setFormData({ ...formData, zipCode: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 md:col-span-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="country">Country</label>

                                        <input id="country" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. United States" type="text" title="Country" value={formData.country} onChange={e => setFormData({ ...formData, country: e.target.value })} />
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-info pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Work Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="department">Department</label>

                                        <select id="department" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Department" value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })}>
                                            <option>Engineering</option>
                                            <option>Marketing</option>
                                            <option>Human Resources</option>
                                            <option>Operations</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="role">Role</label>

                                        <input id="role" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. Senior Developer" type="text" title="Role" value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="hireDate">Hire Date</label>

                                        <input id="hireDate" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all [color-scheme:dark]" type="date" title="Hire Date" placeholder="Select date" value={formData.hireDate} onChange={e => setFormData({ ...formData, hireDate: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="workLocation">Work Location</label>

                                        <select id="workLocation" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Work Location" value={formData.workLocation} onChange={e => setFormData({ ...formData, workLocation: e.target.value })}>
                                            <option>Remote</option>
                                            <option>Office</option>
                                            <option>Hybrid</option>
                                        </select>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-info pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Bank Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Bank Name</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 outline-none transition-all placeholder:text-slate-500 focus:ring-primary focus:border-primary" placeholder="e.g. Global Bank" type="text" value={formData.bankName} onChange={e => setFormData({ ...formData, bankName: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Account Number</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 outline-none transition-all placeholder:text-slate-500 focus:ring-primary focus:border-primary" placeholder="000000000000" type="text" value={formData.accountNumber} onChange={e => setFormData({ ...formData, accountNumber: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">IBAN Number</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 outline-none transition-all placeholder:text-slate-500 focus:ring-primary focus:border-primary" placeholder="e.g. GB29 0000 0000 0000 0000 00" type="text" value={formData.iban} onChange={e => setFormData({ ...formData, iban: e.target.value })} />
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-info pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Salary Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Base Salary</label>

                                        <input className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. 5000" type="number" value={formData.baseSalary} onChange={e => setFormData({ ...formData, baseSalary: parseFloat(e.target.value) || 0 })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="currency">Currency</label>

                                        <select id="currency" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Currency" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value })}>
                                            <option>PKR (Rs)</option>
                                        </select>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="payFrequency">Pay Frequency</label>

                                        <select id="payFrequency" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Pay Frequency" value={formData.payFrequency} onChange={e => setFormData({ ...formData, payFrequency: e.target.value })}>
                                            <option>Monthly</option>
                                            <option>Bi-weekly</option>
                                            <option>Weekly</option>
                                        </select>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-primary pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Contract Details</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="contractStartDate">Start Date</label>

                                        <input id="contractStartDate" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all [color-scheme:dark]" type="date" title="Contract Start Date" placeholder="Select date" value={formData.contractStartDate} onChange={e => setFormData({ ...formData, contractStartDate: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="contractEndDate">End Date</label>

                                        <input id="contractEndDate" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all [color-scheme:dark]" type="date" title="Contract End Date" placeholder="Select date" value={formData.contractEndDate} onChange={e => setFormData({ ...formData, contractEndDate: e.target.value })} />
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]" htmlFor="contractType">Contract Type</label>

                                        <select id="contractType" className="bg-[#262626] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all" title="Contract Type" value={formData.contractType} onChange={e => setFormData({ ...formData, contractType: e.target.value })}>
                                            <option>Full-time</option>
                                            <option>Part-time</option>
                                            <option>Contractor</option>
                                            <option>Intern</option>
                                        </select>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 border-info pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Documents</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">CNIC / National ID Number</label>

                                        <div className="relative">
                                            <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm">badge</span>
                                            <input className="w-full bg-[#262626] border border-white/10 rounded-lg h-12 pl-11 pr-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-500" placeholder="e.g. 42101-XXXXXXX-X" type="text" value={formData.cnicNumber} onChange={e => setFormData({ ...formData, cnicNumber: e.target.value })} />
                                        </div>
                                    </div>
                                </div>
                            </section>

                            <section>
                                <div className="flex items-center gap-2 mb-6 pl-4">
                                    <h3 className="text-lg font-semibold text-slate-100">Documentation</h3>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">CNIC / National ID</label>

                                        <div onClick={() => {
                                            const input = document.createElement('input');
                                            input.type = 'file';
                                            input.onchange = (e) => (e.target as HTMLInputElement).files?.[0] && handleFileUpload((e.target as HTMLInputElement).files![0], "cnicFile");
                                            input.click();
                                        }} className="border-2 border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center gap-2 hover:border-info/50 cursor-pointer transition-all bg-[#262626]/30 group">
                                            {uploadingField === "cnicFile" ? (
                                                <div className="size-8 border-2 border-info border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <>
                                                    <span className={`material-symbols-outlined ${formData.cnicFile ? 'text-emerald-500' : 'text-info'} text-3xl group-hover:scale-110 transition-transform`}>
                                                        {formData.cnicFile ? 'task_alt' : 'upload_file'}
                                                    </span>
                                                    <div className="text-center">
                                                        <p className="text-sm text-slate-300">{formData.cnicFile ? "File Uploaded" : "Click to upload or drag & drop"}</p>
                                                        <p className="text-xs text-slate-500 mt-1">PDF, JPG or PNG (max. 5MB)</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2 min-w-0">
                                        <label className="text-sm font-medium text-[#BBBBBB]">Employment Contract</label>

                                        <div onClick={() => {
                                            const input = document.createElement('input');
                                            input.type = 'file';
                                            input.onchange = (e) => (e.target as HTMLInputElement).files?.[0] && handleFileUpload((e.target as HTMLInputElement).files![0], "contractFile");
                                            input.click();
                                        }} className="border-2 border-dashed border-white/10 rounded-xl p-6 flex flex-col items-center justify-center gap-2 hover:border-info/50 cursor-pointer transition-all bg-[#262626]/30 group">
                                            {uploadingField === "contractFile" ? (
                                                <div className="size-8 border-2 border-info border-t-transparent rounded-full animate-spin"></div>
                                            ) : (
                                                <>
                                                    <span className={`material-symbols-outlined ${formData.contractFile ? 'text-emerald-500' : 'text-info'} text-3xl group-hover:scale-110 transition-transform`}>
                                                        {formData.contractFile ? 'task_alt' : 'contract'}
                                                    </span>
                                                    <div className="text-center">
                                                        <p className="text-sm text-slate-300">{formData.contractFile ? "File Uploaded" : "Click to upload or drag & drop"}</p>
                                                        <p className="text-xs text-slate-500 mt-1">PDF only (max. 10MB)</p>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </section>



                            <div className="p-6 border-t border-white/5 bg-background-dark/50 flex justify-end gap-4 sticky bottom-0 backdrop-blur-md">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 rounded-lg text-slate-300 font-medium hover:bg-white/5 transition-colors">Cancel</button>
                                <button type="submit" disabled={isSubmitting} className={`px-8 py-2.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-lg shadow-lg shadow-primary/20 transition-all flex items-center gap-2 ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    {isSubmitting ? (
                                        <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <span className="material-symbols-outlined text-xl">check</span>
                                    )}
                                    {isSubmitting ? "Processing..." : (editingEmployee ? "Update" : "Save")}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ icon, label, value, trend, sub, color = "text-slate-100", glow }: { icon?: string, label: string, value: string | number, trend?: string, sub?: string, color?: string, glow?: string }) {
    const bgOpacityClass = color === "text-primary" ? "bg-primary/10" :
        color === "text-accent-blue" ? "bg-accent-blue/10" :
            color === "text-emerald-500" ? "bg-emerald-500/10" :
                color === "text-amber-500" ? "bg-amber-500/10" : "bg-white/5";

    return (
        <div className={`glass-card p-5 rounded-xl border border-white/5 relative overflow-hidden group transition-all hover:border-white/20 ${glow || ""}`}>
            <div className="flex items-center justify-between relative z-10">
                <div>
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-black mb-1">{label}</p>
                    <h3 className={`text-2xl font-black ${color}`}>{value}</h3>
                </div>
                {icon && (
                    <div className={`p-2.5 rounded-lg ${bgOpacityClass} ${color} flex items-center justify-center`}>
                        <span className="material-symbols-outlined text-[20px]">{icon}</span>
                    </div>
                )}
            </div>
            {(trend || sub) && (
                <div className="mt-4 flex items-center gap-2 relative z-10">
                    {trend && <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-slate-400 font-bold uppercase tracking-tighter">{trend}</span>}
                    {sub && <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">{sub}</span>}
                </div>
            )}
            <div className={`absolute -right-4 -bottom-4 size-24 ${bgOpacityClass.replace('/10', '/5')} rounded-full blur-2xl group-hover:scale-150 transition-transform duration-700`}></div>
        </div>
    );
}

