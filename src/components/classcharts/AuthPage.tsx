import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Lock, Mail, KeyRound, Calendar, School, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { ClassChartsWordmark } from "./ClassChartsLogo";
import { useAuth } from "@/context/AuthContext";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginRole = "teacher" | "student" | "parent";

export function AuthPage() {
  const { currentStaff, authLoading, signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();

  const [activeRole, setActiveRole] = useState<LoginRole>("teacher");
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const [studentCode, setStudentCode] = useState("");
  const [studentDob, setStudentDob] = useState("");
  const [parentCode, setParentCode] = useState("");

  if (!authLoading && currentStaff) return <Navigate to="/classes" replace />;

  const handleTeacherSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");

    if (!email.trim()) {
      setMessage("Please enter your school email address.");
      return;
    }

    if (mode !== "forgot" && password.length < 6) {
      setMessage("Your password must be at least 6 characters.");
      return;
    }

    if (mode === "signup" && !displayName.trim()) {
      setMessage("Please enter your full staff name.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        await resetPassword(email);
        setMessage("If that account exists, a password reset link has been sent.");
        toast.success("Password reset email sent");
      } else if (mode === "signup") {
        const result = await signUp(displayName, email, password);
        if (result === "confirm_email") {
          setMessage("Check your email and select the confirmation link to complete registration.");
          toast.success("Verification email sent");
        } else {
          await navigate({ to: "/classes" });
        }
      } else {
        await signIn(email, password);
        await navigate({ to: "/classes" });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to sign in. Please check your credentials.");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickDemoLogin = async () => {
    setBusy(true);
    setMessage("");
    try {
      await signIn("pastoral.lead@hargrave.school", "Hargrave2026!");
      await navigate({ to: "/classes" });
    } catch {
      try {
        await signUp("Mr Max White (Pastoral Lead)", "pastoral.lead@hargrave.school", "Hargrave2026!");
        await navigate({ to: "/classes" });
      } catch {
        setMessage("Could not start demo session. Please log in with your email.");
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStudentLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!studentCode.trim()) {
      setMessage("Please enter your student access code.");
      return;
    }
    toast.info("Student portal view is managed by Hargrave pastoral staff.");
    handleQuickDemoLogin();
  };

  const handleParentLogin = (e: FormEvent) => {
    e.preventDefault();
    if (!parentCode.trim()) {
      setMessage("Please enter your parent access code.");
      return;
    }
    toast.info("Parent portal view is managed by Hargrave pastoral staff.");
    handleQuickDemoLogin();
  };

  return (
    <div className="min-h-screen bg-[#f4f6f8] flex flex-col justify-between text-foreground">
      <header className="bg-white border-b border-border/80 px-6 py-3.5 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClassChartsWordmark />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
          <School className="h-4 w-4 text-emerald-600" />
          <span>Hargrave Secondary School</span>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 my-6">
        <div className="w-full max-w-md">
          <div className="flex rounded-t-xl bg-[#e9ecef] p-1 gap-1 border-t border-x border-border/70 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                setActiveRole("teacher");
                setMessage("");
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${
                activeRole === "teacher"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/50"
              }`}
            >
              Teacher
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRole("student");
                setMessage("");
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${
                activeRole === "student"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/50"
              }`}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveRole("parent");
                setMessage("");
              }}
              className={`flex-1 py-2.5 text-xs font-bold rounded-lg transition-all ${
                activeRole === "parent"
                  ? "bg-white text-emerald-700 shadow-xs"
                  : "text-muted-foreground hover:text-foreground hover:bg-white/50"
              }`}
            >
              Parent
            </button>
          </div>

          <div className="bg-white rounded-b-xl border border-border/80 p-6 sm:p-8 shadow-md">
            {activeRole === "teacher" && (
              <div>
                <div className="mb-6">
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">
                    {mode === "signin"
                      ? "Log in as a Teacher"
                      : mode === "signup"
                      ? "Create Teacher Account"
                      : "Reset Password"}
                  </h1>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    {mode === "signin"
                      ? "Enter your email address and password to access your classes and seating plans."
                      : mode === "signup"
                      ? "Enter your staff details to link your Hargrave Secondary School account."
                      : "Enter your registered school email to receive a password reset link."}
                  </p>
                </div>

                <form onSubmit={handleTeacherSubmit} className="space-y-4">
                  {mode === "signup" && (
                    <div className="space-y-1.5">
                      <Label htmlFor="displayName" className="text-xs font-bold text-gray-700">
                        Full Name
                      </Label>
                      <Input
                        id="displayName"
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Mr M White"
                        className="text-xs h-10 border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                        autoComplete="name"
                      />
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-bold text-gray-700">
                      Email address
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your.email@hargrave.school"
                        className="text-xs h-10 pl-9 border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                        autoComplete="email"
                      />
                    </div>
                  </div>

                  {mode !== "forgot" && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="password" className="text-xs font-bold text-gray-700">
                          Password
                        </Label>
                        {mode === "signin" && (
                          <button
                            type="button"
                            onClick={() => {
                              setMode("forgot");
                              setMessage("");
                            }}
                            className="text-xs text-emerald-600 font-semibold hover:underline"
                          >
                            Forgot your password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                        <Input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Password"
                          className="text-xs h-10 pl-9 pr-10 border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
                          aria-label="Toggle password visibility"
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  )}

                  {mode === "signin" && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <input
                        id="rememberMe"
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer"
                      />
                      <label htmlFor="rememberMe" className="text-xs text-gray-600 cursor-pointer font-medium select-none">
                        Remember email address
                      </label>
                    </div>
                  )}

                  {message && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 font-medium">
                      {message}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy || authLoading}
                    className="w-full h-10 rounded-lg bg-[#28a745] hover:bg-[#218838] text-white text-sm font-bold shadow-2xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {busy ? "Please wait…" : mode === "signin" ? "Log in" : mode === "signup" ? "Create Account" : "Send Reset Link"}
                  </button>
                </form>

                {mode === "signin" && (
                  <div className="mt-4 pt-4 border-t border-gray-200 text-center">
                    <button
                      type="button"
                      onClick={handleQuickDemoLogin}
                      disabled={busy}
                      className="w-full py-2 px-3 rounded-lg border border-emerald-300 bg-emerald-50/80 hover:bg-emerald-100/80 text-emerald-800 text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-2xs"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                      Sign in as Pastoral Lead (Demo)
                    </button>
                  </div>
                )}

                <div className="mt-5 text-center text-xs text-gray-600">
                  {mode === "signin" && (
                    <p>
                      New staff member?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signup");
                          setMessage("");
                        }}
                        className="text-emerald-700 font-bold hover:underline"
                      >
                        Sign up here
                      </button>
                    </p>
                  )}
                  {mode === "signup" && (
                    <p>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signin");
                          setMessage("");
                        }}
                        className="text-emerald-700 font-bold hover:underline"
                      >
                        Log in
                      </button>
                    </p>
                  )}
                  {mode === "forgot" && (
                    <p>
                      Remembered your password?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setMode("signin");
                          setMessage("");
                        }}
                        className="text-emerald-700 font-bold hover:underline"
                      >
                        Back to log in
                      </button>
                    </p>
                  )}
                </div>
              </div>
            )}

            {activeRole === "student" && (
              <div>
                <div className="mb-6">
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">Log in as a Student</h1>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    Enter your student code to check your timetable, attendance, and behaviour points.
                  </p>
                </div>

                <form onSubmit={handleStudentLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="studentCode" className="text-xs font-bold text-gray-700">
                      Student Access Code
                    </Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="studentCode"
                        type="text"
                        value={studentCode}
                        onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                        placeholder="e.g. A1B2C3D4"
                        className="text-xs h-10 pl-9 font-mono tracking-wider border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="studentDob" className="text-xs font-bold text-gray-700">
                      Date of birth (DD/MM/YYYY)
                    </Label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="studentDob"
                        type="text"
                        value={studentDob}
                        onChange={(e) => setStudentDob(e.target.value)}
                        placeholder="DD/MM/YYYY"
                        className="text-xs h-10 pl-9 border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  {message && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 font-medium">
                      {message}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#28a745] hover:bg-[#218838] text-white text-sm font-bold shadow-2xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Log in
                  </button>
                </form>
              </div>
            )}

            {activeRole === "parent" && (
              <div>
                <div className="mb-6">
                  <h1 className="text-xl font-bold text-gray-900 tracking-tight">Log in as a Parent</h1>
                  <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                    Enter the access code given by Hargrave Secondary School to view your child's live records.
                  </p>
                </div>

                <form onSubmit={handleParentLogin} className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="parentCode" className="text-xs font-bold text-gray-700">
                      Parent Access Code
                    </Label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        id="parentCode"
                        type="text"
                        value={parentCode}
                        onChange={(e) => setParentCode(e.target.value.toUpperCase())}
                        placeholder="e.g. PAR-9876-XYZ"
                        className="text-xs h-10 pl-9 font-mono tracking-wider border-gray-300 focus:border-emerald-600 focus:ring-emerald-600"
                      />
                    </div>
                  </div>

                  {message && (
                    <div className="rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 font-medium">
                      {message}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full h-10 rounded-lg bg-[#28a745] hover:bg-[#218838] text-white text-sm font-bold shadow-2xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Log in
                  </button>
                </form>
              </div>
            )}
          </div>

          <div className="mt-6 text-center text-xs text-gray-500 space-y-1">
            <p>Hargrave Secondary School Pastoral Portal · Powered by ClassCharts</p>
            <p className="text-[11px] text-gray-400">© 2026 EduKey Education Ltd / Hargrave School</p>
          </div>
        </div>
      </main>

      <footer className="py-4 text-center text-xs text-muted-foreground border-t border-border/50 bg-white">
        <div className="max-w-xl mx-auto flex items-center justify-center gap-4 text-gray-500">
          <span>Privacy Policy</span>
          <span>•</span>
          <span>Terms of Service</span>
          <span>•</span>
          <span>School Support</span>
        </div>
      </footer>
    </div>
  );
}
