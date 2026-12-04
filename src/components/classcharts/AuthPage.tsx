import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, LockKeyhole, Mail, School, UserRound } from "lucide-react";
import { toast } from "sonner";
import { ClassChartsWordmark } from "./ClassChartsLogo";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AuthPage() {
  const { currentStaff, authLoading, signIn, signUp, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup" | "forgot">("signin");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (!authLoading && currentStaff) return <Navigate to="/classes" replace />;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (!email.trim()) {
      setMessage("Enter your school email address.");
      return;
    }
    if (mode !== "forgot" && password.length < 8) {
      setMessage("Your password must be at least 8 characters.");
      return;
    }
    if (mode === "signup" && !displayName.trim()) {
      setMessage("Enter your full name.");
      return;
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        await resetPassword(email);
        setMessage("If that account exists, a password reset link has been sent.");
        toast.success("Password reset email requested");
      } else if (mode === "signup") {
        const result = await signUp(displayName, email, password);
        if (result === "confirm_email") {
          setMessage("Check your email and select the confirmation link to finish creating your account.");
          toast.success("Account created — check your email");
        } else {
          await navigate({ to: "/classes" });
        }
      } else {
        await signIn(email, password);
        await navigate({ to: "/classes" });
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We could not complete that request. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (next: typeof mode) => {
    setMode(next);
    setMessage("");
  };

  return (
    <main className="min-h-screen bg-cc-surface">
      <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden bg-cc-blue px-12 py-10 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
          <div className="inline-flex items-center gap-3 text-lg font-semibold">
            <School className="h-7 w-7" /> Hargrave Secondary School
          </div>
          <div className="max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary-foreground/75">Staff portal</p>
            <h1 className="mt-4 text-5xl font-light leading-tight">Every pupil. Every class. One clear picture.</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-primary-foreground/80">
              Record behaviour, manage seating, follow up pastoral concerns and work from the same live school information as your colleagues.
            </p>
          </div>
          <p className="text-xs text-primary-foreground/65">1,200 pupils · 40 forms · 80 subject classes</p>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <div className="mb-8 flex justify-center"><ClassChartsWordmark /></div>
            <div className="rounded-lg border border-border bg-card p-6 shadow-sm sm:p-8">
              <div className="mb-6 text-center">
                <h2 className="cc-heading text-3xl">
                  {mode === "signin" ? "Staff sign in" : mode === "signup" ? "Create staff account" : "Reset password"}
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {mode === "signin"
                    ? "Use your school email and password to open your classes."
                    : mode === "signup"
                      ? "Your account will be linked to your staff record and classes."
                      : "We will email you a secure link to choose a new password."}
                </p>
              </div>

              <form onSubmit={submit} className="space-y-4">
                {mode === "signup" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="staff-name">Full name</Label>
                    <div className="relative">
                      <UserRound className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input id="staff-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="e.g. Max White" className="pl-9" autoComplete="name" />
                    </div>
                  </div>
                )}
                <div className="space-y-1.5">
                  <Label htmlFor="staff-email">School email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@hargrave.school" className="pl-9" autoComplete="email" />
                  </div>
                </div>
                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="staff-password">Password</Label>
                    <div className="relative">
                      <LockKeyhole className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input id="staff-password" type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" className="pl-9 pr-10" autoComplete={mode === "signup" ? "new-password" : "current-password"} />
                      <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground" aria-label={showPassword ? "Hide password" : "Show password"}>
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                )}

                {message && <p className="rounded border border-cc-blue/30 bg-cc-blue-soft px-3 py-2 text-sm text-foreground" role="status">{message}</p>}

                <Button type="submit" disabled={busy || authLoading} className="cc-btn-green h-10 w-full">
                  {busy ? "Please wait…" : mode === "signin" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
                </Button>
              </form>

              <div className="mt-5 text-center text-sm">
                {mode === "signin" && (
                  <>
                    <button type="button" onClick={() => switchMode("forgot")} className="font-medium text-cc-blue hover:underline">Forgotten password?</button>
                    <p className="mt-4 text-muted-foreground">New member of staff? <button type="button" onClick={() => switchMode("signup")} className="font-medium text-cc-blue hover:underline">Create an account</button></p>
                  </>
                )}
                {mode === "signup" && <p className="text-muted-foreground">Already registered? <button type="button" onClick={() => switchMode("signin")} className="font-medium text-cc-blue hover:underline">Sign in</button></p>}
                {mode === "forgot" && <button type="button" onClick={() => switchMode("signin")} className="font-medium text-cc-blue hover:underline">Back to sign in</button>}
              </div>
            </div>
            <p className="mt-5 text-center text-xs text-muted-foreground">Authorised Hargrave staff only. The first new account receives Pastoral Lead access.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
