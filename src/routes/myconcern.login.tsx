import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, ArrowRight, Eye, EyeOff, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/myconcern/login")({
  head: () => ({
    meta: [
      { title: "Sign In · Hargrave MyConcern Safeguarding Portal" },
      {
        name: "description",
        content:
          "Secure child protection and safeguarding management system for Hargrave Secondary School Designated Safeguarding Leads.",
      },
    ],
  }),
  component: MyConcernLoginPage,
});

function MyConcernLoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      await signIn(email, password);
      toast.success("Welcome to Hargrave MyConcern");
      navigate({ to: "/myconcern/dashboard" });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Authentication failed";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  const setPresetRole = (role: "dsl" | "admin" | "teacher") => {
    if (role === "dsl") {
      setEmail("pastoral.lead@hargrave.school");
      setPassword("Hargrave2026!");
      setErrorMsg(null);
    } else if (role === "admin") {
      setEmail("admin.dsl@hargrave.school");
      setPassword("Hargrave2026!");
      setErrorMsg(null);
    } else {
      setEmail("science.teacher@hargrave.school");
      setPassword("Teacher2026!");
      setErrorMsg(
        "Access restricted to Designated Safeguarding Leads (DSL/DDSL) and Safeguarding Administrators. Regular teacher accounts cannot access MyConcern."
      );
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f0f4f7] font-sans text-slate-800">
      {/* Top Standalone MyConcern Teal Header */}
      <header className="flex h-14 items-center justify-between bg-[#008b99] px-6 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 rounded bg-white px-2 py-0.5 text-[#008b99] font-bold text-lg tracking-tight">
            <span>myconcern</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#008b99] text-xs font-black text-white">
              !
            </span>
          </div>
          <span className="text-xs tracking-wide text-teal-100 hidden sm:inline">
            | Hargrave Secondary School (000001)
          </span>
        </div>
        <div className="text-xs text-teal-100 font-medium">UK Child Protection & Safeguarding Portal</div>
      </header>

      {/* Main Form Container */}
      <main className="flex flex-1 items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 bg-[#fafcfc] p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-[#008b99]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">Sign in to MyConcern</h1>
            <p className="mt-1 text-xs text-slate-500">
              Restricted to Designated Safeguarding Leads (DSL / DDSL) and Senior Child Protection Officers
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4 p-6">
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-600 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Username / Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dsl@hargrave.school"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#008b99] focus:outline-none focus:ring-1 focus:ring-[#008b99]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded border border-slate-300 px-3 py-2 pr-9 text-sm focus:border-[#008b99] focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded bg-[#008b99] py-2.5 text-sm font-semibold text-white transition hover:bg-[#007a87] disabled:opacity-50"
            >
              {loading ? "Authenticating..." : "Sign In to MyConcern"}
              <ArrowRight className="h-4 w-4" />
            </button>

            {/* Quick Presets */}
            <div className="mt-6 border-t border-slate-100 pt-4">
              <p className="mb-2 text-center text-xs font-medium text-slate-400">DEMO ROLE PRESETS</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPresetRole("dsl")}
                  className="rounded border border-teal-200 bg-teal-50/50 py-1.5 text-xs font-medium text-[#008b99] hover:bg-teal-100/50"
                >
                  DSL / DDSL
                </button>
                <button
                  type="button"
                  onClick={() => setPresetRole("admin")}
                  className="rounded border border-teal-200 bg-teal-50/50 py-1.5 text-xs font-medium text-[#008b99] hover:bg-teal-100/50"
                >
                  Admin DSL
                </button>
                <button
                  type="button"
                  onClick={() => setPresetRole("teacher")}
                  className="rounded border border-slate-200 bg-slate-50 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                >
                  Teacher
                </button>
              </div>
            </div>
          </form>

          <div className="border-t border-slate-100 bg-[#fafcfc] px-6 py-3 text-center text-[11px] text-slate-400">
            Hargrave Secondary School · Section 175/11 Education Act Statutory Compliance
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-slate-400">
        © 2026 One Team Logic · MyConcern Child Protection Management System
      </footer>
    </div>
  );
}
