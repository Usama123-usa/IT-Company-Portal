"use client";

import React, { useState, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";

interface SidebarProps {
    activePath?: string;
}

export default function Sidebar({ activePath }: SidebarProps) {
    const router = useRouter();
    const pathname = usePathname();
    const currentPath = activePath || pathname || "";
    const { user, logout, loading } = useAuth();
    const userRoles = user?.roles || [];

    // Simplified expansion logic using derived state to avoid useEffect cascading renders
    const [userToggles, setUserToggles] = useState<Record<string, boolean>>({});
    const [mounted, setMounted] = useState(false);

    React.useEffect(() => {
        setMounted(true);
    }, []);

    const expandedModules = useMemo(() => {
        const expanded = new Set<string>();

        // Default auto-expansion based on path
        if (currentPath.includes('/employees') || currentPath.includes('/clients') || currentPath.includes('/hr/')) {
            expanded.add("HR");
        }
        if (currentPath.includes('/projects')) {
            expanded.add("Projects");
        }
        if (currentPath.includes('/finance')) {
            expanded.add("Finance");
        }

        // If no auto-expansion, default to HR (original behavior)
        if (expanded.size === 0) expanded.add("HR");

        // Apply user overrides
        Object.entries(userToggles).forEach(([module, isExpanded]) => {
            if (isExpanded) expanded.add(module);
            else expanded.delete(module);
        });

        return expanded;
    }, [currentPath, userToggles]);

    const toggleModule = (module: string) => {
        setUserToggles(prev => ({
            ...prev,
            [module]: !expandedModules.has(module)
        }));
    };

    const handleLogout = () => {
        logout();
    };

    const isActive = (path: string) => {
        if (path === '/dashboard' && currentPath === '/dashboard') return true;
        if (path !== '/dashboard' && currentPath.startsWith(path)) return true;
        return false;
    };

    const canSee = (module: string) => {
        const legacyRole = (user as { role?: string })?.role;
        // Stringify everything to flatten nested stringified arrays from DB and extract words
        const rawString = JSON.stringify([userRoles, legacyRole]);
        const words = (rawString.match(/[a-zA-Z0-9_]+/g) || []).map(w => w.toLowerCase());
        
        if (words.includes('admin') || words.includes('all') || words.includes('super')) return true;
        return words.includes(module.toLowerCase());
    };

    // Note: Due to mixed CSS usage across the app for the sidebar background (some use bg-[#080808], some bg-background-dark, bg-neutral-dark),
    // we use a standardized dark background that fits the theme globally.
    if (!mounted || (loading && !user)) {
        return (
            <aside className="w-64 flex-shrink-0 border-r border-white/10 bg-[#141414] flex flex-col z-20 h-screen sticky top-0 md:flex hidden">
                <div className="p-6 flex items-center gap-3 border-b border-white/10">
                    <div className="size-8 bg-[#333] rounded-lg animate-pulse" />
                    <div className="h-4 w-24 bg-[#333] rounded animate-pulse" />
                </div>
                <div className="flex-1 px-4 py-8 space-y-4">
                    {[1, 2, 3, 4, 5].map(i => (
                        <div key={i} className="h-10 w-full bg-[#1A1A1A] rounded-lg animate-pulse" />
                    ))}
                </div>
            </aside>
        );
    }

    return (
        <aside className="w-64 flex-shrink-0 border-r border-white/10 bg-[#141414] flex flex-col z-20 h-screen sticky top-0 overflow-y-auto custom-scrollbar md:flex hidden">
            <div className="p-6 flex items-center gap-3 border-b border-white/10">
                <div className="size-8 bg-[#ff7614] rounded-lg flex items-center justify-center shadow-lg shadow-[#ff7614]/20">
                    <span className="material-symbols-outlined text-white font-bold text-[18px]">hub</span>
                </div>
                <div>
                    <h1 className="text-white text-base font-bold leading-tight tracking-wider uppercase italic">zeltacode</h1>
                </div>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-6 overflow-y-auto scrollbar-hide">
                <div>
                    <div className="text-xs font-bold text-[#8E8E8E] uppercase tracking-wider mb-2 px-3">Main Modules</div>
                    <NavItem icon="dashboard" label="Dashboard" active={isActive('/dashboard')} onClick={() => router.push("/dashboard")} />
                </div>

                {/* HR Module */}
                {canSee("HR") && (
                    <div>
                        <div
                            className="flex items-center justify-between px-3 py-2 text-[#8E8E8E] hover:text-white transition-colors cursor-pointer group"
                            onClick={() => toggleModule("HR")}
                        >
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-[20px] group-hover:text-[#FF7615] transition-colors">badge</span>
                                <span className="text-xs font-bold uppercase tracking-wider">Human Resources</span>
                            </div>
                            <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${expandedModules.has("HR") ? "rotate-180" : ""}`}>expand_more</span>
                        </div>
                        <div className={`mt-2 space-y-1 overflow-hidden transition-all duration-300 ${expandedModules.has("HR") ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
                            <SubNavItem label="Employees" icon="group" active={isActive('/employees')} onClick={() => router.push("/employees")} />
                            <SubNavItem label="Clients" icon="work" active={isActive('/clients')} onClick={() => router.push("/clients")} />
                            <SubNavItem label="Attendance" icon="how_to_reg" active={isActive('/hr/attendance')} onClick={() => router.push("/hr/attendance")} />
                            <SubNavItem label="HR Book" icon="menu_book" active={isActive('/hr/assets')} onClick={() => router.push("/hr/assets")} />
                        </div>
                    </div>
                )}

                {/* Projects Module */}
                {canSee("Project") && (
                    <div>
                        <div
                            className="flex items-center justify-between px-3 py-2 text-[#8E8E8E] hover:text-white transition-colors cursor-pointer group"
                            onClick={() => toggleModule("Projects")}
                        >
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-[20px] group-hover:text-[#FF7615] transition-colors">assignment</span>
                                <span className="text-xs font-bold uppercase tracking-wider">Projects</span>
                            </div>
                            <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${expandedModules.has("Projects") ? "rotate-180" : ""}`}>expand_more</span>
                        </div>
                        <div className={`mt-2 space-y-1 overflow-hidden transition-all duration-300 ${expandedModules.has("Projects") ? "max-h-96 opacity-100" : "max-h-0 opacity-0"}`}>
                            <SubNavItem label="All Projects" icon="folder_open" active={isActive('/projects')} onClick={() => router.push("/projects")} />
                        </div>
                    </div>
                )}

                {/* Finance Module */}
                {canSee("Finance") && (
                    <div>
                        <div
                            className="flex items-center justify-between px-3 py-2 text-[#8E8E8E] hover:text-white transition-colors cursor-pointer group"
                            onClick={() => toggleModule("Finance")}
                        >
                            <div className="flex items-center gap-3">
                                <span className="material-symbols-outlined text-[20px] group-hover:text-[#FF7615] transition-colors">account_balance_wallet</span>
                                <span className="text-xs font-bold uppercase tracking-wider">Finance</span>
                            </div>
                            <span className={`material-symbols-outlined text-[18px] transition-transform duration-300 ${expandedModules.has("Finance") ? "rotate-180" : ""}`}>expand_more</span>
                        </div>
                        <div className={`mt-2 space-y-1 overflow-hidden transition-all duration-300 ${expandedModules.has("Finance") ? "max-h-[500px] opacity-100" : "max-h-0 opacity-0"}`}>
                            <SubNavItem label="Invoice" icon="receipt_long" active={currentPath.includes('section=Invoice')} onClick={() => router.push("/finance?section=Invoice")} />
                            <SubNavItem label="Assets" icon="account_balance" active={currentPath.includes('section=Assets')} onClick={() => router.push("/finance?section=Assets")} />
                            <SubNavItem label="Liabilities" icon="money_off" active={currentPath.includes('section=Liabilities')} onClick={() => router.push("/finance?section=Liabilities")} />
                            <SubNavItem label="Expenses" icon="shopping_cart" active={currentPath.includes('section=Expenses')} onClick={() => router.push("/finance?section=Expenses")} />
                            <SubNavItem label="Revenue" icon="trending_up" active={currentPath.includes('section=Revenue')} onClick={() => router.push("/finance?section=Revenue")} />
                            <SubNavItem label="Equity" icon="pie_chart" active={currentPath.includes('section=Equity')} onClick={() => router.push("/finance?section=Equity")} />
                        </div>
                    </div>
                )}

                <div>
                    {(userRoles.includes('admin') || userRoles.includes('ALL')) && (
                        <NavItem icon="shield" label="Roles & Permissions" active={isActive('/roles')} onClick={() => router.push("/roles")} />
                    )}
                    {canSee("Report") && (
                        <NavItem icon="bar_chart" label="Reports" active={isActive('/reports')} onClick={() => router.push("/reports")} />
                    )}
                    <NavItem icon="settings" label="Settings" active={isActive('/settings')} onClick={() => router.push("/settings")} />
                </div>
            </nav>
            <div className="p-4 border-t border-[#1F1F1F]">
                <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[#FF453A] hover:bg-[#FF453A]/10 transition-colors"
                >
                    <span className="material-symbols-outlined text-[20px]">logout</span>
                    <span className="text-sm font-medium">Sign Out</span>
                </button>
            </div>
        </aside>
    );
}

function NavItem({ icon, label, active = false, onClick }: { icon: string, label: string, active?: boolean, onClick?: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all relative group mb-1 ${active ? "bg-[#ff7614] text-white font-bold shadow-lg shadow-[#ff7614]/40" : "text-slate-400 hover:bg-[#19a4ff]/10 hover:text-[#19a4ff]"}`}
        >
            <span className={`material-symbols-outlined text-[20px] ${active ? "" : "group-hover:text-[#19a4ff] transition-colors"}`}>{icon}</span>
            <span className="text-sm font-medium">{label}</span>
        </button>
    );
}

function SubNavItem({ label, icon, active = false, onClick }: { label: string, icon: string, active?: boolean, onClick?: () => void }) {
    return (
        <button
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all relative group ${active ? "bg-[#19A4FF]/10 text-[#19A4FF] font-bold" : "text-[#8E8E8E] hover:bg-white/5 hover:text-white"}`}
            onClick={onClick}
        >
            <span className={`material-symbols-outlined text-[18px] opacity-70 ${active ? "text-[#19A4FF] opacity-100" : "group-hover:text-[#19A4FF] transition-colors"}`}>{icon}</span>
            <span className="text-sm font-medium">{label}</span>
        </button>
    );
}
