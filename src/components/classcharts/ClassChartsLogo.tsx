export function ClassChartsEmblem({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden="true">
      {/* Top orange figure */}
      <circle cx="24" cy="8.5" r="3.6" fill="var(--cc-orange)" />
      <path d="M16 14.5C19 17.5 29 17.5 32 14.5L27 23.5H21L16 14.5Z" fill="var(--cc-orange)" />
      {/* Left sky-blue figure */}
      <circle cx="10.5" cy="19.5" r="3.6" fill="var(--cc-blue)" />
      <path d="M4.5 24C8 27 14 27 18.5 23L15.5 34L9 31.5L11 26.5L4.5 24Z" fill="var(--cc-blue)" />
      {/* Right purple figure */}
      <circle cx="37.5" cy="19.5" r="3.6" fill="var(--cc-purple)" />
      <path d="M43.5 24C40 27 34 27 29.5 23L32.5 34L39 31.5L37 26.5L43.5 24Z" fill="var(--cc-purple)" />
      {/* Bottom green figure */}
      <circle cx="24" cy="24.5" r="3.6" fill="var(--cc-green)" />
      <path d="M16.5 29.5C19.5 32.5 28.5 32.5 31.5 29.5L29 41.5L24 36.5L19 41.5L16.5 29.5Z" fill="var(--cc-green)" />
    </svg>
  );
}

export function ClassChartsWordmark({ showEmblem = true }: { showEmblem?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 select-none">
      {showEmblem && <ClassChartsEmblem size={30} />}
      <span className="text-xl font-bold tracking-tight">
        <span className="text-cc-ink">Class</span>
        <span className="text-cc-orange">Charts</span>
      </span>
    </span>
  );
}