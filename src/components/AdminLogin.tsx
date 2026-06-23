import React, { useState } from "react";
import { Shield, Mail, Lock, Eye, EyeOff, AlertCircle, ArrowLeft } from "lucide-react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login fail. Please check coordinates.");
      }

      // Save token & user
      localStorage.setItem("balanza_admin_jwt", data.token);
      localStorage.setItem("balanza_admin_user", JSON.stringify(data.user));
      localStorage.setItem("balanza_admin_authorized", "true");

      // Redirect to /admin
      window.history.pushState({}, "", "/admin");
      window.dispatchEvent(new Event("popstate"));
    } catch (err: any) {
      setError(err.message || "Unable to authorize. Please contact support.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0D14] flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans select-none antialiased">
      <div className="absolute top-6 left-6">
        <button
          onClick={() => {
            window.history.pushState({}, "", "/");
            window.dispatchEvent(new Event("popstate"));
          }}
          className="flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-all cursor-pointer uppercase tracking-widest"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Store</span>
        </button>
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="h-14 w-14 bg-[#A7E22E]/10 border border-[#A7E22E]/20 rounded-2xl flex items-center justify-center text-[#A7E22E] shadow-2xs">
            <Shield className="h-7 w-7" />
          </div>
        </div>
        <h2 className="mt-5 text-center text-xl font-display font-black text-white uppercase tracking-wider">
          Security Console Access
        </h2>
        <p className="mt-1 text-center text-xs text-slate-400 max-w-xs mx-auto">
          Administrative clearance required to alter catalog inventory, orders system, and layout CMS parameters.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md p-1">
        <div className="bg-[#121620] py-8 px-6 sm:px-10 border border-slate-800 shadow-2xl rounded-2xl">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 mb-6 flex items-start gap-2.5 text-left animate-slide-down">
              <AlertCircle className="h-4.5 w-4.5 text-rose-500 shrink-0 mt-0.5" />
              <div className="text-xs font-bold text-rose-400 leading-relaxed">
                {error}
              </div>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                Administrator Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@balanza.com"
                  className="block w-full pl-10 pr-4 py-3 bg-[#0A0D14]/80 border border-slate-800 rounded-xl text-xs font-semibold text-white placeholder-slate-600 focus:outline-none focus:border-[#A7E22E] focus:ring-1 focus:ring-[#A7E22E] transition-all"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
                Clearance Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="block w-full pl-10 pr-10 py-3 bg-[#0A0D14]/80 border border-slate-800 rounded-xl text-xs font-semibold text-white placeholder-slate-600 focus:outline-none focus:border-[#A7E22E] focus:ring-1 focus:ring-[#A7E22E] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-350 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex justify-center py-3.5 px-4 bg-[#A7E22E] hover:bg-[#bbf045] disabled:bg-slate-700 text-slate-950 text-xs font-black uppercase tracking-wider rounded-xl shadow-lg hover:shadow-xl active:scale-[0.98] transition-all cursor-pointer font-sans"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4 text-slate-950" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Clearing Access...</span>
                  </span>
                ) : (
                  <span>Verify Identity & Authenticate</span>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="mt-8 text-center">
        <p className="text-[10px] text-slate-500">
          SECURE ENCRYPTED AES CONNECTION / IP: GATEWAY / SHIELD-ACTIVE
        </p>
      </div>
    </div>
  );
}
