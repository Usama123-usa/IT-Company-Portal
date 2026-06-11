"use client";

import Sidebar from "@/components/Sidebar";
import React, { useState, useMemo } from "react";
import { userService } from "@/services/userService";
import { employeeService } from "@/services/employeeService";

interface UserRole {
    id: string;
    name: string;
    email: string;
    roles: string[];
    status: 'Active' | 'Inactive';
    avatar?: string;
}

export default function RolesPage() {
    const [users, setUsers] = useState<UserRole[]>([]);
    const [allEmployees, setAllEmployees] = useState<{id: string, name: string, email: string}[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
    
    // Drawer State
    const [showDrawer, setShowDrawer] = useState(false);
    const [editingUser, setEditingUser] = useState<UserRole | null>(null);

    // Form State for Editing
    const [editName, setEditName] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editRoles, setEditRoles] = useState<string[]>([]);

    // Form State for Creating
    const [newName, setNewName] = useState("");
    const [newEmail, setNewEmail] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [newRoles, setNewRoles] = useState<string[]>([]);

    // Fetch real employees and users
    React.useEffect(() => {
        const fetchData = async () => {
            try {
                // Fetch All Employees for dropdown
                const empData = await employeeService.getAllEmployees();
                
                if (Array.isArray(empData)) {
                    setAllEmployees(empData.map((emp: { id: number; name?: string; firstName?: string; lastName?: string; email?: string }) => ({
                        id: emp.id.toString(),
                        name: emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Unnamed Employee',
                        email: emp.email || ''
                    })));
                }

                // Fetch Users with roles for the table
                const userData = await userService.getAllUsers();

                if (Array.isArray(userData)) {
                    const mappedUsers: UserRole[] = userData.map((u: { id: number; name?: string; email?: string; role?: string; roles?: string[] }) => ({
                        id: u.id.toString(),
                        name: u.name || 'Unknown User',
                        email: u.email || '',
                        roles: u.roles || (u.role ? [u.role] : ['ALL']),
                        status: 'Active'
                    }));
                    setUsers(mappedUsers);
                }
            } catch (error) {
                console.error("Error fetching data:", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const filteredUsers = useMemo(() => {
        return users.filter(u => 
            u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
            u.email.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [users, searchQuery]);

    const toggleUserSelection = (id: string) => {
        const next = new Set(selectedUsers);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedUsers(next);
    };

    const toggleSelectAll = () => {
        if (selectedUsers.size === filteredUsers.length && filteredUsers.length > 0) {
            setSelectedUsers(new Set());
        } else {
            setSelectedUsers(new Set(filteredUsers.map(u => u.id)));
        }
    };

    const handleEditRole = (user: UserRole) => {
        setEditingUser(user);
        setEditName(user.name);
        setEditEmail(user.email);
        setEditRoles(user.roles);
        setShowDrawer(true);
    };

    const handleDeleteUser = async (id: string) => {
        if (!confirm("Are you sure you want to remove portal access for this user?")) return;
        try {
            await userService.deleteUser(parseInt(id));
            setUsers(users.filter(u => u.id !== id));
            setSelectedUsers(prev => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
        } catch (error) {
            console.error("Delete failed:", error);
        }
    };

    const handleBulkDelete = async () => {
        if (!confirm(`Are you sure you want to remove portal access for ${selectedUsers.size} users?`)) return;
        try {
            await Promise.all(
                Array.from(selectedUsers).map(id => userService.deleteUser(parseInt(id)))
            );
            setUsers(users.filter(u => !selectedUsers.has(u.id)));
            setSelectedUsers(new Set());
        } catch (error) {
            console.error("Bulk delete failed:", error);
        }
    };

    const handleUpdateUser = async () => {
        if (!editingUser) return;
        try {
            const updated = await userService.updateUser(parseInt(editingUser.id), {
                name: editName,
                email: editEmail,
                roles: editRoles
            });
            setUsers(users.map(u => u.id === editingUser.id ? {
                ...u,
                name: updated.name,
                email: updated.email,
                roles: updated.roles || [updated.role || 'ALL']
            } : u));
            setShowDrawer(false);
        } catch (error) {
            console.error("Update failed:", error);
        }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName || !newEmail || !newPassword) {
            alert("Please select an employee and set a password.");
            return;
        }
        
        try {
            const user = await userService.createUser({
                name: newName,
                email: newEmail,
                password: newPassword,
                roles: newRoles.length > 0 ? newRoles : ['ALL']
            });
            const newUser: UserRole = {
                id: user.id.toString(),
                name: user.name,
                email: user.email,
                roles: user.roles || [user.role || 'ALL'],
                status: 'Active'
            };
            setUsers([newUser, ...users]);
            setNewName("");
            setNewEmail("");
            setNewPassword("");
            setNewRoles([]);
            alert("User created successfully with portal access.");
        } catch (error: any) {
            console.error("Create failed:", error);
            const message = error.response?.data?.message || "Failed to create user.";
            alert(message);
        }
    };

    if (loading) return <div className="bg-[#080808] text-white min-h-screen flex items-center justify-center font-bold text-xl">Loading Employee Data...</div>;

    return (
        <div className="bg-[#080808] text-white min-h-screen flex overflow-hidden font-sans">
            <style dangerouslySetInnerHTML={{ __html: `
                .accent-orange { color: #FF7615; }
                .bg-accent-orange { background-color: #FF7615; }
                .glow-orange { box-shadow: 0 0 15px rgba(255, 118, 21, 0.3); }
                .hover-glow:hover { box-shadow: 0 0 15px rgba(255, 118, 21, 0.4); }
                .custom-checkbox:checked { background-color: #FF7615; border-color: #FF7615; }
                .drawer-open { transform: translateX(0); }
                .drawer-closed { transform: translateX(100%); }
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: #080808; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: #333; border-radius: 10px; }
            `}} />

            <Sidebar />

            <main className="flex-1 flex flex-col min-w-0 bg-[#080808] overflow-hidden relative">
                <header className="p-8 pb-4">
                    <h2 className="text-3xl font-bold text-white mb-2">Roles & Permissions</h2>
                    <p className="text-[#8E8E8E] text-sm">Manage user access levels and system capabilities.</p>
                </header>

                <div className="flex-1 overflow-y-auto px-8 pb-24 space-y-8 custom-scrollbar">
                    {/* Employee List Section */}
                    <section className="bg-[#121212] border border-[#1F1F1F] rounded-2xl p-6 shadow-2xl">
                        <div className="flex items-center gap-2 mb-6 text-gray-200">
                            <span className="material-symbols-outlined text-[#FF7615]">person_add</span>
                            <h3 className="font-semibold text-lg">Add to Employee List</h3>
                        </div>
                        <form className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6" onSubmit={handleCreateUser}>
                            <div className="space-y-2">
                                <label className="text-sm text-[#8E8E8E] ml-1">Full Name</label>
                                <select 
                                    className="w-full bg-[#1A1A1A] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white px-4 py-3 outline-none transition-all cursor-pointer" 
                                    value={newName}
                                    title="Select Employee"
                                    aria-label="Select Employee"
                                    onChange={(e) => {
                                        const selectedName = e.target.value;
                                        setNewName(selectedName);
                                        const emp = allEmployees.find(u => u.name === selectedName);
                                        if (emp) setNewEmail(emp.email);
                                    }}
                                    required
                                >
                                    <option value="" disabled className="bg-[#1A1A1A]">Select Employee</option>
                                    {allEmployees.map(u => (
                                        <option key={u.id} value={u.name} className="bg-[#1A1A1A]">{u.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm text-[#8E8E8E] ml-1">Email Address</label>
                                <input 
                                    className="w-full bg-[#1A1A1A] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white placeholder-gray-600 px-4 py-3 outline-none transition-all" 
                                    placeholder="john@company.com" 
                                    type="email" 
                                    value={newEmail}
                                    onChange={(e) => setNewEmail(e.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm text-[#8E8E8E] ml-1">Password</label>
                                <input 
                                    className="w-full bg-[#1A1A1A] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white placeholder-gray-600 px-4 py-3 outline-none transition-all" 
                                    placeholder="••••••••" 
                                    type="password" 
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    title="Set Password"
                                    aria-label="Set Password"
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm text-[#8E8E8E] ml-1">Confirm Password</label>
                                <input 
                                    className="w-full bg-[#1A1A1A] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white placeholder-gray-600 px-4 py-3 outline-none transition-all" 
                                    placeholder="••••••••" 
                                    type="password"
                                    title="Confirm Password"
                                    aria-label="Confirm Password"
                                />
                            </div>
                            <div className="md:col-span-2 lg:col-span-3 flex flex-wrap items-center gap-6 py-2">
                                <span className="text-sm text-[#8E8E8E] font-medium">Assign Roles:</span>
                                <div className="flex flex-wrap gap-4">
                                    {['ALL', 'HR', 'Finance', 'Project', 'Report'].map(role => (
                                        <label key={role} className="flex items-center gap-2 cursor-pointer group">
                                            <input 
                                                type="checkbox" 
                                                className="rounded border-[#1F1F1F] bg-transparent text-[#FF7615] focus:ring-0 focus:ring-offset-0 w-4 h-4 cursor-pointer"
                                                checked={newRoles.includes(role)}
                                                onChange={(e) => {
                                                    if (e.target.checked) setNewRoles([...newRoles, role]);
                                                    else setNewRoles(newRoles.filter(r => r !== role));
                                                }}
                                            />
                                            <span className="text-sm text-gray-300 group-hover:text-white transition-colors">{role}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div className="lg:col-span-1 flex items-end">
                                <button className="w-full bg-[#FF7615] text-white font-semibold py-3 px-6 rounded-xl hover:shadow-[0_0_20px_rgba(255,118,21,0.3)] transition-all active:scale-95" type="submit">
                                    Add Employee
                                </button>
                            </div>
                        </form>
                    </section>

                    {/* User List Section */}
                    <section className="bg-[#121212] border border-[#1F1F1F] rounded-2xl overflow-hidden shadow-2xl">
                        <div className="p-6 border-b border-[#1F1F1F] flex justify-between items-center bg-[#121212]/50">
                            <h3 className="font-semibold text-white">Active Management</h3>
                            <div className="relative">
                                <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-[#8E8E8E] text-[18px]">search</span>
                                <input 
                                    className="bg-[#1A1A1A] border border-[#1F1F1F] rounded-lg text-sm pl-10 pr-4 py-2 w-64 focus:border-[#FF7615] focus:ring-0 text-white outline-none transition-all" 
                                    placeholder="Search users..." 
                                    type="text" 
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-[#0A0A0A] text-[#8E8E8E] text-xs uppercase tracking-wider">
                                        <th className="px-6 py-4 w-10">
                                            <input 
                                                className="rounded border-[#1F1F1F] bg-transparent text-[#FF7615] focus:ring-0 w-4 h-4 cursor-pointer" 
                                                type="checkbox" 
                                                title="Select all users"
                                                aria-label="Select all users"
                                                checked={selectedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                                                onChange={toggleSelectAll}
                                            />
                                        </th>
                                        <th className="px-6 py-4 font-bold">Name</th>
                                        <th className="px-6 py-4 font-bold">Email</th>
                                        <th className="px-6 py-4 font-bold">Assigned Roles</th>
                                        <th className="px-6 py-4 font-bold">Status</th>
                                        <th className="px-6 py-4 font-bold text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#1F1F1F]/50 text-sm">
                                    {filteredUsers.map((user) => (
                                        <tr key={user.id} className={`hover:bg-white/[0.02] transition-colors group ${selectedUsers.has(user.id) ? 'bg-[#FF7615]/5 border-l-2 border-[#FF7615]' : ''}`}>
                                            <td className="px-6 py-4">
                                                <input 
                                                    className="rounded border-[#1F1F1F] bg-transparent text-[#FF7615] focus:ring-0 w-4 h-4 cursor-pointer" 
                                                    type="checkbox" 
                                                    title={`Select user ${user.name}`}
                                                    aria-label={`Select user ${user.name}`}
                                                    checked={selectedUsers.has(user.id)}
                                                    onChange={() => toggleUserSelection(user.id)}
                                                />
                                            </td>
                                            <td className="px-6 py-4 text-white font-medium">{user.name}</td>
                                            <td className="px-6 py-4 text-[#8E8E8E]">{user.email}</td>
                                            <td className="px-6 py-4">
                                                <div className="flex gap-2 flex-wrap">
                                                    {user.roles.map(role => (
                                                        <span key={role} className="px-3 py-1 bg-[#19A4FF]/10 text-[#19A4FF] rounded-full text-[10px] font-bold uppercase tracking-wider">{role}</span>
                                                    ))}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`flex items-center gap-1.5 ${user.status === 'Active' ? 'text-emerald-500' : 'text-[#8E8E8E]'}`}>
                                                    <span className={`w-1.5 h-1.5 rounded-full ${user.status === 'Active' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-[#333]'}`}></span>
                                                    {user.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button onClick={() => handleEditRole(user)} className="text-[#FF7615] hover:underline text-xs font-bold uppercase tracking-wider">Edit Role</button>
                                                    <button onClick={() => handleEditRole(user)} className="text-[#8E8E8E] hover:text-white text-xs font-bold uppercase tracking-wider transition-colors">Edit Email</button>
                                                    <button onClick={() => handleDeleteUser(user.id)} className="text-[#FF453A]/70 hover:text-[#FF453A] text-xs font-bold uppercase tracking-wider transition-colors">Delete</button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </div>

                {/* Bulk Action Bar */}
                <div className={`fixed bottom-0 left-64 right-0 bg-[#1A1A1A] border-t border-[#1F1F1F] p-4 transform transition-transform duration-500 shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-40 ${selectedUsers.size > 0 ? 'translate-y-0' : 'translate-y-full'}`}>
                    <div className="max-w-7xl mx-auto flex items-center justify-between px-4">
                        <div className="flex items-center gap-4">
                            <span className="text-[#19A4FF] font-bold text-sm tracking-wide">{selectedUsers.size} users selected</span>
                        </div>
                        <div className="flex items-center gap-4">
                            <button className="px-4 py-2 text-xs font-bold uppercase tracking-wider border border-[#1F1F1F] rounded-lg hover:bg-white/5 transition-colors">Change Role</button>
                            <button className="px-4 py-2 text-xs font-bold uppercase tracking-wider border border-[#1F1F1F] rounded-lg hover:bg-white/5 transition-colors">Disable Accounts</button>
                            <button onClick={handleBulkDelete} className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#FF453A] text-white rounded-lg hover:bg-[#FF453A]/90 transition-all active:scale-95">Delete Selected</button>
                            <button className="text-[#8E8E8E] hover:text-white ml-2 transition-colors" onClick={() => setSelectedUsers(new Set())}>
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>
                    </div>
                </div>

                {/* Edit Role Drawer */}
                {showDrawer && (
                    <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex justify-end animate-in fade-in duration-300" onClick={() => setShowDrawer(false)}>
                        <aside 
                            className="h-full w-full max-w-md bg-[#0D0D0D] border-l border-[#1F1F1F] shadow-2xl p-8 overflow-y-auto animate-in slide-in-from-right duration-500" 
                            onClick={(e) => e.stopPropagation()}
                            aria-label="Edit Employee Roles Side Drawer"
                        >
                            <div className="flex justify-between items-center mb-8">
                                <h3 className="text-xl font-bold text-white">Edit User Roles</h3>
                                <button 
                                    className="p-2 rounded-lg hover:bg-white/5 text-[#8E8E8E] hover:text-white transition-all" 
                                    onClick={() => setShowDrawer(false)}
                                    title="Close Drawer"
                                    aria-label="Close Drawer"
                                >
                                    <span className="material-symbols-outlined">close</span>
                                </button>
                            </div>

                            {editingUser && (
                                <div className="space-y-8">
                                    {/* User Info Card */}
                                    <div className="flex items-center gap-4 p-4 bg-[#121212] rounded-2xl border border-[#1F1F1F] glow-orange/10">
                                        <div className="w-12 h-12 bg-[#FF7615] rounded-full flex items-center justify-center font-bold text-white shadow-lg shadow-[#FF7615]/20">
                                            {editingUser.name.split(' ').map(n => n[0]).join('')}
                                        </div>
                                        <div>
                                            <p className="font-bold text-white leading-tight">{editingUser.name}</p>
                                            <p className="text-xs text-[#19A4FF]">{editingUser.email}</p>
                                        </div>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <label htmlFor="edit-name" className="text-xs font-bold text-[#8E8E8E] uppercase tracking-wider ml-1">Update Name</label>
                                            <input 
                                                id="edit-name"
                                                className="w-full bg-[#121212] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white px-4 py-3 outline-none"
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                placeholder="Employee Name"
                                                title="Update Employee Name"
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label htmlFor="edit-email" className="text-xs font-bold text-[#8E8E8E] uppercase tracking-wider ml-1">Update Email</label>
                                            <input 
                                                id="edit-email"
                                                className="w-full bg-[#121212] border-[#1F1F1F] rounded-xl focus:border-[#FF7615] focus:ring-1 focus:ring-[#FF7615] text-white px-4 py-3 outline-none"
                                                value={editEmail}
                                                onChange={(e) => setEditEmail(e.target.value)}
                                                placeholder="Employee Email"
                                                title="Update Employee Email"
                                            />
                                        </div>
                                    </div>

                                    {/* Role Selection */}
                                    <div className="space-y-4">
                                        <h4 className="text-[10px] font-bold text-[#8E8E8E] uppercase tracking-[0.2em] ml-1">Available Roles</h4>
                                        <div className="space-y-3">
                                            {[
                                                { id: 'ALL', name: 'Master Access', desc: 'Unrestricted access to all modules' },
                                                { id: 'HR', name: 'HR Administrator', desc: 'Manage payroll and hiring' },
                                                { id: 'Finance', name: 'Finance Specialist', desc: 'Access billing and liabilities' },
                                                { id: 'Project', name: 'Project Management', desc: 'Access project dashboards' },
                                                { id: 'Report', name: 'Reports Viewer', desc: 'Access analytical reports' }
                                            ].map(role => (
                                                <label key={role.id} className="flex items-center justify-between p-4 bg-[#121212] rounded-2xl border border-[#1F1F1F] cursor-pointer group hover:border-[#FF7615] transition-all hover:bg-[#1A1A1A]">
                                                    <div className="flex flex-col">
                                                        <span className="text-white font-bold text-sm">{role.name}</span>
                                                        <span className="text-[10px] text-[#8E8E8E] font-medium mt-0.5">{role.desc}</span>
                                                    </div>
                                                    <input 
                                                        type="checkbox" 
                                                        className="rounded border-[#1F1F1F] bg-transparent text-[#FF7615] focus:ring-0 w-5 h-5 cursor-pointer" 
                                                        checked={editRoles.includes(role.id)}
                                                        onChange={(e) => {
                                                            if (e.target.checked) setEditRoles([...editRoles, role.id]);
                                                            else setEditRoles(editRoles.filter(r => r !== role.id));
                                                        }}
                                                    />
                                                </label>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Permission Summary */}
                                    <div className="p-6 bg-[#080808] rounded-2xl border border-[#1F1F1F]">
                                        <h4 className="text-xs font-bold text-white mb-4 flex items-center gap-2">
                                            <span className="material-symbols-outlined text-[16px] text-[#19A4FF]">verified_user</span>
                                            Permission Summary
                                        </h4>
                                        <ul className="space-y-3">
                                            {[
                                                { text: 'Can approve financial expenses', active: true },
                                                { text: 'Manage employee onboarding', active: true },
                                                { text: 'Delete project data', active: false }
                                            ].map((perm, idx) => (
                                                <li key={idx} className={`flex items-center gap-3 text-[11px] font-medium ${perm.active ? 'text-[#8E8E8E]' : 'text-[#333]'}`}>
                                                    <span className={`material-symbols-outlined text-[16px] ${perm.active ? 'text-emerald-500' : 'text-[#FF453A]'}`}>
                                                        {perm.active ? 'check_circle' : 'cancel'}
                                                    </span>
                                                    {perm.text}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <button 
                                        className="w-full bg-[#FF7615] text-white font-bold py-4 rounded-2xl hover:bg-[#FF7615]/90 transition-all shadow-lg shadow-[#FF7615]/20 active:scale-[0.98]"
                                        onClick={handleUpdateUser}
                                    >
                                        Update Employee Details
                                    </button>
                                </div>
                            )}
                        </aside>
                    </div>
                )}
            </main>
        </div>
    );
}
