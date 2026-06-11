"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { projectService } from "@/services/projectService";
import { fileService } from "@/services/fileService";



export default function EditProjectPage() {
    const router = useRouter();
    const { id } = useParams();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [existingDocs, setExistingDocs] = useState<{ filename: string; url: string }[]>([]);
    const [files, setFiles] = useState<File[]>([]);
    const [formData, setFormData] = useState({
        projectTitle: "",
        startDate: "",
        endDate: "",
        category: "",
        budget: "",
        projectSource: "",
        description: "",
        notes: "",
        clientName: "",
        clientEmail: "",
        clientPhone: "",
        clientCompany: "",
        clientCountry: "",
        status: "Active",
        priority: "Medium",
        tags: [] as string[],
    });
    const [tagInput, setTagInput] = useState("");

    useEffect(() => {
        const fetchProject = async () => {
            try {
                const data = await projectService.getProjectById(parseInt(id as string));
                setExistingDocs(data.documentation || []);
                setFormData({
                    projectTitle: data.projectTitle || "",
                    startDate: data.startDate ? data.startDate.split("T")[0] : "",
                    endDate: data.endDate ? data.endDate.split("T")[0] : "",
                    category: data.category || "",
                    budget: data.budget || "",
                    projectSource: data.projectSource || "",
                    description: data.description || "",
                    notes: data.notes || "",
                    clientName: data.clientName || "",
                    clientEmail: data.clientEmail || "",
                    clientPhone: data.clientPhone || "",
                    clientCompany: data.clientCompany || "",
                    clientCountry: data.clientCountry || "",
                    status: data.status || "Active",
                    priority: data.priority || "Medium",
                    tags: data.tags || [],
                });
            } catch (error) {
                console.error("Fetch error:", error);
                alert("Project not found");
                router.push("/projects");
            } finally {
                setLoading(false);
            }
        };
        if (id) fetchProject();
    }, [id, router]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFiles(Array.from(e.target.files));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            const documentation = [...existingDocs];

            // 1. Upload Files if selected
            if (files.length > 0) {
                for (const file of files) {
                    const uploadData = new FormData();
                    uploadData.append("file", file);

                    const { url } = await fileService.upload(uploadData);
                    documentation.push({ filename: file.name, url });
                }
            }

            // 2. Update Project
            const projectPayload = {
                ...formData,
                documentation,
            };

            await projectService.updateProject(parseInt(id as string), projectPayload);
            router.push("/projects");
        } catch (error: unknown) {
            console.error("Submission error:", error);
            const err = error as { response?: { data?: { message?: string } }, message?: string };
            const message = err.response?.data?.message || err.message || "An error occurred";
            alert(message);
        } finally {
            setSubmitting(false);
        }
    };

    const addTag = (tag: string) => {
        const trimmed = tag.trim();
        if (trimmed && !formData.tags.includes(trimmed)) {
            setFormData(prev => ({ ...prev, tags: [...prev.tags, trimmed] }));
        }
        setTagInput("");
    };

    const removeTag = (tagToRemove: string) => {
        setFormData(prev => ({ ...prev, tags: prev.tags.filter(t => t !== tagToRemove) }));
    };

    const handleTagKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") {
            e.preventDefault();
            addTag(tagInput);
        }
    };

    if (loading) return <div className="h-screen bg-[#080808] flex items-center justify-center"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-[#FF7615]"></div></div>;

    return (
        <div className="bg-[#080808] text-gray-200 min-h-screen font-sans antialiased">
            <style jsx>{`
        .btn-glow:hover {
          box-shadow: 0 0 15px rgba(255, 118, 21, 0.4);
        }
        textarea::-webkit-scrollbar {
          width: 8px;
        }
        textarea::-webkit-scrollbar-track {
          background: #1A1A1A;
        }
        textarea::-webkit-scrollbar-thumb {
          background: #333;
          border-radius: 4px;
        }
      `}</style>
            {/* BEGIN: Main Layout */}
            <div className="flex min-h-screen bg-[#080808]">
                {/* Sidebar Navigation Removed as per requirements */}

                <main className="flex-1 p-6 sm:p-12 custom-scrollbar flex flex-col items-center py-12">
                    {/* BEGIN: Form Card Container */}
                    <div className="w-full max-w-2xl bg-[#121212] rounded-2xl shadow-2xl border border-white/5 overflow-hidden">
                        <header className="p-8 border-b border-white/5 bg-white/2">
                            <h1 className="text-3xl font-bold text-white tracking-tight">Edit Project</h1>
                            <p className="text-[#19A4FF] mt-2 text-sm font-medium">Update project parameters and workflow</p>
                        </header>

                        <form onSubmit={handleSubmit} className="p-8 space-y-6">
                            <div className="space-y-2">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="projectTitle">Project Title</label>
                                <input
                                    className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600"
                                    id="projectTitle"
                                    name="projectTitle"
                                    required
                                    type="text"
                                    value={formData.projectTitle}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2 min-w-0">
                                    <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="startDate">Start Date</label>

                                    <input
                                        className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all [color-scheme:dark]"
                                        id="startDate"
                                        name="startDate"
                                        type="date"
                                        value={formData.startDate}
                                        onChange={handleChange}
                                    />
                                </div>
                                <div className="space-y-2 min-w-0">
                                    <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="endDate">End Date</label>

                                    <input
                                        className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all [color-scheme:dark]"
                                        id="endDate"
                                        name="endDate"
                                        type="date"
                                        value={formData.endDate}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2 min-w-0">
                                    <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="category">Project Category</label>

                                    <select
                                        className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all appearance-none"
                                        id="category"
                                        name="category"
                                        value={formData.category}
                                        onChange={handleChange}
                                    >
                                        <option value="">Select Category</option>
                                        <option value="software">Software Development</option>
                                        <option value="marketing">Marketing Campaign</option>
                                        <option value="infrastructure">Infrastructure</option>
                                        <option value="research">Research & Development</option>
                                    </select>
                                </div>
                                <div className="space-y-2 min-w-0">
                                    <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="status">Status</label>

                                    <select
                                        className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all appearance-none"
                                        id="status"
                                        name="status"
                                        value={formData.status}
                                        onChange={handleChange}
                                    >
                                        <option value="Active">Active</option>
                                        <option value="Completed">Completed</option>
                                        <option value="Archive">Archive</option>
                                    </select>
                                </div>
                            </div>

                            {/* BEGIN: Priority Field */}
                            <div className="space-y-2">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="priority">Project Priority</label>
                                <select
                                    className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all appearance-none"
                                    id="priority"
                                    name="priority"
                                    value={formData.priority}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="High">High</option>
                                    <option value="Medium">Medium</option>
                                    <option value="Low">Low</option>
                                </select>
                            </div>

                            <div className="space-y-2">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="budget">Estimated Budget (USD)</label>
                                <input
                                    className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600"
                                    id="budget"
                                    name="budget"
                                    type="number"
                                    value={formData.budget}
                                    onChange={handleChange}
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="description">Short Description</label>
                                <textarea
                                    className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600 resize-none"
                                    id="description"
                                    name="description"
                                    placeholder="Briefly describe the project scope..."
                                    rows={3}
                                    maxLength={500}
                                    value={formData.description}
                                    onChange={handleChange}
                                />
                                <p className="text-[10px] text-gray-500 text-right">{formData.description.length}/500 characters</p>
                            </div>

                             {/* BEGIN: Tags Section */}
                            <div className="space-y-3">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider">Project Tags</label>
                                
                                {/* Tag Chips */}
                                <div className="flex flex-wrap gap-2 mb-2">
                                    {formData.tags.map(tag => (
                                        <span key={tag} className="flex items-center gap-1.5 bg-[#FF7615]/10 text-[#FF7615] border border-[#FF7615]/20 px-3 py-1 rounded-full text-xs font-bold group">
                                            {tag}
                                            <button type="button" onClick={() => removeTag(tag)} className="hover:text-white transition-colors">
                                                <span className="material-symbols-outlined text-xs">close</span>
                                            </button>
                                        </span>
                                    ))}
                                </div>

                                {/* Predefined Tags */}
                                <div className="flex flex-wrap gap-2 mb-3">
                                    {["Completed", "Process", "R&D", "Critical", "External"].map(preTag => (
                                        !formData.tags.includes(preTag) && (
                                            <button
                                                key={preTag}
                                                type="button"
                                                onClick={() => addTag(preTag)}
                                                className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded border border-white/5 bg-white/5 text-slate-500 hover:border-primary/40 hover:text-primary transition-all"
                                            >
                                                + {preTag}
                                            </button>
                                        )
                                    ))}
                                </div>

                                <div className="flex gap-2">
                                    <input
                                        className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600"
                                        placeholder="Add custom tag and press Enter"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleTagKeyPress}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => addTag(tagInput)}
                                        className="px-4 bg-white/5 border border-white/10 text-white rounded-lg hover:bg-white/10 transition-all font-bold text-sm"
                                    >
                                        Add
                                    </button>
                                </div>
                            </div>
                            {/* END: Tags Section */}

                             <div className="space-y-2">
                                <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="notes">Internal Notes / Discussions</label>
                                <textarea
                                    className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600 resize-none"
                                    id="notes"
                                    name="notes"
                                    placeholder="Add private discussion, client feedback, or internal updates..."
                                    rows={4}
                                    maxLength={1000}
                                    value={formData.notes}
                                    onChange={handleChange}
                                />
                                <p className="text-[10px] text-gray-500 text-right">{formData.notes.length}/1000 characters</p>
                            </div>

                            <div className="pt-4 border-t border-white/5 space-y-6">
                                <h2 className="text-lg font-bold text-white">Client Information</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2 min-w-0">
                                        <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="clientName">Name</label>

                                        <input
                                            className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600"
                                            id="clientName"
                                            name="clientName"
                                            type="text"
                                            value={formData.clientName}
                                            onChange={handleChange}
                                        />
                                    </div>
                                    <div className="space-y-2 min-w-0">
                                        <label className="block text-[#19A4FF] text-sm font-semibold uppercase tracking-wider" htmlFor="clientCompany">Company</label>

                                        <input
                                            className="w-full bg-[#1A1A1A] border border-white/10 text-white rounded-lg px-4 py-3 focus:ring-1 focus:ring-[#FF7615] focus:border-[#FF7615] outline-none transition-all placeholder:text-gray-600"
                                            id="clientCompany"
                                            name="clientCompany"
                                            type="text"
                                            value={formData.clientCompany}
                                            onChange={handleChange}
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-white/5 space-y-4">
                                <h2 className="text-lg font-bold text-white">Update Documentation</h2>
                                <div className="relative border-2 border-dashed border-white/10 rounded-xl p-8 text-center hover:border-[#FF7615]/50 transition-colors group cursor-pointer">
                                    <input
                                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                        id="project-docs"
                                        name="project-docs"
                                        type="file"
                                        multiple
                                        title="Upload Project Documentation"
                                        onChange={handleFileChange}
                                    />
                                    <div className="space-y-2">
                                        <div className="mx-auto w-12 h-12 bg-[#FF7615]/10 rounded-full flex items-center justify-center">
                                            <svg className="w-6 h-6 text-[#FF7615]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                <path d="7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2"></path>
                                            </svg>
                                        </div>
                                        <p className="text-sm text-white font-medium">
                                            {files.length > 0
                                                ? `${files.length} file(s) selected: ${files.map(f => f.name).join(", ")}`
                                                : "Click to upload or drag and drop"}
                                        </p>
                                        <p className="text-xs text-gray-500">Attach project documents (PDF, DOCX, etc.)</p>
                                    </div>
                                </div>
                            </div>



                            <div className="pt-6 flex flex-col sm:flex-row-reverse gap-4 items-center">
                                <button
                                    disabled={submitting}
                                    className="w-full sm:w-auto px-10 py-3.5 bg-[#FF7615] text-white font-bold rounded-lg btn-glow transition-all transform hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-50"
                                    type="submit"
                                >
                                    {submitting ? "Updating..." : "Save Changes"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => router.push("/projects")}
                                    className="text-gray-400 hover:text-white text-sm font-medium transition-colors px-4 py-2"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    </div>
                    {/* END: Form Card Container */}
                </main>
            </div>
        </div>
    );
}
