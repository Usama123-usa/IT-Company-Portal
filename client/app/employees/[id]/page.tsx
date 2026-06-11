"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { employeeService } from "@/services/employeeService";
import { fileService } from "@/services/fileService";
import { attendanceService } from "@/services/attendanceService";
import { holidayService } from "@/services/holidayService";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface Employee {
    id: number;
    name: string;
    firstName?: string;
    lastName?: string;
    email: string;
    phone: string;
    role: string;
    department: string;
    gender: string;
    status: string;
    hireDate: string;
    dateOfBirth?: string;
    contractStartDate?: string;
    contractEndDate?: string;
    contractType: string;
    workLocation: string;
    bankName: string;
    accountNumber: string;
    iban: string;
    baseSalary: number;
    currency: string;
    payFrequency: string;
    address?: string;
    city?: string;
    zipCode?: string;
    country?: string;
    imageUrl?: string;
    cnicNumber?: string;
    cnicFile?: string;
    contractFile?: string;
    portalAccess?: boolean;
    managerPermissions?: boolean;
}

export default function EmployeeProfilePage() {
    const params = useParams();
    const router = useRouter();
    const [employee, setEmployee] = useState<Employee | null>(null);
    const [loading, setLoading] = useState(true);

    const id = params?.id as string;

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [uploadingField, setUploadingField] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'info' } | null>(null);
    const [formData, setFormData] = useState({
        firstName: "", lastName: "", email: "", phone: "", gender: "Select gender",
        address: "", city: "", zipCode: "", country: "",
        role: "", department: "Engineering", status: "Active", imageUrl: "",
        hireDate: "", workLocation: "Remote", bankName: "", accountNumber: "",
        iban: "", baseSalary: 0, currency: "PKR", payFrequency: "Monthly",
        contractStartDate: "", contractEndDate: "", contractType: "Full-time",
        cnicNumber: "", cnicFile: "", contractFile: "", dateOfBirth: "", portalAccess: true, managerPermissions: false
    });

    const fetchEmployee = useCallback(async (employeeId: string) => {
        try {
            const data = await employeeService.getEmployeeById(parseInt(employeeId));
            setEmployee(data);
        } catch (error) {
            console.error("Error fetching employee:", error);
            showToast("Cannot reach server. Please ensure the backend is running.", 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (id) {
            fetchEmployee(id);
        }
    }, [id, fetchEmployee]);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 3000);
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
        } catch (error: any) {
            console.error("Upload error:", error);
            showToast(`Upload failed: ${error.message || "Server Error"}`, 'error');
        } finally {
            setUploadingField(null);
        }
    };

    const handleSaveEmployee = async (e: React.FormEvent) => {
        e.preventDefault();
        if (isSubmitting) return;

        if (!formData.firstName.trim() || !formData.lastName.trim()) { showToast('First and last name are required.', 'error'); return; }
        if (!formData.email.trim()) { showToast('Email is required.', 'error'); return; }
        if (!formData.role.trim()) { showToast('Role is required.', 'error'); return; }
        
        setIsSubmitting(true);
        try {
            const payload = {
                ...formData,
                name: `${formData.firstName.trim()} ${formData.lastName.trim()}`
            };

            await employeeService.updateEmployee(employee?.id!, payload);
            setIsModalOpen(false);
            fetchEmployee(id);
            showToast('Employee updated successfully!', 'success');
        } catch (error: any) {
            console.error("Save error:", error);
            const message = error.response?.data?.message || error.message || "An error occurred";
            showToast(message, 'error');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExportPDF = () => {
        if (!employee) return;
        const doc = new jsPDF();
        doc.setFontSize(20);
        doc.text("Employee Profile", 14, 22);

        doc.setFontSize(12);
        doc.text(`Name: ${employee.name}`, 14, 35);
        doc.text(`Role: ${employee.role}`, 14, 45);
        doc.text(`Department: ${employee.department}`, 14, 55);
        doc.text(`Email: ${employee.email}`, 14, 65);
        doc.text(`Phone: ${employee.phone || 'N/A'}`, 14, 75);

        doc.text("Work Details", 14, 95);
        doc.text(`Location: ${employee.workLocation}`, 14, 105);
        doc.text(`Hire Date: ${employee.hireDate ? new Date(employee.hireDate).toLocaleDateString() : 'N/A'}`, 14, 115);
        doc.text(`Status: ${employee.status}`, 14, 125);

        doc.text("Address Details", 110, 95);
        doc.text(`Address: ${employee.address || 'N/A'}`, 110, 105);
        doc.text(`City: ${employee.city || 'N/A'}, ${employee.zipCode || 'N/A'}`, 110, 115);
        doc.text(`Country: ${employee.country || 'N/A'}`, 110, 125);

        autoTable(doc, {
            startY: 140,
            head: [['Financial Details', '']],
            body: [
                ['Bank Name', employee.bankName || 'Not Provided'],
                ['Account Number', employee.accountNumber ? `**** **** ${employee.accountNumber.slice(-4)}` : 'Not Provided'],
                ['IBAN', employee.iban || 'Not Provided'],
                ['Base Salary', `PKR ${Number(employee.baseSalary || 0).toLocaleString()}`],
                ['Pay Frequency', employee.payFrequency]
            ],
        });

        const finalY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
        autoTable(doc, {
            startY: finalY,
            head: [['Documents', 'Status']],
            body: [
                ['CNIC Number', employee.cnicNumber || 'N/A'],
                ['CNIC Document', employee.cnicFile ? 'Uploaded' : 'Not Uploaded'],
                ['Contract Document', employee.contractFile ? 'Uploaded' : 'Not Uploaded'],
            ],
        });

        doc.save(`${employee.name.replace(/\s+/g, '_')}_Profile.pdf`);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-background-dark flex items-center justify-center text-white">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <div className="size-12 bg-primary rounded-lg"></div>
                    <p className="text-sm font-bold opacity-50 uppercase tracking-widest">zeltacode Loading...</p>
                </div>
            </div>
        );
    }

    if (!employee) {
        return (
            <div className="min-h-screen bg-background-dark flex items-center justify-center text-white flex-col gap-4">
                <span className="material-symbols-outlined text-6xl text-red-500">error</span>
                <p className="text-xl font-bold">Employee Not Found</p>
                <button onClick={() => router.push('/employees')} className="mt-4 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 font-bold transition-all">
                    Return to Directory
                </button>
            </div>
        );
    }

    return (
        <div className="bg-background-dark text-slate-100 min-h-screen flex overflow-hidden font-display">
            {/* Toast Notification */}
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

            {/* Side Navigation Bar */}
            <Sidebar />

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                {/* Header Section */}
                <header className="shrink-0 bg-background-dark/95 backdrop-blur-md border-b border-white/10 px-8 py-4">
                    <div className="flex flex-wrap items-center gap-2 mb-4 text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        <span className="hover:text-primary transition-colors cursor-pointer">Directory</span>
                        <span className="material-symbols-outlined text-xs">chevron_right</span>
                        <span onClick={() => router.push('/employees')} className="hover:text-primary transition-colors cursor-pointer">Employee Management</span>
                        <span className="material-symbols-outlined text-xs">chevron_right</span>
                        <span className="text-primary">{employee.name}</span>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex items-center gap-6">
                            <div className="relative">
                                <div className="h-20 w-20 rounded-full bg-slate-200 dark:bg-slate-800 border-2 border-primary overflow-hidden">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        className="h-full w-full object-cover"
                                        src={employee.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(employee.name || 'U')}&background=ff7614&color=fff`}
                                        alt={employee.name}
                                        onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=' + encodeURIComponent(employee.name || 'U') + '&background=ff7614&color=fff'; }}
                                    />
                                </div>
                                <div className={`absolute bottom-0 right-0 h-5 w-5 border-4 border-background-dark rounded-full ${employee.status === 'Active' ? 'bg-green-500' : employee.status === 'On Leave' ? 'bg-amber-500' : 'bg-slate-500'}`}></div>
                            </div>
                            <div>
                                <h2 className="text-3xl font-bold text-white">{employee.name}</h2>
                                <div className="flex items-center gap-3 mt-1">
                                    <span className="text-secondary font-medium">{employee.role}</span>
                                    <span className="h-1 w-1 bg-slate-500 rounded-full"></span>
                                    <span className="text-slate-400">EMP-{employee.id.toString().padStart(5, '0').toUpperCase()}</span>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => {
                                if (employee) {
                                    setFormData({
                                        firstName: employee.name.split(' ')[0] || "",
                                        lastName: employee.name.split(' ').slice(1).join(' ') || "",
                                        email: employee.email || "",
                                        phone: employee.phone || "",
                                        gender: employee.gender || "Select gender",
                                        address: employee.address || "",
                                        city: employee.city || "",
                                        zipCode: employee.zipCode || "",
                                        country: employee.country || "",
                                        role: employee.role || "",
                                        department: employee.department || "Engineering",
                                        status: employee.status || "Active",
                                        imageUrl: employee.imageUrl || "",
                                        hireDate: employee.hireDate ? employee.hireDate.split('T')[0] : "",
                                        workLocation: employee.workLocation || "Remote",
                                        bankName: employee.bankName || "",
                                        accountNumber: employee.accountNumber || "",
                                        iban: employee.iban || "",
                                        baseSalary: employee.baseSalary || 0,
                                        currency: employee.currency || "PKR",
                                        payFrequency: employee.payFrequency || "Monthly",
                                        contractStartDate: employee.contractStartDate ? employee.contractStartDate.split('T')[0] : "",
                                        contractEndDate: employee.contractEndDate ? employee.contractEndDate.split('T')[0] : "",
                                        contractType: employee.contractType || "Full-time",
                                        cnicNumber: employee.cnicNumber || "",
                                        cnicFile: employee.cnicFile || "",
                                        contractFile: employee.contractFile || "",
                                        dateOfBirth: employee.dateOfBirth ? employee.dateOfBirth.split('T')[0] : "",
                                        portalAccess: employee.portalAccess ?? true,
                                        managerPermissions: employee.managerPermissions ?? false
                                    });
                                    setIsModalOpen(true);
                                }
                            }} className="flex items-center gap-2 px-4 py-2 border border-white/10 bg-white/5 text-slate-300 rounded-lg hover:bg-white/10 transition-colors font-medium">
                                <span className="material-symbols-outlined text-lg">edit</span>
                                <span>Edit Profile</span>
                            </button>
                            <button onClick={handleExportPDF} className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-bold shadow-lg shadow-primary/20">
                                <span className="material-symbols-outlined text-lg">ios_share</span>
                                <span>Export</span>
                            </button>
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto custom-scrollbar">
                    <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Cards */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Personal Info Card */}
                        <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">person</span>
                                    Personal Information
                                </h3>
                                <button className="text-primary hover:underline text-sm font-medium">Manage</button>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Full Name</p>
                                        <p className="text-slate-200 font-medium">{employee.name}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Role</p>
                                        <p className="text-slate-200 font-medium">{employee.role}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Gender</p>
                                        <p className="text-slate-200 font-medium">{employee.gender || 'Not Specified'}</p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Email Address</p>
                                        <p className="text-slate-200 font-medium">{employee.email}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Phone Number</p>
                                        <p className="text-slate-200 font-medium">{employee.phone || 'N/A'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Date of Birth</p>
                                        <p className="text-slate-200 font-medium">{employee.dateOfBirth ? new Date(employee.dateOfBirth).toLocaleDateString() : 'Not Provided'}</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Address Details Card */}
                        <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">location_on</span>
                                    Address Details
                                </h3>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Residential Address</p>
                                        <p className="text-slate-200 font-medium">{employee.address || 'Not Provided'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Zip / Postal Code</p>
                                        <p className="text-slate-200 font-medium">{employee.zipCode || 'Not Provided'}</p>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">City</p>
                                        <p className="text-slate-200 font-medium">{employee.city || 'Not Provided'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Country</p>
                                        <p className="text-slate-200 font-medium">{employee.country || 'Not Provided'}</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Work Details Card */}
                        <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">work</span>
                                    Work Details
                                </h3>
                                <span className={`px-3 py-1 ${employee.status === 'Active' ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'} text-xs font-bold rounded-full`}>
                                    {employee.contractType || 'Full-time'}
                                </span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-1">
                                        <p className="text-xs text-slate-500 uppercase tracking-widest">Department</p>
                                        <p className="text-slate-200 font-bold">{employee.department}</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="text-xs text-slate-500 uppercase tracking-widest">Work Location</p>
                                        <p className="text-slate-200 font-medium">{employee.workLocation}</p>
                                    </div>
                                </div>
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-1">
                                        <p className="text-xs text-slate-500 uppercase tracking-widest">Hire Date</p>
                                        <p className="text-slate-200 font-medium">{employee.hireDate ? new Date(employee.hireDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A'}</p>
                                    </div>
                                    <div className="flex flex-col gap-1">
                                        <p className="text-xs text-slate-500 uppercase tracking-widest">Contract Period</p>
                                        <p className="text-slate-200 font-medium">{(employee.contractStartDate ? new Date(employee.contractStartDate).toLocaleDateString() : 'Indefinite')} / {employee.contractType || 'Full-time'}</p>
                                    </div>
                                </div>
                            </div>
                        </section>

                        {/* Salary Details */}
                        <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                            <div className="flex items-center justify-between mb-6">
                                <h3 className="text-lg font-bold flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">payments</span>
                                    Salary Details
                                </h3>
                                <span className="text-xs text-slate-500">Currency: PKR</span>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div>
                                    <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Gross Salary ({employee.payFrequency})</p>
                                    <p className="text-2xl font-bold text-white">PKR {Number(employee.baseSalary || 0).toLocaleString() || '0.00'}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Estimated Tax/Ded.</p>
                                    <p className="text-2xl font-bold text-red-500">-PKR {(Number(employee.baseSalary || 0) * 0.1).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                </div>
                                <div>
                                    <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Net Salary</p>
                                    <p className="text-2xl font-bold text-green-500">PKR {(Number(employee.baseSalary || 0) * 0.9).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                                </div>
                            </div>
                        </section>

                        {/* Performance Metrics Card */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                            <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">account_balance</span>
                                    Bank Details
                                </h3>
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Bank Name</p>
                                        <p className="text-slate-200 font-medium">{employee.bankName || 'Not Provided'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">Account Number</p>
                                        <p className="text-slate-200 font-medium">{employee.accountNumber ? `**** **** ${employee.accountNumber.slice(-4)}` : 'Not Provided'}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-slate-500 uppercase tracking-widest mb-1">IBAN</p>
                                        <p className="text-slate-200 font-medium">{employee.iban || 'Not Provided'}</p>
                                    </div>
                                </div>
                            </section>

                            <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
                                <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-white">
                                    <span className="material-symbols-outlined text-primary">description</span>
                                    Documentation
                                </h3>
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <span className="material-symbols-outlined text-info">fingerprint</span>
                                            <div>
                                                <p className="text-sm font-bold text-slate-200">CNIC Document</p>
                                                <p className="text-[10px] text-slate-500 font-medium">{employee.cnicFile ? 'Available' : 'Missing'}</p>
                                            </div>
                                        </div>
                                        {employee.cnicFile && (
                                            <a href={employee.cnicFile} target="_blank" rel="noopener noreferrer" className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors shadow-lg shadow-primary/10" title="View CNIC">
                                                <span className="material-symbols-outlined text-sm">visibility</span>
                                            </a>
                                        )}
                                    </div>
                                    <div className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-white/5">
                                        <div className="flex items-center gap-3">
                                            <span className="material-symbols-outlined text-info">contract_edit</span>
                                            <div>
                                                <p className="text-sm font-bold text-slate-200">Employment Contract</p>
                                                <p className="text-[10px] text-slate-500 font-medium">{employee.contractFile ? 'Available' : 'Missing'}</p>
                                            </div>
                                        </div>
                                        {employee.contractFile && (
                                            <a href={employee.contractFile} target="_blank" rel="noopener noreferrer" className="p-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg transition-colors shadow-lg shadow-primary/10" title="View Contract">
                                                <span className="material-symbols-outlined text-sm">visibility</span>
                                            </a>
                                        )}
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>

                    {/* Attendance Calendar and Stats */}
                    <div className="space-y-8">
                        <AttendanceCalendar employeeId={employee.id.toString()} />
                    </div>
                </div>
            </div>
        </main>

            {/* Modal */}
            {isModalOpen && (
                <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-background-dark border border-white/10 w-full max-w-[800px] my-auto rounded-xl shadow-2xl flex flex-col">
                        <div className="flex items-center justify-between p-6 border-b border-white/5 sticky top-0 bg-background-dark z-10">
                            <div>
                                <h2 className="text-2xl font-bold text-slate-100 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">edit_note</span>
                                    Refine Profile
                                </h2>
                                <p className="text-slate-400 text-sm mt-1">Configure professional profile and system access.</p>
                            </div>
                            <button onClick={() => setIsModalOpen(false)} className="text-slate-500 hover:text-white transition-colors">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleSaveEmployee} className="p-8 space-y-10 bg-background-dark">
                            {/* Personal Info */}
                            <section>
                                <div className="flex flex-col items-center mb-8">
                                    <label className="relative group cursor-pointer inline-block">
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept="image/*"
                                            onChange={(e) => e.target.files?.[0] && handleFileUpload(e.target.files[0], "imageUrl")}
                                        />
                                        <div className="w-24 h-24 rounded-full bg-white/5 border-2 border-dashed border-white/10 flex items-center justify-center overflow-hidden group-hover:border-primary transition-colors">
                                            {uploadingField === "imageUrl" ? (
                                                <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                                            ) : formData.imageUrl ? (
                                                <div className="w-full h-full relative">
                                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                                    <img
                                                        src={formData.imageUrl}
                                                        alt="Profile Preview"
                                                        className="w-full h-full object-cover"
                                                        onError={(e: React.SyntheticEvent<HTMLImageElement, Event>) => { (e.target as HTMLImageElement).src = 'https://ui-avatars.com/api/?name=U&background=ff7614&color=fff'; }}
                                                    />
                                                </div>
                                            ) : (
                                                <span className="material-symbols-outlined text-slate-600 text-3xl group-hover:text-primary transition-colors">add_a_photo</span>
                                            )}
                                        </div>
                                        <div className="absolute bottom-0 right-0 bg-primary text-white p-1.5 rounded-full shadow-lg"><span className="material-symbols-outlined text-xs">edit</span></div>
                                    </label>
                                    <p className="text-[10px] text-slate-500 mt-2 font-bold uppercase tracking-widest">Profile Resolution</p>
                                </div>

                                <FormSectionHeader title="Personal Information" color="border-primary" />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <InputField label="First Name" value={formData.firstName} onChange={v => setFormData({ ...formData, firstName: v })} placeholder="e.g. Jonathan" />
                                    <InputField label="Last Name" value={formData.lastName} onChange={v => setFormData({ ...formData, lastName: v })} placeholder="e.g. Doe" />
                                    <div className="md:col-span-2">
                                        <InputField label="Work Email Address" value={formData.email} onChange={v => setFormData({ ...formData, email: v })} placeholder="j.doe@company.com" icon="mail" />
                                    </div>
                                    <InputField label="Phone Number" value={formData.phone} onChange={v => setFormData({ ...formData, phone: v })} placeholder="+1 (555) 000-0000" />
                                    <SelectField label="Gender" value={formData.gender} onChange={v => setFormData({ ...formData, gender: v })} options={['Select gender', 'Male', 'Female', 'Other']} />
                                    <InputField label="Date of Birth" value={formData.dateOfBirth} onChange={v => setFormData({ ...formData, dateOfBirth: v })} type="date" />
                                </div>
                            </section>

                            {/* Address Details */}
                            <section>
                                <FormSectionHeader title="Address Details" color="border-primary" />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="md:col-span-2">
                                        <InputField label="Residential Address" value={formData.address} onChange={v => setFormData({ ...formData, address: v })} placeholder="e.g. 123 Main St, Apt 4B" />
                                    </div>
                                    <InputField label="City" value={formData.city} onChange={v => setFormData({ ...formData, city: v })} placeholder="e.g. New York" />
                                    <InputField label="Zip / Postal Code" value={formData.zipCode} onChange={v => setFormData({ ...formData, zipCode: v })} placeholder="e.g. 10001" />
                                    <div className="md:col-span-2">
                                        <InputField label="Country" value={formData.country} onChange={v => setFormData({ ...formData, country: v })} placeholder="e.g. United States" />
                                    </div>
                                </div>
                            </section>

                            {/* Work Details */}
                            <section>
                                <FormSectionHeader title="Work Details" color="border-info" />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <InputField label="Department" value={formData.department} onChange={v => setFormData({ ...formData, department: v })} placeholder="e.g. Engineering" />
                                    <InputField label="Professional Role" value={formData.role} onChange={v => setFormData({ ...formData, role: v })} placeholder="e.g. Senior Architect" />
                                    <InputField label="Official Hire Date" value={formData.hireDate} onChange={v => setFormData({ ...formData, hireDate: v })} type="date" />
                                    <SelectField label="Work Location" value={formData.workLocation} onChange={v => setFormData({ ...formData, workLocation: v })} options={['Remote', 'Office', 'Hybrid']} />
                                </div>
                            </section>

                            {/* Bank Details */}
                            <section>
                                <FormSectionHeader title="Bank Details" color="border-primary" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <InputField label="Bank Name" value={formData.bankName} onChange={v => setFormData({ ...formData, bankName: v })} placeholder="e.g. Global Bank" />
                                    <InputField label="Account Number" value={formData.accountNumber} onChange={v => setFormData({ ...formData, accountNumber: v })} placeholder="00000000000" />
                                    <InputField label="IBAN Identification" value={formData.iban} onChange={v => setFormData({ ...formData, iban: v })} placeholder="GB29..." />
                                </div>
                            </section>

                            {/* Salary Details */}
                            <section>
                                <FormSectionHeader title="Salary Configuration" color="border-info" />
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <InputField label="Base Salary" value={formData.baseSalary.toString()} onChange={v => setFormData({ ...formData, baseSalary: parseFloat(v) || 0 })} type="number" placeholder="5000" />
                                    <SelectField label="Currency" value={formData.currency} onChange={v => setFormData({ ...formData, currency: v })} options={['PKR']} />
                                    <SelectField label="Pay Frequency" value={formData.payFrequency} onChange={v => setFormData({ ...formData, payFrequency: v })} options={['Monthly', 'Bi-weekly', 'Weekly']} />
                                </div>
                            </section>

                            {/* Documents Section */}
                            <section>
                                <FormSectionHeader title="Documents & Identification" color="border-primary" />
                                <div className="space-y-6">
                                    <InputField
                                        label="CNIC / National ID Number"
                                        value={formData.cnicNumber || ""}
                                        onChange={v => setFormData({ ...formData, cnicNumber: v })}
                                        placeholder="e.g. 42101-XXXXXXX-X"
                                        icon="badge"
                                    />

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <FileUploadField
                                            label="CNIC / National ID"
                                            sub="PDF, JPG or PNG (max. 5MB)"
                                            icon="upload_file"
                                            fileName={formData.cnicFile}
                                            isUploading={uploadingField === "cnicFile"}
                                            onFileSelect={(file) => handleFileUpload(file, "cnicFile")}
                                        />
                                        <FileUploadField
                                            label="Employment Contract"
                                            sub="PDF only (max. 10MB)"
                                            icon="contract"
                                            fileName={formData.contractFile}
                                            isUploading={uploadingField === "contractFile"}
                                            onFileSelect={(file) => handleFileUpload(file, "contractFile")}
                                        />
                                    </div>
                                </div>
                            </section>


                            <div className="pt-6 border-t border-white/5 flex justify-end gap-4">
                                <button type="button" onClick={() => setIsModalOpen(false)} className="px-6 py-2.5 rounded-lg text-slate-400 font-bold hover:bg-white/5 transition-colors uppercase text-[11px] tracking-widest">Discard</button>
                                <button type="submit" disabled={isSubmitting} className={`px-8 py-2.5 bg-primary hover:bg-primary/90 text-white font-black rounded-lg shadow-xl shadow-primary/20 transition-all flex items-center gap-2 uppercase text-[11px] tracking-widest ${isSubmitting ? 'opacity-50 cursor-not-allowed' : ''}`}>
                                    {isSubmitting ? (
                                        <div className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    ) : (
                                        <span className="material-symbols-outlined text-sm">check_circle</span>
                                    )}
                                    {isSubmitting ? "Processing..." : "Update Employee"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

interface AttendanceRecord {
    id: number;
    employeeId: string;
    date: string;
    status: 'Present' | 'Absent' | 'Late' | 'Leave';
    checkIn?: string;
    checkOut?: string;
    leaveType?: string;
    reason?: string;
}

interface Holiday {
    id: number;
    holiday_name: string;
    holiday_date: string;
    description: string;
}

function AttendanceCalendar({ employeeId }: { employeeId: string }) {
    const [viewDate, setViewDate] = useState(new Date());
    const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
    const [holidays, setHolidays] = useState<Holiday[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchHolidays = useCallback(async () => {
        try {
            const data = await holidayService.getAllHolidays();
            setHolidays(data);
        } catch (error) {
            console.error("Error fetching holidays:", error);
        }
    }, []);

    const fetchAttendance = useCallback(async () => {
        try {
            const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1);
            const lastDay = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0);
            const startDate = firstDay.toISOString().split('T')[0];
            const endDate = lastDay.toISOString().split('T')[0];

            const data = await attendanceService.getAttendance({
                employeeId,
                startDate,
                endDate
            });
            setAttendance(data);
        } catch (error) {
            console.error("Error fetching attendance for calendar:", error);
        } finally {
            setLoading(false);
        }
    }, [employeeId, viewDate, setLoading]);

    useEffect(() => {
        fetchHolidays();
    }, [fetchHolidays]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const getDaysInMonth = (year: number, month: number) => {
        return new Date(year, month + 1, 0).getDate();
    };

    const getFirstDayOfMonth = (year: number, month: number) => {
        return new Date(year, month, 1).getDay();
    };

    const daysInMonth = getDaysInMonth(viewDate.getFullYear(), viewDate.getMonth());
    const firstDay = getFirstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
    const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    const blanks = Array.from({ length: firstDay }, (_, i) => i);

    const getStatusColor = (day: number) => {
        const dateStr = `${viewDate.getFullYear()}-${String(viewDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        
        // Check for holiday first
        const holiday = holidays.find(h => h.holiday_date === dateStr);
        if (holiday) return 'bg-amber-400';

        const record = attendance.find(r => r.date === dateStr);
        if (!record) return null;

        switch (record.status) {
            case 'Present': return 'bg-emerald-500';
            case 'Leave': return 'bg-accent-blue';
            case 'Absent': return 'bg-red-500';
            default: return null;
        }
    };

    const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

    return (
        <section className="bg-panel-dark/40 rounded-xl border border-white/10 p-6">
            <div className="flex flex-col gap-5 mb-10">
                {/* Row 1: Title */}
                <h3 className="text-xl font-bold flex items-center gap-2 text-white">
                    <span className="material-symbols-outlined text-primary text-2xl">calendar_month</span>
                    Attendance History
                </h3>

                {/* Row 2: Month Selector & Filters */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
                    <div className="flex items-center bg-white/5 rounded-lg p-0.5 border border-white/10 shadow-inner self-start">
                        <button
                            onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
                            className="p-1.5 hover:text-primary transition-colors hover:bg-white/5 rounded-md"
                        >
                            <span className="material-symbols-outlined text-xs">chevron_left</span>
                        </button>
                        <span className="text-[11px] font-bold px-3 text-slate-200 min-w-[110px] text-center uppercase tracking-wider">
                            {monthNames[viewDate.getMonth()]} {viewDate.getFullYear()}
                        </span>
                        <button
                            onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
                            className="p-1.5 hover:text-primary transition-colors hover:bg-white/5 rounded-md"
                        >
                            <span className="material-symbols-outlined text-xs">chevron_right</span>
                        </button>
                    </div>

                </div>

                {/* Row 3: Legend */}
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 py-2.5 px-3 bg-white/[0.02] border border-white/5 rounded-xl self-start max-w-full">
                    <div className="flex items-center gap-1.5">
                        <div className="size-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]"></div>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest whitespace-nowrap">Present</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="size-2 rounded-full bg-accent-blue shadow-[0_0_8px_rgba(25,164,255,0.3)]"></div>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest whitespace-nowrap">Leave</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="size-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.3)]"></div>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest whitespace-nowrap">Absent</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="size-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.3)]"></div>
                        <span className="text-[10px] text-slate-400 uppercase font-black tracking-widest whitespace-nowrap">Holiday</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-7 gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                    <div key={d} className="text-center text-[10px] font-black text-slate-600 uppercase tracking-widest pb-2">{d}</div>
                ))}

                {blanks.map(b => <div key={`b-${b}`} className="aspect-square"></div>)}

                {days.map(day => {
                    const statusColor = getStatusColor(day);
                    const isToday = new Date().toDateString() === new Date(viewDate.getFullYear(), viewDate.getMonth(), day).toDateString();

                    return (
                        <div
                            key={day}
                            className={`aspect-square relative flex flex-col items-center justify-center rounded-lg border transition-all group overflow-hidden
                                ${statusColor ? `${statusColor} border-transparent shadow-lg shadow-${statusColor.split('-')[1]}-500/20` : 'border-white/5 bg-white/[0.02] hover:bg-white/[0.05]'}
                                ${isToday && !statusColor ? 'border-primary/50 ring-1 ring-primary/20' : ''}`}
                        >
                            <span className={`text-xs font-bold ${statusColor ? 'text-white drop-shadow-sm' : isToday ? 'text-primary' : 'text-slate-400'}`}>
                                {day}
                            </span>
                        </div>
                    );
                })}
            </div>

            {attendance.length === 0 && !loading && (
                <div className="mt-6 p-4 rounded-lg bg-white/5 border border-white/5 flex items-center justify-center gap-3">
                    <span className="material-symbols-outlined text-slate-600 text-sm">info</span>
                    <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">No attendance records found for this period</p>
                </div>
            )}
        </section>
    );
}




function FormSectionHeader({ title, color }: { title: string, color: string }) {
    return (
        <div className={`flex items-center gap-2 mb-6 border-l-2 ${color.includes('border-') ? color : `border-${color}`} pl-4`}>
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-200">{title}</h3>
        </div>
    );
}

function InputField({ label, value, onChange, placeholder, type = "text", icon }: { label: string, value: string, onChange: (v: string) => void, placeholder?: string, type?: string, icon?: string }) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</label>
            <div className="relative">
                {icon && <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 text-sm">{icon}</span>}
                <input
                    className={`w-full bg-white/[0.03] border border-white/10 rounded-lg h-12 ${icon ? 'pl-11' : 'px-4'} text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all placeholder:text-slate-600 text-sm`}
                    placeholder={placeholder} type={type} value={value} onChange={e => onChange(e.target.value)}
                />
            </div>
        </div>
    );
}

function SelectField({ label, value, onChange, options }: { label: string, value: string, onChange: (v: string) => void, options: string[] }) {
    return (
        <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</label>
            <select
                title={label}
                className="w-full bg-white/[0.03] border border-white/10 rounded-lg h-12 px-4 text-slate-100 focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all text-sm"
                value={value} onChange={e => onChange(e.target.value)}
            >
                {options.map((opt: string) => <option key={opt} className="bg-panel-dark">{opt}</option>)}
            </select>
        </div>
    );
}


function FileUploadField({ label, sub, icon, fileName, onFileSelect, isUploading }: { label: string, sub: string, icon: string, fileName?: string, onFileSelect: (f: File) => void, isUploading?: boolean }) {
    const getBaseName = (path: string) => {
        return path.split('/').pop() || path.split('\\').pop() || path;
    };

    const isImage = fileName && (fileName.toLowerCase().endsWith('.jpg') || fileName.toLowerCase().endsWith('.jpeg') || fileName.toLowerCase().endsWith('.png') || fileName.toLowerCase().endsWith('.webp'));

    return (
        <div className="flex flex-col gap-2">
            <label className="text-[10px] font-black uppercase tracking-wider text-slate-500">{label}</label>
            <label className={`border-2 border-dashed border-white/10 bg-white/[0.02] rounded-xl p-6 flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-primary hover:bg-primary/5 transition-all group relative overflow-hidden ${isUploading ? 'opacity-50 cursor-wait' : ''}`}>
                <input type="file" disabled={isUploading} className="hidden" onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) onFileSelect(file);
                }} />

                {isImage ? (
                    <div className="w-full h-24 relative rounded-lg overflow-hidden border border-white/10">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={fileName} alt="Preview" className="w-full h-full object-cover" />
                    </div>
                ) : isUploading ? (
                    <div className="size-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                ) : (
                    <span className="material-symbols-outlined text-slate-500 group-hover:text-primary transition-colors text-3xl">{icon}</span>
                )}

                <div className="text-center z-10">
                    <p className="text-xs font-bold text-slate-200">{isUploading ? "Uploading..." : (fileName ? "File uploaded" : "Click to upload or drag & drop")}</p>
                    <p className="text-[10px] text-slate-500 mt-1">{fileName ? getBaseName(fileName) : sub}</p>
                </div>
            </label>
        </div>
    );
}
