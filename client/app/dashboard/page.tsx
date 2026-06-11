"use client";
import Sidebar from "@/components/Sidebar";
import React, { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { employeeService } from "@/services/employeeService";
import { projectService } from "@/services/projectService";
import { clientService } from "@/services/clientService";
import { financeService, FinanceTrend } from "@/services/financeService";

interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    name: string;
    employee_id?: string;
    role: string;
    department: string;
    baseSalary?: number;
    cnicFile?: string;
    contractFile?: string;
    imageUrl?: string;
}



interface FinanceSummary {
    Revenue: number;
    Expenses: number;
    NetProfit: number;
}



export default function MainDashboardPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    const [trendPeriod, setTrendPeriod] = useState("6m");
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [projectCount, setProjectCount] = useState(0);
    const [clientCount, setClientCount] = useState(0);
    const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null);
    const [financeTrends, setFinanceTrends] = useState<FinanceTrend[]>([]);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [
                    empRes,
                    projRes,
                    clientRes,
                    summaryRes,
                    trendsRes
                ] = await Promise.allSettled([
                    employeeService.getAllEmployees(),
                    projectService.getAllProjects(),
                    clientService.getAllClients(),
                    financeService.getSummary({}),
                    financeService.getTrends({ period: trendPeriod })
                ]);

                if (empRes.status === 'fulfilled') setEmployees(Array.isArray(empRes.value) ? empRes.value : []);
                if (projRes.status === 'fulfilled') setProjectCount(Array.isArray(projRes.value) ? projRes.value.length : 0);
                if (clientRes.status === 'fulfilled') setClientCount(Array.isArray(clientRes.value) ? clientRes.value.length : 0);
                if (summaryRes.status === 'fulfilled') setFinanceSummary(summaryRes.value);
                if (trendsRes.status === 'fulfilled') setFinanceTrends(Array.isArray(trendsRes.value) ? trendsRes.value : []);

            } catch (err) {
                console.error("Dashboard data fetch error:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [router, trendPeriod]);


    const deptDistribution = useMemo(() => {
        const counts: Record<string, number> = {};
        employees.forEach(emp => {
            counts[emp.department] = (counts[emp.department] || 0) + 1;
        });
        const total = employees.length || 1;
        return Object.entries(counts).map(([name, count]) => ({
            name,
            percentage: Math.round((count / total) * 100)
        })).sort((a, b) => b.percentage - a.percentage);
    }, [employees]);

    if (loading) {
        return (
            <div className="h-screen bg-background-dark flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
            </div>
        );
    }

    return (
        <div className="flex h-screen overflow-hidden bg-background-dark font-display">
            <Sidebar />

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <header className="shrink-0 bg-panel-dark/50 border-b border-white/5 backdrop-blur-md px-10 py-4 z-10 font-display flex items-center justify-between">
                    <div className="flex items-center gap-6">
                        <div className="relative">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">search</span>
                            <input 
                                id="dashboardSearch" 
                                aria-label="Search dashboard" 
                                title="Search dashboard" 
                                placeholder="Quick search..." 
                                className="bg-white/5 border border-white/5 rounded-lg pl-10 pr-4 py-2 text-sm w-72 focus:ring-1 focus:ring-primary/50 text-slate-300 placeholder:text-slate-600 outline-none transition-all" 
                                type="text"
                            />
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <button aria-label="Notifications" title="Notifications" className="p-2 rounded-lg hover:bg-white/5 text-slate-400 relative">
                            <span className="material-symbols-outlined">notifications</span>
                            <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-primary rounded-full ring-2 ring-panel-dark"></span>
                        </button>
                        <div className="flex items-center gap-3 pl-4 border-l border-white/10 text-slate-100">
                            <div className="text-right hidden sm:block">
                                <p className="text-xs font-bold tracking-tight">System Admin</p>
                                <p className="text-[10px] text-[#19a4ff] font-black uppercase tracking-widest">Super Administrator</p>
                            </div>
                            <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 group cursor-pointer hover:border-primary/50 transition-all">
                                <span className="material-symbols-outlined text-slate-400 group-hover:text-primary transition-colors">person</span>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar">
                    <div className="max-w-[1600px] mx-auto w-full space-y-12">
                    <div className="flex items-end justify-between">
                        <div>
                            <h2 className="text-4xl font-black text-slate-100 tracking-tight">Dashboard Overview</h2>
                            <p className="text-slate-500 mt-2 text-lg">Real-time enterprise metrics and performance tracking</p>
                        </div>
                        <button onClick={() => router.push('/reports')} className="flex items-center gap-2 bg-primary hover:bg-primary/90 text-white px-6 py-3 rounded-xl font-bold text-sm transition-colors shadow-lg shadow-primary/20">
                            <span className="material-symbols-outlined text-sm">add</span>
                            Generate Report
                        </button>
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                        <div className="col-span-12 md:col-span-6 lg:col-span-3">
                            <StatCard icon="groups" label="Total Employees" value={employees.length.toLocaleString()} percentage="+12.5%" color="primary" />
                        </div>
                        <div className="col-span-12 md:col-span-6 lg:col-span-3">
                            <StatCard icon="account_tree" label="Active Projects" value={projectCount.toString()} percentage="+5.2%" color="accent" />
                        </div>
                        <div className="col-span-12 md:col-span-6 lg:col-span-3">
                            <StatCard icon="payments" label="Monthly Profit" value={`Rs ${financeSummary?.NetProfit?.toLocaleString() || "0"}`} percentage="+14.2%" color="primary" />
                        </div>
                        <div className="col-span-12 md:col-span-6 lg:col-span-3">
                            <StatCard icon="supervised_user_circle" label="Total Clients" value={clientCount.toString()} percentage="+8.4%" color="accent" />
                        </div>
                    </div>

                    <div className="grid grid-cols-12 gap-8">
                        <div className="col-span-12 lg:col-span-8 bg-panel-dark border border-white/5 rounded-2xl p-8 shadow-2xl">
                            <div className="flex items-center justify-between mb-10">
                                <div>
                                    <h4 className="text-xl font-bold text-white">Performance Overview</h4>
                                    <p className="text-sm text-slate-500 mt-1">Aggregated operational efficiency across all units</p>
                                </div>
                                <div className="flex items-center gap-1 bg-white/5 p-1 rounded-lg border border-white/5">
                                    {['30D', '3M', '6M', '1Y'].map((p) => (
                                        <button 
                                            key={p}
                                            onClick={() => setTrendPeriod(p.toLowerCase())}
                                            className={`px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all ${trendPeriod === p.toLowerCase() ? 'bg-primary text-white shadow-lg shadow-primary/20' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
                                        >
                                            {p}
                                        </button>
                                    ))}
                                </div>
                            </div>
                             <div className="relative h-[300px] w-full mt-6 bg-white/[0.01] rounded-2xl border border-white/5 p-8 overflow-hidden">
                                {financeTrends.length > 0 ? (
                                    <div className="relative h-full w-full flex flex-col">
                                        <div className="relative flex-1">
                                            <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
                                                <defs>
                                                    <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                                                        <stop offset="0%" stopColor="#ff7614" stopOpacity="0.2" />
                                                        <stop offset="100%" stopColor="#ff7614" stopOpacity="0" />
                                                    </linearGradient>
                                                </defs>
                                                
                                                {/* Area Fill with Curve */}
                                                <path 
                                                    d={financeTrends.length > 1 ? `M 0 100 
                                                       L 0 ${90 - ((financeTrends[0].Revenue / Math.max(...financeTrends.map(tr => tr.Revenue), 1000)) * 80)} 
                                                       ${financeTrends.slice(1).map((t, i) => {
                                                            const maxVal = Math.max(...financeTrends.map(tr => tr.Revenue), 1000);
                                                            const x = (i + 1) / (financeTrends.length - 1) * 100;
                                                            const y = 90 - ((t.Revenue / maxVal) * 80);
                                                            if (i === 0) {
                                                                const prevX = 0;
                                                                const prevY = 90 - ((financeTrends[0].Revenue / maxVal) * 80);
                                                                const cpX = (prevX + x) / 2;
                                                                const cpY = prevY - 10;
                                                                return `Q ${cpX} ${cpY} ${x} ${y}`;
                                                            }
                                                            return `T ${x} ${y}`;
                                                       }).join(' ')} 
                                                       L 100 100 Z` : ''}
                                                    fill="url(#chartGradient)"
                                                    className="transition-all duration-1000"
                                                />

                                                {/* Path Line with Curve */}
                                                <path 
                                                    d={financeTrends.length > 1 ? `M 0 ${90 - ((financeTrends[0].Revenue / Math.max(...financeTrends.map(tr => tr.Revenue), 1000)) * 80)} 
                                                       ${financeTrends.slice(1).map((t, i) => {
                                                            const maxVal = Math.max(...financeTrends.map(tr => tr.Revenue), 1000);
                                                            const x = (i + 1) / (financeTrends.length - 1) * 100;
                                                            const y = 90 - ((t.Revenue / maxVal) * 80);
                                                            if (i === 0) {
                                                                const prevX = 0;
                                                                const prevY = 90 - ((financeTrends[0].Revenue / maxVal) * 80);
                                                                const cpX = (prevX + x) / 2;
                                                                const cpY = prevY - 10;
                                                                return `Q ${cpX} ${cpY} ${x} ${y}`;
                                                            }
                                                            return `T ${x} ${y}`;
                                                       }).join(' ')}` : 
                                                       financeTrends.length === 1 ? `M 0 ${90 - ((financeTrends[0].Revenue / Math.max(financeTrends[0].Revenue, 1000)) * 80)} L 100 ${90 - ((financeTrends[0].Revenue / Math.max(financeTrends[0].Revenue, 1000)) * 80)}` : ''}
                                                    fill="none"
                                                    stroke="#ff7614"
                                                    strokeWidth="3"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className="transition-all duration-1000"
                                                />
                                            </svg>

                                            {/* Hover Interaction Points */}
                                            <div className="absolute inset-0 flex justify-between px-0">
                                                {financeTrends.map((trend, i) => (
                                                    <div key={i} className="flex-1 group relative flex justify-center">
                                                        <div className="absolute top-0 bottom-0 w-px bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                                        {/* Fixed indicator dot at the top of vertical line for visual feedback */}
                                                        <div className="absolute top-[20%] w-2 h-2 rounded-full bg-primary border-2 border-background-dark opacity-0 group-hover:opacity-100 transition-opacity shadow-[0_0_10px_#ff7614]" />
                                                        
                                                        {/* Tooltip */}
                                                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-panel-dark border border-white/10 px-3 py-2 rounded-lg text-[10px] font-black text-white opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 z-20 shadow-2xl pointer-events-none whitespace-nowrap">
                                                            <p className="text-slate-400 mb-0.5 uppercase tracking-tighter font-bold">{trend.name}</p>
                                                            <p className="text-primary text-sm font-black tracking-tighter">Rs {(trend.Revenue / 1000).toFixed(1)}K</p>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        
                                        {/* X-Axis labels */}
                                        <div className="flex justify-between mt-4 px-2 text-[10px] text-slate-600 font-black uppercase tracking-widest">
                                            {financeTrends.map((t, i) => (
                                                <span key={i}>{t.name}</span>
                                            ))}
                                        </div>

                                        {/* Legend */}
                                        <div className="mt-8 flex items-center gap-8 pt-6 border-t border-white/5">
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full bg-primary shadow-[0_0_8px_rgba(255,118,20,0.4)]"></div>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Revenue</span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className="w-3 h-3 rounded-full bg-accent/40 border border-accent/20"></div>
                                                <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">Projected Growth</span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center italic text-slate-600 text-xs text-center border-2 border-dashed border-white/5 rounded-2xl">
                                        <div className="p-8">
                                            <span className="material-symbols-outlined text-5xl mb-3 opacity-20 block">monitoring</span>
                                            Awaiting financial cycle data...
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="col-span-12 lg:col-span-4 bg-panel-dark border border-white/5 rounded-2xl p-8 shadow-2xl">
                            <div className="flex items-center justify-between mb-10">
                                <div>
                                    <h4 className="text-xl font-bold text-white">Departmental Distribution</h4>
                                    <p className="text-sm text-slate-500 mt-1">Resource allocation by department</p>
                                </div>
                            </div>
                            <div className="flex flex-col gap-5">
                                {deptDistribution.length > 0 ? deptDistribution.map((dept, idx) => (
                                    <div key={dept.name} className="space-y-2">
                                        <div className="flex justify-between text-xs font-medium">
                                            <span className="text-slate-300">{dept.name}</span>
                                            <span className={idx % 2 === 0 ? "text-primary" : "text-[#19a4ff]"}>{dept.percentage}%</span>
                                        </div>
                                        <div className="h-2 bg-white/5 rounded-full overflow-hidden relative">
                                            <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
                                                <rect width={`${dept.percentage}%`} height="100%" fill={idx % 2 === 0 ? "#ff7614" : "#19a4ff"} />
                                            </svg>
                                        </div>
                                    </div>
                                )) : (
                                    <p className="text-xs text-slate-500 italic">No departmental data available</p>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="bg-panel-dark border border-white/5 rounded-2xl overflow-hidden shadow-2xl">
                        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                        <h3 className="text-xl font-bold text-slate-100">Documentation Compliance
                            {employees.length > 0 && (
                                <span className="ml-3 text-xs font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                    {employees.filter(e => !e.cnicFile || !e.contractFile).length} pending
                                </span>
                            )}
                        </h3>
                            <button onClick={() => router.push('/employees')} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold uppercase tracking-widest text-primary transition-all">View All Personnel</button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead className="bg-background-dark/50">
                                    <tr>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-500 tracking-wider">Employee</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-500 tracking-wider">Department</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-500 text-center tracking-wider">CNIC</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-500 text-center tracking-wider">Contract</th>
                                        <th className="px-6 py-4 text-[10px] font-black uppercase text-slate-500 text-center tracking-wider">Action</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-white/5">
                                    {employees.slice(0, 5).map(emp => (
                                        <tr key={emp.id} className="hover:bg-white/[0.02] transition-colors group">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="size-9 rounded-full bg-white/10 overflow-hidden border border-white/10 group-hover:border-primary/50 transition-colors">
                                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                                        <img 
                                                            src={emp.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=ff7614&color=fff`} 
                                                            alt={emp.name} 
                                                            className="size-full object-cover" 
                                                            onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=ff7614&color=fff`; }}
                                                        />
                                                    </div>
                                                    <p className="text-sm font-bold text-slate-100 group-hover:text-primary transition-colors cursor-pointer" onClick={() => router.push(`/employees/${emp.id}`)}>
                                                        {emp.name || `${emp.firstName} ${emp.lastName}`}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-[11px] font-medium text-slate-400 uppercase tracking-tight">{emp.department}</td>
                                            <td className="px-6 py-4 text-center">
                                                {emp.cnicFile ? (
                                                    <a href={emp.cnicFile} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:text-emerald-400 transition-colors" title="View CNIC">
                                                        <span className="material-symbols-outlined text-lg">visibility</span>
                                                    </a>
                                                ) : (
                                                    <span className="material-symbols-outlined text-lg text-slate-600">cancel</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                {emp.contractFile ? (
                                                    <a href={emp.contractFile} target="_blank" rel="noopener noreferrer" className="text-emerald-500 hover:text-emerald-400 transition-colors" title="View Contract">
                                                        <span className="material-symbols-outlined text-lg">visibility</span>
                                                    </a>
                                                ) : (
                                                    <span className="material-symbols-outlined text-lg text-slate-600">cancel</span>
                                                )}
                                            </td>
                                            <td className="px-6 py-4 text-center">
                                                <button onClick={() => router.push(`/employees/${emp.id}`)} className="text-[10px] font-black text-primary hover:underline uppercase tracking-tighter">
                                                    Manage Access
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                    {employees.length === 0 && (
                                        <tr>
                                            <td colSpan={5} className="px-6 py-20 text-center">
                                                <div className="flex flex-col items-center gap-3 opacity-20">
                                                    <span className="material-symbols-outlined text-5xl text-slate-500">folder_open</span>
                                                    <p className="text-sm font-bold uppercase tracking-widest text-slate-500">No personnel records found.</p>
                                                </div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function StatCard({ icon, label, value, percentage, color, isNegative }: { icon: string, label: string, value: string, percentage: string, color: string, isNegative?: boolean }) {
    const isPrimary = color === 'primary';

    return (
        <div className="bg-panel-dark border border-white/5 p-8 rounded-2xl shadow-xl group relative overflow-hidden transition-all hover:translate-y-[-4px] hover:shadow-primary/5">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-2 rounded-lg ${isPrimary ? 'bg-primary/10' : 'bg-[#19a4ff]/10'}`}>
                    <span className={`material-symbols-outlined ${isPrimary ? 'text-primary' : 'text-[#19a4ff]'}`}>{icon}</span>
                </div>
                <span className={`text-xs font-bold ${isNegative ? 'text-red-500' : 'text-[#19a4ff]'}`}>{percentage}</span>
            </div>
            <p className="text-slate-500 text-sm font-medium">{label}</p>
            <h3 className="text-3xl font-bold mt-1 text-white">{value}</h3>
            <div className="mt-4 w-full bg-white/5 h-1 rounded-full overflow-hidden">
                <div className={`h-full ${isPrimary ? 'bg-primary' : 'bg-[#19a4ff]'} w-[70%]`}></div>
            </div>
            <div className={`absolute -right-4 -bottom-4 size-20 ${isPrimary ? 'bg-primary/5' : 'bg-[#19a4ff]/5'} blur-2xl group-hover:scale-150 transition-transform duration-700`}></div>
        </div>
    );
}

