"use client";
import Sidebar from "@/components/Sidebar";
import React, { useState, useEffect } from "react";
import { settingsService } from "@/services/settingsService";
import { employeeService } from "@/services/employeeService";
import { fileService } from "@/services/fileService";

interface SettingsData {
    companyName: string;
    companyLogo: string;
    supportEmail: string;
    phone: string;
    address: string;
    currency: string;
    taxSlab: string;
    twoFactorEnabled: boolean;
    passwordPolicy: string;
    sessionTimeout: number;
    lockAfter: number;
    taskReminders: boolean;
    smtpHost: string;
    smtpPort: number;
    smtpUser: string;
    smtpPass: string;
    smtpFrom: string;
    smtpSecure: boolean;
    enableEmailNotifications: boolean;
    notificationRecipients: string[];
}

interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    name?: string;
    email: string;
    role: string;
}

export default function SettingsPage() {
    const [loading, setLoading] = useState(true);
    const [settings, setSettings] = useState<SettingsData>({
        companyName: "Acme Dynamics Corp",
        companyLogo: "",
        supportEmail: "ops@acme.com",
        phone: "+1 (555) 000-1234",
        address: "795 Folsom Ave, Suite 600, San Francisco, CA 94107",
        currency: "PKR",
        taxSlab: "15% GST",
        twoFactorEnabled: true,
        passwordPolicy: "strict",
        sessionTimeout: 30,
        lockAfter: 5,
        taskReminders: true,
        smtpHost: "",
        smtpPort: 587,
        smtpUser: "",
        smtpPass: "",
        smtpFrom: "",
        smtpSecure: false,
        enableEmailNotifications: false,
        notificationRecipients: []
    });

    const [newRecipient, setNewRecipient] = useState("");

    const [employees, setEmployees] = useState<Employee[]>([]);
    const [testEmailSelection, setTestEmailSelection] = useState("Admin");
    const [testEmployeeId, setTestEmployeeId] = useState("");
    const [customTestEmail, setCustomTestEmail] = useState("");

    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const data = await settingsService.getSettings();
                setSettings(prev => ({ ...prev, ...data }));
            } catch (error) {
                console.error("Error fetching settings:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();

        const fetchEmployees = async () => {
            try {
                const data = await employeeService.getAllEmployees();
                setEmployees(data || []);
            } catch (error) {
                console.error("Error fetching employees:", error);
            }
        };
        fetchEmployees();
    }, []);

    const handleUpdate = (field: keyof SettingsData, value: string | number | boolean | string[]) => {
        setSettings((prev: SettingsData) => ({ ...prev, [field]: value }));
    };

    const saveSettings = async (overrideSettings?: SettingsData, silent = false) => {
        const dataToSave = overrideSettings || settings;
        try {
            await settingsService.updateSettings(dataToSave);
            if (!silent) {
                alert("Settings updated successfully!");
            }
        } catch (error) {
            console.error("Error saving settings:", error);
            if (!silent) alert("Failed to update settings.");
        }
    };

    const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0) return;
        const file = e.target.files[0];
        const formData = new FormData();
        formData.append("file", file);

        try {
            const data = await fileService.upload(formData);
            handleUpdate("companyLogo", data.url);
        } catch (error) {
            console.error("Logo upload error:", error);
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
        <div className="flex h-screen overflow-hidden bg-background-dark font-display text-slate-100">
            <Sidebar />

            <main className="flex-1 flex flex-col overflow-hidden">
                {/* Header */}
                <header className="h-16 flex items-center justify-between px-8 border-b border-white/10 bg-panel-dark/50 backdrop-blur-sm z-10 sticky top-0">
                    <div className="flex items-center gap-4 w-96">
                        <div className="relative w-full">
                            <label htmlFor="settingsSearch" className="sr-only">Search system settings</label>
                            <input id="settingsSearch" aria-label="Search settings" title="Search settings" className="w-full pl-10 pr-4 py-2 bg-white/5 border-none rounded-lg text-sm focus:ring-1 focus:ring-primary outline-none" placeholder="Search system settings..." type="text"/>
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <button className="relative text-slate-400 hover:text-primary transition-colors">
                            <span className="material-symbols-outlined">notifications</span>
                            <span className="absolute top-0 right-0 size-2 bg-primary rounded-full border-2 border-background-dark"></span>
                        </button>
                        <div className="h-6 w-px bg-white/10"></div>
                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <p className="text-sm font-bold leading-none">System Admin</p>
                                <p className="text-[10px] text-primary font-medium tracking-tight">Active Session</p>
                            </div>
                            <div className="size-10 rounded-xl bg-primary/20 flex items-center justify-center text-primary border border-primary/30">
                                <span className="material-symbols-outlined">person</span>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Content Area */}
                <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
                    <div className="max-w-6xl mx-auto">
                        <header className="mb-8">
                            <h2 className="text-3xl font-black tracking-tight mb-2">System Settings</h2>
                            <p className="text-slate-400 flex items-center gap-2">
                                <span className="material-symbols-outlined text-[#19A4FF] text-sm">info</span>
                                Manage your global organization configurations and security parameters.
                            </p>
                        </header>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* General Settings */}
                            <section className="bg-panel-dark rounded-xl p-6 shadow-xl border border-white/5">
                                <div className="flex items-center gap-3 mb-6">
                                    <span className="material-symbols-outlined text-primary">corporate_fare</span>
                                    <h3 className="text-lg font-bold">General Settings</h3>
                                </div>
                                <div className="space-y-4">
                                    <div className="flex items-center gap-4 p-4 rounded-lg bg-white/5 border border-dashed border-white/10">
                                        <div className="size-16 rounded-lg bg-white/10 flex items-center justify-center border border-white/5 whitespace-nowrap overflow-hidden">
                                            {settings.companyLogo ? (
                                                /* eslint-disable-next-line @next/next/no-img-element */
                                                <img src={settings.companyLogo} alt="Logo" className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="material-symbols-outlined text-3xl text-slate-400">image</span>
                                            )}
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold mb-1">Company Logo</p>
                                            <label className="text-xs text-primary font-bold hover:underline cursor-pointer">
                                                Upload new icon
                                                <input type="file" className="hidden" onChange={handleLogoUpload} accept="image/*" />
                                            </label>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 gap-4">
                                        <div>
                                            <label htmlFor="companyName" className="block text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Company Name</label>
                                            <input id="companyName" aria-label="Company Name" title="Enter Company Name" placeholder="Acme Corp" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" type="text" value={settings.companyName} onChange={(e) => handleUpdate("companyName", e.target.value)}/>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label htmlFor="supportEmail" className="block text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Support Email</label>
                                                <input id="supportEmail" aria-label="Support Email" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" type="email" value={settings.supportEmail} onChange={(e) => handleUpdate("supportEmail", e.target.value)}/>
                                            </div>
                                            <div>
                                                <label htmlFor="phone" className="block text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Phone</label>
                                                <input id="phone" aria-label="Phone Number" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" type="text" value={settings.phone} onChange={(e) => handleUpdate("phone", e.target.value)}/>
                                            </div>
                                        </div>
                                        <div>
                                            <label htmlFor="address" className="block text-xs font-bold text-slate-500 uppercase mb-1.5 tracking-wider">Physical Address</label>
                                            <textarea id="address" aria-label="Physical Address" title="Physical Address" placeholder="Enter physical address..." className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" rows={2} value={settings.address} onChange={(e) => handleUpdate("address", e.target.value)}></textarea>
                                        </div>
                                    </div>
                                    <button onClick={() => saveSettings()} className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-2.5 rounded-lg transition-all shadow-lg shadow-primary/20 mt-2">Save General Changes</button>
                                </div>
                            </section>

                            {/* User & Security */}
                            <section className="bg-panel-dark rounded-xl p-6 shadow-xl border border-white/5">
                                <div className="flex items-center gap-3 mb-6">
                                    <span className="material-symbols-outlined text-primary">security</span>
                                    <h3 className="text-lg font-bold">User & Security</h3>
                                </div>
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between p-3 rounded-lg hover:bg-white/5 transition-colors">
                                        <div>
                                            <p className="text-sm font-bold">Two-Factor Authentication</p>
                                            <p className="text-xs text-slate-500">Add an extra layer of security</p>
                                        </div>
                                        <label className="relative inline-flex items-center cursor-pointer">
                                            <input id="2faToggle" aria-label="Toggle Two-Factor Authentication" title="Two-Factor Authentication" placeholder="Toggle 2FA" checked={settings.twoFactorEnabled} onChange={(e) => handleUpdate("twoFactorEnabled", e.target.checked)} className="sr-only peer" type="checkbox"/>
                                            <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                        </label>
                                    </div>
                                    <div className="space-y-4">
                                        <div>
                                            <div className="flex justify-between items-center mb-1.5">
                                                <label htmlFor="passwordPolicy" className="text-xs font-bold text-slate-500 uppercase tracking-wider">Password Policy</label>
                                                <span className="text-[10px] text-[#19A4FF] font-bold cursor-help">View Standards</span>
                                            </div>
                                            <select id="passwordPolicy" aria-label="Password Policy" title="Select Password Policy" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer" value={settings.passwordPolicy} onChange={(e) => handleUpdate("passwordPolicy", e.target.value)}>
                                                <option className="bg-panel-dark text-slate-100" value="strict">Enterprise Strict (12+ characters)</option>
                                                <option className="bg-panel-dark text-slate-100" value="standard">Standard (8+ characters)</option>
                                                <option className="bg-panel-dark text-slate-100" value="custom">Custom Policy</option>
                                            </select>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label htmlFor="sessionTimeout" className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Session Timeout</label>
                                                <div className="flex items-center gap-2">
                                                    <input id="sessionTimeout" aria-label="Session Timeout in minutes" title="Session Timeout" placeholder="30" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" type="number" value={settings.sessionTimeout} onChange={(e) => handleUpdate("sessionTimeout", parseInt(e.target.value))}/>
                                                    <span className="text-xs text-slate-400">min</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label htmlFor="lockAfter" className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Lock After</label>
                                                <div className="flex items-center gap-2">
                                                    <input id="lockAfter" aria-label="Lock after number of tries" title="Account Lockout Tries" placeholder="5" className="w-full bg-white/5 border-none rounded-lg p-2.5 text-sm outline-none focus:ring-1 focus:ring-primary" type="number" value={settings.lockAfter} onChange={(e) => handleUpdate("lockAfter", parseInt(e.target.value))}/>
                                                    <span className="text-xs text-slate-400">tries</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="p-4 bg-[#19A4FF]/10 border border-[#19A4FF]/20 rounded-lg flex gap-3">
                                        <span className="material-symbols-outlined text-[#19A4FF]">shield_with_heart</span>
                                        <p className="text-xs text-[#19A4FF] leading-relaxed">Security parameters are applied across all enterprise authentication modules.</p>
                                    </div>
                                </div>
                            </section>



                            {/* Payroll & Finance */}
                            <section className="bg-panel-dark rounded-xl p-6 shadow-xl border border-white/5">
                                <div className="flex items-center gap-3 mb-6">
                                    <span className="material-symbols-outlined text-primary">account_balance</span>
                                    <h3 className="text-lg font-bold">Payroll & Finance</h3>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Default Tax Slab</label>
                                        <select id="taxSlab" title="Default Tax Slab" className="w-full bg-white/5 rounded-lg p-2.5 flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors border-none text-sm font-bold text-primary outline-none focus:ring-1 focus:ring-primary appearance-none" value={settings.taxSlab} onChange={(e) => handleUpdate("taxSlab", e.target.value)}>
                                            <option className="bg-panel-dark text-slate-100" value="15% GST">15% GST</option>
                                            <option className="bg-panel-dark text-slate-100" value="20% VAT">20% VAT</option>
                                            <option className="bg-panel-dark text-slate-100" value="No Tax">No Tax</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Currency Selection</label>
                                        <select id="currency" title="Currency Selection" className="w-full bg-white/5 rounded-lg p-2.5 flex items-center justify-between cursor-pointer hover:bg-white/10 transition-colors border-none text-sm font-bold text-primary outline-none focus:ring-1 focus:ring-primary appearance-none" value={settings.currency} onChange={(e) => handleUpdate("currency", e.target.value)}>
                                            <option className="bg-panel-dark text-slate-100" value="PKR">PKR (Rs)</option>
                                            <option className="bg-panel-dark text-slate-100" value="USD">USD ($)</option>
                                            <option className="bg-panel-dark text-slate-100" value="EUR">EUR (€)</option>
                                        </select>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Salary Template</label>
                                        <div className="bg-white/5 rounded-lg p-2.5 flex items-center justify-between border-l-4 border-primary cursor-pointer hover:bg-white/10 transition-colors">
                                            <span className="text-sm font-medium">Standard Tech-Corp P3</span>
                                            <span className="material-symbols-outlined text-[#19A4FF] text-sm">open_in_new</span>
                                        </div>
                                    </div>
                                    <div className="col-span-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase mb-1.5 block tracking-wider">Payslip Format</label>
                                        <div className="flex gap-3">
                                            <div className="flex-1 bg-white/5 border border-primary/40 rounded-lg p-3 text-center cursor-pointer hover:bg-primary/5 transition-all">
                                                <span className="material-symbols-outlined text-primary mb-1">description</span>
                                                <p className="text-[10px] font-bold uppercase">Modern A4</p>
                                            </div>
                                            <div className="flex-1 bg-white/5 rounded-lg p-3 text-center border border-transparent cursor-pointer hover:bg-white/10 transition-all">
                                                <span className="material-symbols-outlined text-slate-500 mb-1">table_view</span>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase">Tabular V2</p>
                                            </div>
                                            <div className="flex-1 bg-white/5 rounded-lg p-3 text-center border border-transparent cursor-pointer hover:bg-white/10 transition-all">
                                                <span className="material-symbols-outlined text-slate-500 mb-1">grid_view</span>
                                                <p className="text-[10px] font-bold text-slate-500 uppercase">Compact X</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* SMTP & Email Notifications */}
                            <section className="bg-panel-dark rounded-xl p-6 shadow-xl border border-white/5 md:col-span-2">
                                <div className="flex items-center justify-between mb-6">
                                    <div className="flex items-center gap-3">
                                        <span className="material-symbols-outlined text-primary">mail</span>
                                        <h3 className="text-lg font-bold">SMTP & Email Notifications</h3>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input 
                                            aria-label="Enable Email Notifications" 
                                            title="Enable Notifications" 
                                            checked={settings.enableEmailNotifications} 
                                            onChange={(e) => {
                                                const val = e.target.checked;
                                                const updated = { ...settings, enableEmailNotifications: val };
                                                setSettings(updated);
                                                saveSettings(updated, true);
                                            }} 
                                            className="sr-only peer" 
                                            type="checkbox"
                                        />
                                        <div className="w-11 h-6 bg-white/10 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                                        <span className="ml-3 text-sm font-medium text-slate-300">Enable Automated Emails</span>
                                    </label>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                    <div className="md:col-span-2 space-y-4">
                                        <div className="p-5 bg-panel-dark/50 border border-white/5 rounded-xl">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-primary">group_add</span>
                                                    <h4 className="text-sm font-bold">Notification Recipients</h4>
                                                </div>
                                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Global Stakeholders</p>
                                            </div>

                                            <div className="flex gap-2 mb-4">
                                                <select 
                                                    className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary appearance-none cursor-pointer"
                                                    value=""
                                                    onChange={e => {
                                                        const email = e.target.value;
                                                        if (email && !settings.notificationRecipients.includes(email)) {
                                                            const updatedList = [...settings.notificationRecipients, email];
                                                            const updatedSettings = { ...settings, notificationRecipients: updatedList };
                                                            setSettings(updatedSettings);
                                                            saveSettings(updatedSettings, true);
                                                        }
                                                    }}
                                                    title="Select Email to Add"
                                                >
                                                    <option value="" className="bg-panel-dark text-slate-500">Click to select email...</option>
                                                    <option value={settings.supportEmail} className="bg-panel-dark">Organization Admin ({settings.supportEmail})</option>
                                                    <optgroup label="Employees" className="bg-panel-dark">
                                                        {employees.map(emp => (
                                                            <option key={emp.id} value={emp.email} className="bg-panel-dark">
                                                                {emp.name || `${emp.firstName} ${emp.lastName}`} ({emp.email})
                                                            </option>
                                                        ))}
                                                    </optgroup>
                                                </select>
                                                <div className="relative group">
                                                    <input 
                                                        className="w-48 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                                                        placeholder="Or type custom..."
                                                        type="email"
                                                        value={newRecipient}
                                                        onChange={e => setNewRecipient(e.target.value)}
                                                    />
                                                    <button 
                                                        onClick={() => {
                                                            if (newRecipient && !settings.notificationRecipients.includes(newRecipient)) {
                                                                const updatedList = [...settings.notificationRecipients, newRecipient];
                                                                const updatedSettings = { ...settings, notificationRecipients: updatedList };
                                                                setSettings(updatedSettings);
                                                                saveSettings(updatedSettings, true);
                                                                setNewRecipient("");
                                                            }
                                                        }}
                                                        className="absolute right-1 top-1 bg-primary hover:bg-primary/80 text-white p-1 rounded transition-all"
                                                        title="Add Custom Email"
                                                    >
                                                        <span className="material-symbols-outlined text-sm">add</span>
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                                {settings.notificationRecipients?.map((email, idx) => (
                                                    <div key={idx} className="flex items-center justify-between p-2 bg-white/5 border border-white/10 rounded-lg group animate-in fade-in slide-in-from-top-1 duration-200">
                                                        <span className="text-xs text-slate-300 truncate mr-2">{email}</span>
                                                        <button 
                                                            onClick={() => {
                                                                const updatedList = settings.notificationRecipients.filter((_, i) => i !== idx);
                                                                const updatedSettings = { ...settings, notificationRecipients: updatedList };
                                                                setSettings(updatedSettings);
                                                                saveSettings(updatedSettings, true);
                                                            }}
                                                            className="text-slate-500 hover:text-red-400 transition-colors"
                                                            title="Remove Email"
                                                        >
                                                            <span className="material-symbols-outlined text-sm">delete</span>
                                                        </button>
                                                    </div>
                                                ))}
                                                {(!settings.notificationRecipients || settings.notificationRecipients.length === 0) && (
                                                    <div className="col-span-2 p-4 text-center border border-dashed border-white/10 rounded-lg">
                                                        <p className="text-xs text-slate-500 italic">No additional recipients added.</p>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col justify-between">
                                        <div>
                                            <h4 className="text-sm font-bold mb-2">SMTP Verification</h4>
                                            <p className="text-xs text-slate-400 leading-relaxed mb-4">
                                                Confirm your SMTP details by sending a test message. Note: Immediate emails 
                                                are sent on invoice creation, and reminders are sent 3 days after.
                                            </p>
                                        </div>
                                        <div className="space-y-3">
                                            <div className="space-y-2">
                                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Test Recipient</label>
                                                <select 
                                                    className="w-full bg-white/5 border-none rounded-lg p-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                    value={testEmailSelection}
                                                    onChange={e => setTestEmailSelection(e.target.value)}
                                                    title="Select Email Recipient Type"
                                                >
                                                    <option className="bg-panel-dark" value="Admin">Admin Email ({settings.supportEmail})</option>
                                                    <option className="bg-panel-dark" value="Employee">Select Employee</option>
                                                    <option className="bg-panel-dark" value="Custom">Custom Email</option>
                                                </select>
                                            </div>

                                            {testEmailSelection === 'Employee' && (
                                                <select 
                                                    className="w-full bg-white/5 border-none rounded-lg p-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                    value={testEmployeeId}
                                                    onChange={e => setTestEmployeeId(e.target.value)}
                                                    title="Select Employee for Test Email"
                                                >
                                                    <option className="bg-panel-dark" value="">Select Employee...</option>
                                                    {employees.map(emp => (
                                                        <option key={emp.id} className="bg-panel-dark" value={emp.email}>
                                                            {emp.name || `${emp.firstName} ${emp.lastName}`} ({emp.email})
                                                        </option>
                                                    ))}
                                                </select>
                                            )}

                                            {testEmailSelection === 'Custom' && (
                                                <input 
                                                    className="w-full bg-white/5 border-none rounded-lg p-2 text-xs outline-none focus:ring-1 focus:ring-primary"
                                                    placeholder="Enter custom email..."
                                                    type="email"
                                                    value={customTestEmail}
                                                    onChange={e => setCustomTestEmail(e.target.value)}
                                                />
                                            )}

                                            <button 
                                                onClick={async () => {
                                                    let testEmail = "";
                                                    if (testEmailSelection === 'Admin') testEmail = settings.supportEmail;
                                                    else if (testEmailSelection === 'Employee') testEmail = testEmployeeId;
                                                    else testEmail = customTestEmail;

                                                    if (!testEmail) {
                                                        alert("Please specify a valid email address");
                                                        return;
                                                    }

                                                    try {
                                                        const data = await settingsService.sendTestEmail(testEmail);
                                                        alert(data.message);
                                                    } catch {
                                                        alert("Error sending test email");
                                                    }
                                                }}
                                                className="w-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold py-2 rounded-lg transition-all"
                                            >
                                                Send Test Email
                                            </button>
                                            <button onClick={() => saveSettings()} className="w-full bg-primary hover:bg-primary/90 text-white text-xs font-bold py-2 rounded-lg transition-all shadow-lg shadow-primary/20">Save Notifications Config</button>
                                        </div>
                                    </div>
                                </div>
                            </section>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
