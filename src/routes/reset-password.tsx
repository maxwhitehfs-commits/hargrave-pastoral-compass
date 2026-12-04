import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ClassChartsWordmark } from "@/components/classcharts/ClassChartsLogo";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Choose a New Password · Hargrave Secondary School" },
      { name: "description", content: "Choose a new password for your Hargrave Secondary School staff account." },
      { property: "og:title", content: "Choose a New Password · Hargrave Secondary School" },
      { property: "og:description", content: "Choose a new password for your Hargrave Secondary School staff account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [validLink, setValidLink] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const parameters = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    setValidLink(parameters.get("type") === "recovery");
  }, []);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setMessage("");
    if (password.length < 8) {
      setMessage("Your new password must be at least 8 characters.");
      return;
    }
    if (password !== confirmation) {
      setMessage("The two passwords do not match.");
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    toast.success("Your password has been updated");
    await navigate({ to: "/classes" });
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-cc-surface px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center"><ClassChartsWordmark /></div>
        <section className="rounded-lg border border-border bg-card p-7 shadow-sm">
          <h1 className="cc-heading text-center text-3xl">Choose a new password</h1>
          {validLink ? (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="space-y-1.5"><Label htmlFor="new-password">New password</Label><Input id="new-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" /></div>
              <div className="space-y-1.5"><Label htmlFor="confirm-password">Confirm new password</Label><Input id="confirm-password" type="password" value={confirmation} onChange={(e) => setConfirmation(e.target.value)} autoComplete="new-password" /></div>
              {message && <p role="alert" className="text-sm text-cc-red">{message}</p>}
              <Button type="submit" disabled={busy} className="cc-btn-green w-full">{busy ? "Updating…" : "Update password"}</Button>
            </form>
          ) : (
            <div className="mt-5 text-center">
              <p className="text-sm text-muted-foreground">This reset link is invalid or has expired. Request a new link from the sign-in page.</p>
              <Link to="/auth" className="cc-btn-green mt-5 inline-block rounded px-4 py-2 text-sm">Back to sign in</Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
