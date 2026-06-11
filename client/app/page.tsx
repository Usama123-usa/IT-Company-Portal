"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";

import { useAuth } from "@/context/AuthContext";
import { authService } from "@/services/authService";

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  React.useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = await authService.login({ email, password });
      
      alert("Login successful!");
      login(data.token, {
          id: data.user.id,
          email: data.user.email,
          name: data.user.name,
          roles: data.user.roles || []
      });
    } catch (error) {
      console.error("Login error:", error);
      const axiosError = error as { response?: { data?: { message?: string } } };
      const message = axiosError.response?.data?.message || "Login failed";
      alert(message);
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col bg-background-dark bg-geometric">
      {/* Navigation */}
      <header className="flex items-center justify-between px-6 md:px-20 py-6 border-b border-border-dark/30 bg-background-dark/50 backdrop-blur-md text-slate-100">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg">
            <span className="material-symbols-outlined text-primary text-2xl">database</span>
          </div>
          <h2 className="text-xl font-bold leading-tight tracking-tight">ERP Portal</h2>
        </div>
        <div className="flex items-center gap-6">
          <a className="text-sm font-medium text-slate-400 hover:text-white transition-colors" href="#">Internal Status</a>
          <button className="flex min-w-[100px] cursor-pointer items-center justify-center rounded-lg h-10 px-5 bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20">
            <span>Help Desk</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-[440px] flex flex-col items-center">
          {/* Login Card */}
          <div className="w-full bg-panel-dark/40 border border-border-dark/50 p-8 md:p-10 rounded-xl shadow-2xl backdrop-blur-sm">
            <div className="mb-10 text-center">
              <h1 className="text-slate-100 text-3xl font-bold mb-2">Welcome Back</h1>
              <p className="text-slate-400 text-sm">Access the corporate resource planning dashboard</p>
            </div>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Email Input */}
              <div className="space-y-2">
                <label className="text-slate-300 text-sm font-medium flex items-center gap-2">
                  <span className="material-symbols-outlined text-xs">alternate_email</span>
                  Email Address
                </label>
                <input
                  className="w-full rounded-lg bg-panel-dark border border-border-dark focus:border-primary focus:ring-1 focus:ring-primary text-slate-100 h-14 px-4 placeholder:text-slate-600 outline-none transition-all"
                  placeholder="name@company.com"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {/* Password Input */}
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <label className="text-slate-300 text-sm font-medium flex items-center gap-2">
                    <span className="material-symbols-outlined text-xs">lock</span>
                    Password
                  </label>
                  <a className="text-xs font-semibold text-accent-blue hover:underline" href="#">Forgot Password?</a>
                </div>
                <div className="relative group">
                  <input
                    className="w-full rounded-lg bg-panel-dark border border-border-dark focus:border-primary focus:ring-1 focus:ring-primary text-slate-100 h-14 pl-4 pr-12 placeholder:text-slate-600 outline-none transition-all"
                    placeholder="Enter your security key"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Remember Me */}
              <div className="flex items-center gap-2 py-1">
                <input
                  className="w-4 h-4 rounded border-border-dark bg-panel-dark text-primary focus:ring-primary focus:ring-offset-background-dark cursor-pointer"
                  id="remember"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                <label className="text-sm text-slate-400 select-none cursor-pointer" htmlFor="remember">
                  Stay signed in for 30 days
                </label>
              </div>

              {/* Submit Button */}
              <div className="space-y-3">
                <button
                  className="w-full bg-primary hover:bg-primary/90 text-white font-bold py-4 rounded-lg shadow-lg shadow-primary/25 transition-all flex items-center justify-center gap-2 active:scale-[0.98]"
                  type="submit"
                >
                  <span>Authenticate</span>
                  <span className="material-symbols-outlined text-sm">login</span>
                </button>
              </div>
            </form>

            {/* Footer Info */}
            <div className="mt-8 pt-8 border-t border-border-dark/50 flex flex-col gap-4">
              <div className="flex items-center gap-3 text-slate-400 text-xs">
                <span className="material-symbols-outlined text-accent-blue text-sm">info</span>
                <p>Authorized access only. Use your single-sign-on credentials provided by IT.</p>
              </div>
            </div>
          </div>

          {/* Footer Links */}
          <div className="mt-8 flex gap-6 text-xs text-slate-500 font-medium">
            <a className="hover:text-primary transition-colors" href="#">Security Policy</a>
            <a className="hover:text-primary transition-colors" href="#">System Status</a>
            <a className="hover:text-primary transition-colors" href="#">Privacy Notice</a>
          </div>
        </div>
      </main>

      {/* Graphic Element */}
      <div className="absolute bottom-0 right-0 p-10 hidden xl:block pointer-events-none opacity-20">
        <div className="flex flex-col gap-4">
          <div className="w-64 h-1 bg-gradient-to-r from-primary/0 via-primary/50 to-primary/0"></div>
          <div className="w-48 h-1 bg-gradient-to-r from-accent-blue/0 via-accent-blue/50 to-accent-blue/0 ml-16"></div>
        </div>
      </div>
    </div>
  );
}
