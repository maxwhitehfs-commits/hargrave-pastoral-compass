import type { Pupil } from "@/types/classcharts";

export function PupilAvatar({
  pupil,
  size = "md",
}: {
  pupil: Pick<Pupil, "firstName" | "lastName" | "avatarHue">;
  size?: "sm" | "md" | "lg";
}) {
  const dims =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-16 w-16 text-lg"
        : "h-11 w-11 text-sm";
  const initials = `${pupil.firstName[0] ?? ""}${pupil.lastName[0] ?? ""}`.toUpperCase();
  const bg = `oklch(0.87 0.06 ${pupil.avatarHue})`;
  const fg = `oklch(0.32 0.08 ${pupil.avatarHue})`;

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold select-none border border-border/60 ${dims}`}
      style={{ backgroundColor: bg, color: fg }}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
}