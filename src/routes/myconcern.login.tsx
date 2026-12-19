import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, ArrowRight, Eye, EyeOff, AlertCircle, UserPlus, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";

export const Route = createFileRoute("/myconcern/login")({
  head: () => ({
    meta: [
      { title: "Sign In or Register · Hargrave MyConcern Safeguarding Portal" },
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
  const { signIn, signUp } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Lead Designated Safeguarding Lead (DSL)");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters");
      return;
    }

    setLoading(true);

    try {
      const displayName = `${fullName.trim()} (${roleTitle})`;
      const result = await signUp(displayName, email, password);

      if (result === "signed_in") {
        toast.success(`Account registered! Welcome to MyConcern, ${fullName}.`);
        navigate({ to: "/myconcern/dashboard" });
      } else {
        toast.info("Account created. Please check your email or sign in with your credentials.");
        setMode("login");
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Registration failed";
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
          {/* Header */}
          <div className="border-b border-slate-100 bg-[#fafcfc] p-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-[#008b99]">
              {mode === "login" ? <Lock className="h-6 w-6" /> : <UserPlus className="h-6 w-6" />}
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              {mode === "login" ? "Sign in to MyConcern" : "Register Safeguarding Account"}
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              {mode === "login"
                ? "Restricted to Designated Safeguarding Leads (DSL / DDSL) and Senior Child Protection Officers"
                : "Create an official staff account with Section 175 safeguarding audit permissions"}
            </p>

            {/* Mode Switch Tabs */}
            <div className="mt-4 flex rounded border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setErrorMsg(null);
                }}
                className={`flex-1 rounded py-1.5 font-bold transition ${
                  mode === "login" ? "bg-white text-[#008b99] shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setErrorMsg(null);
                }}
                className={`flex-1 rounded py-1.5 font-bold transition ${
                  mode === "register" ? "bg-white text-[#008b99] shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Create Account
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={mode === "login" ? handleLogin : handleRegister} className="space-y-4 p-6">
            {errorMsg && (
              <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="h-4 w-4 flex-shrink-0 text-red-600 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {mode === "register" && (
              <>
                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Full Name & Title
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Patrick Stewart"
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#008b99] focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Safeguarding Role
                  </label>
                  <select
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#008b99] focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                  >
                    <option value="Lead DSL">Lead Designated Safeguarding Lead (DSL)</option>
                    <option value="Deputy DSL">Deputy Designated Safeguarding Lead (DDSL)</option>
                    <option value="Safeguarding Officer">Child Protection Officer / Safeguarding Admin</option>
                    <option value="Pastoral Lead">Pastoral Lead & Head of Year</option>
                  </select>
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                School Email Address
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

            {mode === "register" && (
              <div className="space-y-1">
                <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">Confirm Password</label>
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded border border-slate-300 px-3 py-2 text-sm focus:border-[#008b99] focus:outline-none focus:ring-1 focus:ring-[#008b99]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded bg-[#008b99] py-2.5 text-sm font-semibold text-white transition hover:bg-[#007a87] disabled:opacity-50"
            >
              {loading ? (
                "Processing..."
              ) : mode === "login" ? (
                <>
                  <span>Sign In to MyConcern</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : (
                <>
                  <span>Create Safeguarding Account</span>
                  <ShieldCheck className="h-4 w-4" />
                </>
              )}
            </button>

            {/* Quick Presets (Available on Login Mode) */}
            {mode === "login" && (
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
            )}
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
