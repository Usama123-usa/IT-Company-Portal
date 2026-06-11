"use client";
import Sidebar from "@/components/Sidebar";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { projectService } from "@/services/projectService";
import { employeeService } from "@/services/employeeService";
import { fileService } from "@/services/fileService";



interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    department: string;
    imageUrl?: string;
}

interface TeamMember {
    id?: number;
    employeeId: Employee;
    task: string;
    assignedDate: string;
}

interface Project {
    id: number;
    projectTitle: string;
    status: string;
    priority?: string;
    budget?: number;
    startDate?: string;
    endDate?: string;
    description?: string;
    notes?: string;
    clientName?: string;
    clientEmail?: string;
    clientPhone?: string;
    clientCompany?: string;
    clientCountry?: string;
    documentation?: { filename: string; url: string }[];
    team?: TeamMember[];
}

export default function ProjectDetailsPage() {
    const { id } = useParams();
    const router = useRouter();
    const [project, setProject] = useState<Project | null>(null);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    // Team member form state
    const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
    const [memberTask, setMemberTask] = useState("");

    const fetchProject = useCallback(async () => {
        try {
            const data = await projectService.getProjectById(parseInt(id as string));
            setProject(data);
        } catch (error) {
            console.error("Error fetching project:", error);
        } finally {
            setLoading(false);
        }
    }, [id]);

    const fetchEmployees = useCallback(async () => {
        try {
            const data = await employeeService.getAllEmployees();
            setEmployees(data);
        } catch (error) {
            console.error("Error fetching employees:", error);
        }
    }, []);

    useEffect(() => {
        if (id) {
            fetchProject();
            fetchEmployees();
        }
    }, [id, fetchProject, fetchEmployees]);

    const handleMarkAsCompleted = async () => {
        if (!project || updating) return;
        setUpdating(true);
        try {
            await projectService.updateProject(parseInt(id as string), { ...project, status: "Completed" });
            await fetchProject(); // Refresh data
        } catch (error) {
            console.error("Error updating status:", error);
            alert("Failed to update status");
        } finally {
            setUpdating(false);
        }
    };

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!e.target.files || e.target.files.length === 0 || !project) return;
        setUpdating(true);
        try {
            const documentation = [...(project.documentation || [])];
            const files = Array.from(e.target.files);

            for (const file of files) {
                const uploadData = new FormData();
                uploadData.append("file", file);

                const { url } = await fileService.upload(uploadData);
                documentation.push({ filename: file.name, url });
            }

            // Update Project in DB
            await projectService.updateProject(parseInt(id as string), { ...project, documentation });
            await fetchProject();
        } catch (error) {
            console.error("Upload error:", error);
            alert(error instanceof Error ? error.message : "Error uploading files");
        } finally {
            setUpdating(false);
        }
    };

    const handleAddMember = async () => {
        if (!project || !selectedEmployeeId || !memberTask || updating) return;
        setUpdating(true);
        try {
            const newTeam = [...(project.team || [])];
            // Check if already in team
            if (newTeam.some(m => m.employeeId && m.employeeId.id.toString() === selectedEmployeeId)) {
                alert("This employee is already a member of the project team.");
                setUpdating(false);
                return;
            }

            await projectService.updateProject(parseInt(id as string), {
                ...project,
                team: [
                    ...(project.team || []).filter(m => m.employeeId).map(m => ({ employeeId: m.employeeId.id, task: m.task, assignedDate: m.assignedDate })),
                    { employeeId: parseInt(selectedEmployeeId), task: memberTask }
                ]
            });

            await fetchProject();
            setSelectedEmployeeId("");
            setMemberTask("");
        } catch (error) {
            console.error("Error adding team member:", error);
            alert("Failed to add team member");
        } finally {
            setUpdating(false);
        }
    };

    const handleRemoveMember = async (employeeId: string) => {
        if (!project || updating) return;
        if (!confirm("Are you sure you want to remove this team member?")) return;
        setUpdating(true);
        try {
            await projectService.updateProject(parseInt(id as string), {
                ...project,
                team: (project.team || [])
                    .filter(m => m.employeeId && m.employeeId.id.toString() !== employeeId)
                    .map(m => ({ employeeId: m.employeeId.id, task: m.task, assignedDate: m.assignedDate }))
            });

            await fetchProject();
        } catch (error) {
            console.error("Error removing team member:", error);
            alert("Failed to remove team member");
        } finally {
            setUpdating(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-[#080808] flex items-center justify-center text-white">
                <div className="animate-pulse flex flex-col items-center gap-4">
                    <div className="h-12 w-48 bg-white/5 rounded-lg"></div>
                    <p className="text-slate-500 font-medium tracking-widest text-xs uppercase">Loading Project Details...</p>
                </div>
            </div>
        );
    }

    if (!project) {
        return (
            <div className="min-h-screen bg-[#080808] flex items-center justify-center text-white">
                <div className="text-center space-y-4">
                    <h1 className="text-2xl font-bold">Project Not Found</h1>
                    <button
                        onClick={() => router.push("/projects")}
                        className="text-primary hover:underline font-bold"
                    >
                        Back to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    const timeline = project.startDate ? `${new Date(project.startDate).toLocaleDateString()} - ${project.endDate ? new Date(project.endDate).toLocaleDateString() : "Present"}` : "Ongoing";

    const getStatusStyle = (status: string) => {
        switch (status) {
            case "Active": return "bg-accent-blue/20 text-accent-blue border-accent-blue/30 shadow-[0_0_10px_rgba(25,164,255,0.2)]";
            case "Completed": return "bg-green-500/20 text-green-500 border-green-500/30";
            case "Archive": return "bg-slate-500/20 text-slate-500 border-slate-500/30";
            default: return "bg-accent-blue/20 text-accent-blue border-accent-blue/30";
        }
    };

    return (
        <div className="min-h-screen bg-[#080808] text-slate-100 font-display flex transition-all duration-300">
            {/* Sidebar Navigation */}
            <Sidebar />

            {/* Main Content Scroll Area */}
            <div className="flex-1">
                {/* Header */}
                <header className="h-16 border-b border-[#2a2a2a] flex items-center justify-between px-8 bg-[#121212]/50 backdrop-blur-md sticky top-0 z-10">
                    <div className="flex items-center gap-4 w-1/3">
                        <div className="relative w-full max-w-sm">
                            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-xl">search</span>
                            <input className="w-full bg-[#2a2a2a]/50 border-none rounded-xl pl-10 pr-4 py-2 text-sm focus:ring-1 focus:ring-primary text-slate-200" placeholder="Search..." type="text" />
                        </div>
                    </div>
                    <div className="flex items-center gap-6">
                        <div className="relative cursor-pointer text-slate-400 hover:text-white">
                            <span className="material-symbols-outlined">notifications</span>
                            <span className="absolute top-0 right-0 w-2 h-2 bg-primary rounded-full border-2 border-background-dark"></span>
                        </div>
                        <div className="flex items-center gap-3 pl-6 border-l border-[#2a2a2a] cursor-pointer group">
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-white leading-none">Admin User</p>
                                <p className="text-xs text-slate-500 mt-1">Project Lead</p>
                            </div>
                            <div className="size-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-primary group-hover:border-primary transition-colors">
                                <span className="material-symbols-outlined">person</span>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="overflow-y-auto max-w-7xl mx-auto w-full space-y-8 p-12">
                    {/* Top Section */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                        <div>
                            <div className="flex items-center gap-4 mb-2">
                                <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full ${getStatusStyle(project.status)} text-xs font-black uppercase tracking-widest border`}>
                                    <span className={`size-1.5 rounded-full bg-current ${project.status === 'Active' ? 'animate-pulse' : ''}`}></span>
                                    {project.status || 'Active'}
                                </span>
                                <span className="text-slate-500 text-sm flex items-center gap-1 font-medium">
                                    <span className="material-symbols-outlined text-sm">calendar_today</span>
                                    {timeline}
                                </span>
                            </div>
                            <h2 className="text-4xl font-black text-white tracking-tight">{project.projectTitle}</h2>
                        </div>
                        <div className="flex gap-3">
                            <button
                                onClick={() => router.push(`/projects/edit/${project.id}`)}
                                className="bg-[#121212] border border-[#2a2a2a] text-white px-5 py-2.5 rounded-xl font-bold text-sm hover:bg-[#2a2a2a] transition-colors flex items-center gap-2"
                            >
                                <span className="material-symbols-outlined text-lg">edit</span>
                                Edit Project
                            </button>
                            <button
                                onClick={handleMarkAsCompleted}
                                disabled={project.status === "Completed" || updating}
                                className={`px-5 py-2.5 rounded-xl font-bold text-sm transition-all flex items-center gap-2 shadow-[0_0_15px_rgba(236,91,19,0.3)] ${project.status === "Completed" ? 'bg-green-500/20 text-green-500 cursor-default shadow-none border border-green-500/30' : 'bg-primary text-white hover:brightness-110'}`}
                            >
                                <span className="material-symbols-outlined text-lg">check_circle</span>
                                {updating ? 'Updating...' : project.status === "Completed" ? 'Completed' : 'Mark as Completed'}
                            </button>
                        </div>
                    </div>

                    {/* Main Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 text-slate-100">
                        {/* Left: Info & Tasks */}
                        <div className="lg:col-span-2 space-y-8">
                            {/* Project Information */}
                            <section className="bg-[#121212] p-6 border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/40">
                                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-accent-blue">info</span>
                                    Project Information
                                </h3>
                                <div className="space-y-4">
                                    <p className="text-slate-400 leading-relaxed text-sm italic">
                                        {project.description || "No project description provided."}
                                    </p>
                                    {project.notes && (
                                        <div className="mt-4 pt-4 border-t border-white/5">
                                            <p className="text-[10px] font-black uppercase tracking-wider text-[#19A4FF] mb-2 flex items-center gap-1 text-slate-100">
                                                <span className="material-symbols-outlined text-xs">event_note</span>
                                                Internal Notes
                                            </p>
                                            <p className="text-slate-500 text-sm leading-relaxed">
                                                {project.notes}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Project Team Section */}
                            <section className="bg-[#121212] p-6 border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/40">
                                <h3 className="text-lg font-bold text-white mb-6 flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                        <span className="material-symbols-outlined text-orange-500">group</span>
                                        Project Team
                                    </div>
                                    <span className="text-[10px] uppercase tracking-widest text-slate-500 font-black">
                                        {project.team?.length || 0} Members
                                    </span>
                                </h3>

                                {/* Add Member Form */}
                                <div className="bg-white/5 p-4 rounded-xl border border-white/5 mb-6">
                                    <p className="text-[10px] font-black uppercase tracking-wider text-primary mb-4">Add Team Member</p>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                        <div>
                                            <label htmlFor="employee-select" className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Select Employee</label>
                                            <select
                                                id="employee-select"
                                                title="Select an employee to add to the team"
                                                value={selectedEmployeeId}
                                                onChange={(e) => setSelectedEmployeeId(e.target.value)}
                                                className="w-full bg-[#1A1A1A] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-primary outline-none"
                                            >
                                                <option value="">Choose Employee...</option>
                                                {employees.map(emp => (
                                                    <option key={emp.id} value={emp.id}>
                                                        {emp.firstName} {emp.lastName} ({emp.department})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-[10px] text-slate-500 uppercase font-bold mb-1 block">Assign Task / Note</label>
                                            <input
                                                type="text"
                                                value={memberTask}
                                                onChange={(e) => setMemberTask(e.target.value)}
                                                placeholder="e.g. Lead Designer"
                                                className="w-full bg-[#1A1A1A] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:ring-1 focus:ring-primary outline-none"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleAddMember}
                                        disabled={!selectedEmployeeId || !memberTask || updating}
                                        className="w-full py-2 bg-primary/10 text-primary border border-primary/20 rounded-lg text-xs font-bold uppercase hover:bg-primary hover:text-white transition-all disabled:opacity-50"
                                    >
                                        Add Member to Project
                                    </button>
                                </div>

                                {/* Team List */}
                                <div className="space-y-3">
                                    {project.team && project.team.length > 0 ? (
                                        project.team.map((member, idx) => {
                                            if (!member.employeeId) return null;
                                            return (
                                                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-white/[0.02] border border-white/5 group hover:bg-white/[0.04] transition-all">
                                                    <div className="flex items-center gap-3">
                                                        <div className="size-10 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center overflow-hidden">
                                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                                            <img
                                                                src={member.employeeId.imageUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent((member.employeeId.firstName || '') + ' ' + (member.employeeId.lastName || ''))}&background=ff7614&color=fff`}
                                                                alt="Avatar"
                                                                className="size-full object-cover"
                                                                onError={(e) => { (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${encodeURIComponent((member.employeeId.firstName || '') + ' ' + (member.employeeId.lastName || ''))}&background=ff7614&color=fff`; }}
                                                            />
                                                        </div>
                                                        <div>
                                                            <p className="text-sm font-bold text-white leading-tight">
                                                                {member.employeeId.firstName} {member.employeeId.lastName}
                                                            </p>
                                                            <p className="text-[10px] text-slate-500 font-medium">
                                                                {member.task}
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-right hidden sm:block">
                                                            <p className="text-[10px] text-slate-600 font-bold uppercase tracking-tighter">Assigned</p>
                                                            <p className="text-[10px] text-slate-400 font-medium">{member.assignedDate ? new Date(member.assignedDate).toLocaleDateString() : 'N/A'}</p>
                                                        </div>
                                                        <button
                                                            onClick={() => handleRemoveMember(member.employeeId.id.toString())}
                                                            className="size-8 rounded-lg bg-red-500/10 text-red-500 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500 hover:text-white"
                                                        >
                                                            <span className="material-symbols-outlined text-lg">person_remove</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="py-12 text-center text-slate-500 italic text-sm border-2 border-dashed border-white/5 rounded-2xl">
                                            No team members assigned yet.
                                        </div>
                                    )}
                                </div>
                            </section>

                            {/* Client Information */}
                            <section className="bg-[#121212] p-6 border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/40">
                                <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-accent-blue">corporate_fare</span>
                                    Client Information
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12">
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Client Name</p>
                                        <p className="text-sm text-white font-bold">{project.clientName || "N/A"}</p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Company</p>
                                        <p className="text-sm text-white font-bold">{project.clientCompany || "Independent"}</p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Email Address</p>
                                        <p className="text-sm text-accent-blue font-bold">{project.clientEmail || "No email provided"}</p>
                                    </div>
                                    <div>
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-wider mb-1">Country</p>
                                        <p className="text-sm text-white font-bold">{project.clientCountry || "Not specified"}</p>
                                    </div>
                                </div>
                            </section>

                            {/* Project Documentation */}
                            <section className="bg-[#121212] border border-[#2a2a2a] overflow-hidden rounded-2xl shadow-2xl shadow-black/40">
                                <div className="p-6 border-b border-[#2a2a2a] flex items-center justify-between">
                                    <h3 className="text-lg font-bold text-white flex items-center gap-2 text-slate-100">
                                        <span className="material-symbols-outlined text-accent-blue">description</span>
                                        Project Documentation
                                    </h3>
                                    <div className="flex items-center gap-3">
                                        <input
                                            type="file"
                                            multiple
                                            id="direct-upload"
                                            className="hidden"
                                            title="Upload documents"
                                            onChange={handleFileUpload}
                                        />
                                        <button
                                            onClick={() => document.getElementById('direct-upload')?.click()}
                                            disabled={updating}
                                            className="text-primary text-sm font-bold flex items-center gap-1 hover:underline disabled:opacity-50"
                                        >
                                            <span className="material-symbols-outlined text-lg">upload_file</span>
                                            {updating ? 'Uploading...' : 'Upload'}
                                        </button>
                                    </div>
                                </div>
                                <div className="divide-y divide-[#2a2a2a]">
                                    {project.documentation && project.documentation.length > 0 ? (
                                        project.documentation.map((doc, idx) => (
                                            <div key={idx} className="flex items-center justify-between p-4 px-6 hover:bg-white/2 transition-colors">
                                                <div className="flex items-center gap-4">
                                                    <div className="bg-red-500/10 p-2 rounded-lg">
                                                        <span className="material-symbols-outlined text-red-500">picture_as_pdf</span>
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-white">{doc.filename}</p>
                                                        <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tight">Attachment • Document</p>
                                                    </div>
                                                </div>
                                                <a href={doc.url} target="_blank" rel="noopener noreferrer" className="material-symbols-outlined text-slate-500 cursor-pointer hover:text-white transition-colors">download</a>
                                            </div>
                                        ))
                                    ) : (
                                        <div className="p-8 text-center text-slate-500 italic text-sm">No documentation uploaded for this project.</div>
                                    )}
                                </div>
                            </section>
                        </div>

                        {/* Right Column: Budget & Tasks */}
                        <div className="space-y-8">
                            {/* Budget Overview */}
                            <section className="bg-[#121212] p-6 border border-[#2a2a2a] rounded-2xl shadow-2xl shadow-black/40 whitespace-nowrap">
                                <h3 className="text-lg font-bold text-white mb-6 flex items-center gap-2">
                                    <span className="material-symbols-outlined text-primary">monetization_on</span>
                                    Budget Overview
                                </h3>
                                <div className="space-y-6">
                                    <div className="bg-white/5 p-4 rounded-xl border border-white/5 overflow-hidden">
                                        <p className="text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em] mb-1">Total Project Budget</p>
                                        <p className="text-4xl font-black text-white leading-none tracking-tight">
                                            ${project.budget?.toLocaleString() || "0"}
                                            <span className="text-lg text-slate-500 font-medium tracking-normal">.00</span>
                                        </p>
                                    </div>
                                    <div className="space-y-2">
                                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest px-1">
                                            <span className="text-slate-500">Utilization Progress</span>
                                            <span className="text-primary">62%</span>
                                        </div>
                                        <div className="h-3 w-full bg-[#2a2a2a] rounded-full overflow-hidden p-0.5">
                                            <div className="h-full bg-gradient-to-r from-primary to-orange-400 rounded-full shadow-[0_0_10px_rgba(236,91,19,0.3)] w-[62%]" ></div>
                                        </div>
                                    </div>
                                </div>
                            </section>

                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
