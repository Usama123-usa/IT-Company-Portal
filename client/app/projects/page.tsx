"use client";
import Sidebar from "@/components/Sidebar";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { projectService } from "@/services/projectService";

interface Project {
    id: number;
    projectTitle: string;
    status: string;
    budget?: number;
    startDate?: string;
    endDate?: string;
    description?: string;
    notes?: string;
    clientName?: string;
    clientCompany?: string;
    clientEmail?: string;
    documentation?: { filename: string; url: string }[];
    priority?: "High" | "Medium" | "Low";
    tags?: string[];
}

export default function ProjectsPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);
    
        const [activeTab, setActiveTab] = useState("All Projects");
    const [search, setSearch] = useState("");
    const [projects, setProjects] = useState<Project[]>([]);
    const [showSummary, setShowSummary] = useState(false);

    const fetchProjects = async () => {
        try {
            const data = await projectService.getAllProjects();
            setProjects(data);
        } catch (error) {
            console.error("Error fetching projects:", error);
            // If it's a JSON parse error, it will show up here as well
            if (error instanceof SyntaxError) {
                console.warn("Received non-JSON response from server.");
            }
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
        if (!token) { router.push("/"); return; }
        fetchProjects();
    }, [router]);

    
    const handleDelete = async (id: number) => {
        if (!confirm("Are you sure you want to delete this project?")) return;
        try {
            await projectService.deleteProject(id);
            setProjects(projects.filter(p => p.id !== id));
        } catch (error) {
            console.error("Delete error:", error);
            alert("An error occurred while deleting");
        }
    };

    const tabs = ["All Projects", "Active", "Completed", "Archive"];

    const filtered = projects.filter(p => {
        const title = p.projectTitle || "";
        const clientCompany = p.clientCompany || "";
        const matchesSearch = title.toLowerCase().includes(search.toLowerCase()) ||
            clientCompany.toLowerCase().includes(search.toLowerCase());

        const matchesTab = activeTab === "All Projects" || p.status === activeTab;
        return matchesSearch && matchesTab;
    });

    const totalProjects = projects.length;
    const activeCount = projects.filter(p => p.status === "Active").length;
    const completedCount = projects.filter(p => p.status === "Completed").length;
    const archiveCount = projects.filter(p => p.status === "Archive").length;
    const totalBudget = projects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);

    if (loading) return (
        <div className="h-screen bg-background-dark flex items-center justify-center">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-primary"></div>
        </div>
    );

    return (
        <div className="flex min-h-screen bg-background-dark">
            {/* Sidebar */}
            <Sidebar />

            {/* Main Content */}
            <main className="flex-1 bg-background-dark">
                {/* Header */}
                <header className="sticky top-0 z-10 bg-background-dark/80 backdrop-blur-md border-b border-neutral-dark px-8 py-6 flex justify-between items-center">
                    <div>
                        <h2 className="text-3xl font-black text-slate-100 tracking-tight">Projects</h2>
                        <div className="flex gap-4 mt-2">
                            {tabs.map(tab => (
                                <button key={tab} onClick={() => setActiveTab(tab)}
                                    className={`text-sm font-medium pb-1 transition-colors ${activeTab === tab ? "text-primary font-bold border-b-2 border-primary" : "text-slate-400 hover:text-slate-200"}`}>
                                    {tab}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="relative hidden md:block">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg">search</span>
                            <input
                                className="bg-neutral-dark border-none rounded-lg pl-10 pr-4 py-2 text-sm focus:ring-1 focus:ring-primary w-64 text-slate-200 outline-none"
                                placeholder="Search projects..."
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                            />
                        </div>
                        <button onClick={() => setShowSummary(!showSummary)} className="text-slate-400 hover:text-primary transition-all p-2 rounded-lg bg-neutral-dark">
                            <span className={`material-symbols-outlined transition-transform duration-300 ${showSummary ? "rotate-180" : ""}`}>expand_more</span>
                        </button>
                        <button onClick={() => router.push("/projects/add")} className="bg-primary hover:bg-primary/90 text-white font-bold text-sm px-6 py-2.5 rounded-xl transition-all flex items-center gap-2 shadow-lg shadow-primary/20">
                            <span className="material-symbols-outlined text-lg">add_circle</span>
                            Add Project
                        </button>
                    </div>
                </header>

                <div className="p-8">
                    {/* Summary Metrics */}
                    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 transition-all duration-300 ease-in-out overflow-hidden ${showSummary ? "max-h-[500px] mb-10 opacity-100" : "max-h-0 mb-0 opacity-0"}`}>
                        <MetricCard
                            label="Total Projects"
                            value={String(totalProjects)}
                            icon="inventory_2"
                            iconColor="text-slate-500"
                            note={<span><span className="text-[#19A4FF]">+12%</span> from last quarter</span>}
                        />
                        <MetricCard
                            label="Active Projects"
                            value={String(activeCount)}
                            icon="rocket_launch"
                            iconColor="text-[#19A4FF]"
                            note={<span>Currently in <span className="text-[#19A4FF]">Development</span></span>}
                        />
                        <MetricCard
                            label="Completed Projects"
                            value={String(completedCount).padStart(2, "0")}
                            icon="task_alt"
                            iconColor="text-green-500"
                            note={<span>Successfully <span className="text-green-500">Delivered</span></span>}
                        />
                        <MetricCard
                            label="Archived Projects"
                            value={String(archiveCount).padStart(2, "0")}
                            icon="archive"
                            iconColor="text-slate-500"
                            note={<span>Stored for <span className="text-[#19A4FF]">Reference</span></span>}
                        />
                        <MetricCard
                            label="Total Budget"
                            value={`$${totalBudget.toLocaleString()}`}
                            icon="payments"
                            iconColor="text-primary"
                            note={<span>Across all <span className="text-[#19A4FF]">Deliverables</span></span>}
                        />
                    </div>

                    {/* Project Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                        {filtered.map(project => (
                            <ProjectCard key={project.id} project={project} onDelete={() => handleDelete(project.id)} />
                        ))}
                        {/* Add New Placeholder */}
                        <div onClick={() => router.push("/projects/add")} className="group border-2 border-dashed border-neutral-dark rounded-xl p-5 flex flex-col items-center justify-center text-slate-500 hover:border-primary hover:text-primary transition-all cursor-pointer min-h-[220px]">
                            <span className="material-symbols-outlined text-4xl mb-2">add_circle</span>
                            <p className="text-sm font-bold uppercase tracking-wider">Create New Project</p>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function MetricCard({ label, value, icon, iconColor, note }: { label: string, value: string, icon: string, iconColor: string, note: React.ReactNode }) {
    return (
        <div className="bg-card-dark rounded-xl p-6 border border-neutral-dark shadow-sm">
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#19A4FF] mb-1">{label}</p>
                    <h4 className="text-3xl font-black text-primary">{value}</h4>
                </div>
                <span className={`material-symbols-outlined ${iconColor}`}>{icon}</span>
            </div>
            <p className="text-[10px] font-medium text-slate-400 mt-4">{note}</p>
        </div>
    );
}

function ProjectCard({ project, onDelete }: { project: Project, onDelete: () => void }) {
    const router = useRouter();
    const clientName = project.clientName || "N/A";
    const clientCompany = project.clientCompany || "Independent";
    const timeline = project.startDate ? `${new Date(project.startDate).toLocaleDateString()} - ${project.endDate ? new Date(project.endDate).toLocaleDateString() : "Present"}` : "Ongoing";
    const priority = project.priority || "Medium";

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "Active": return "bg-blue-500/10 text-blue-500";
            case "Completed": return "bg-green-500/10 text-green-500";
            case "Archive": return "bg-slate-500/10 text-slate-500";
            default: return "bg-blue-500/10 text-blue-500";
        }
    };

    const getPriorityStyle = (p: string) => {
        switch (p) {
            case "High": return "bg-red-600/20 text-red-500 border-red-500 shadow-[0_0_12px_rgba(239,68,68,0.25)]";
            case "Medium": return "bg-orange-500/20 text-orange-500 border-orange-500/30";
            case "Low": return "bg-green-500/20 text-green-500 border-green-500/30";
            default: return "bg-orange-500/20 text-orange-500 border-orange-500/30";
        }
    };

    return (
        <div
            onClick={() => router.push(`/projects/${project.id}`)}
            className="group bg-card-dark rounded-xl p-6 border border-neutral-dark/40 shadow-sm hover:shadow-[0_0_20px_rgba(25,164,255,0.15)] hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 relative flex flex-col gap-3 cursor-pointer"
        >
            {/* TOP SECTION: Title & Priority */}
            <div className="flex justify-between items-start">
                <h3 className="text-white text-lg font-black leading-snug group-hover:text-primary transition-colors flex-grow pr-4">{project.projectTitle}</h3>

                {/* PRIORITY BADGE (Top Right) */}
                <span className={`${getPriorityStyle(priority)} text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border flex-shrink-0`}>
                    {priority}
                </span>
            </div>

            {/* CLIENT SECTION */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-slate-500 text-base">person</span>
                    <p className="text-sm font-medium">
                        <span className="text-white font-bold">{clientName}</span>
                        <span className="text-slate-500 ml-1.5 font-semibold text-xs border border-white/5 bg-white/5 px-1.5 py-0.5 rounded italic">({clientCompany})</span>
                    </p>
                </div>

                {/* STATUS BADGE */}
                <span className={`${getStatusStyle(project.status)} text-[9px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full`}>
                    {project.status || "Active"}
                </span>
            </div>

            {/* TAGS SECTION */}
            {project.tags && project.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 min-h-[22px]">
                    {project.tags.map(tag => (
                        <span key={tag} className="bg-[#FF7615]/5 text-[#FF7615] border border-[#FF7615]/10 px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider">
                            {tag}
                        </span>
                    ))}
                </div>
            )}

            {/* INTERNAL NOTES (Maintained) */}
            {project.notes && (
                <div className="bg-neutral-dark/40 rounded-lg p-3 border border-white/5 relative">
                    <p className="text-[10px] font-black uppercase tracking-wider text-[#19A4FF] mb-1 flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">event_note</span>
                        Internal Notes
                    </p>
                    <p className="text-slate-500 text-[10px] italic leading-relaxed line-clamp-1">
                        {project.notes}
                    </p>
                </div>
            )}

            {/* BOTTOM SECTION: Date (Left) & Actions (Right) */}
            <div className="mt-auto flex justify-between items-center pt-3 border-t border-white/5">
                {/* DATE (Bottom Left) */}
                <div className="flex items-center gap-2 text-slate-500">
                    <span className="material-symbols-outlined text-sm">calendar_month</span>
                    <span className="text-[11px] font-medium tracking-tight italic">{timeline}</span>
                </div>

                {/* BOTTOM ACTIONS (Edit/Delete icons) */}
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                    <button onClick={() => router.push(`/projects/edit/${project.id}`)} className="text-slate-600 hover:text-primary transition-all p-1 rounded-md hover:bg-primary/10">
                        <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                    <button onClick={onDelete} className="text-slate-600 hover:text-red-500 transition-all p-1 rounded-md hover:bg-red-500/10">
                        <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
