"""Usage: python3 fix_seating.py path/to/your-route-file.tsx
All edits apply, or nothing is written. The original is kept as .bak."""
import re, sys, shutil

path = sys.argv[1]
src = open(path, encoding="utf-8").read()
missed = []

def sub(old, new, count=1):
    global src
    pat = r"\s*".join(re.escape(t) for t in old.split())
    found = len(re.findall(pat, src))
    if found != count:
        missed.append(f"expected {count}, found {found}: {old[:70]}")
        return
    src = re.sub(pat, lambda m: new, src)

sub('import { useMemo, useState }', 'import { useEffect, useMemo, useState }')
sub('?? classes[0];', ';')

# Defaults nobody chose
sub('useState("Discussed with Pupil")', 'useState("")')
sub('useState<number | null>(0)', 'useState<number | null>(null)')
sub('useState("Mr Paul Brown")', 'useState("")')
sub('useState<string[]>(["Antisocial behaviour"])', 'useState<string[]>([])')
sub('Mood: ${wellbeingMood ?? 0}', 'Mood: ${wellbeingMood ?? "Not recorded"}')

# Reset drafts, and keep hooks above the early return
sub('const [fullReportModalPupil, setFullReportModalPupil] = useState<typeof pupils[0] | null>(null);',
'''const [fullReportModalPupil, setFullReportModalPupil] = useState<typeof pupils[0] | null>(null);
  const [moveMode, setMoveMode] = useState(false);
  const [emptyTrackers] = useState(() => wellbeingTrackers);

  useEffect(() => {
    const now = new Date();
    setSgDate(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
    setSgReporter("");
    setSgConcerns([]);
    setSgReason("");
    setSgAllegation(false);
    setNewNoteText("");
    setWellbeingNote("");
    setWellbeingMood(null);
    setWellbeingTrackers(emptyTrackers);
    setReportComment("");
    setReportScore("met");
    setQaQuestion("");
    setSidebarComment("");
    setSidebarOutcome("");
  }, [quickPupilId, classId, emptyTrackers]);

  useEffect(() => {
    setQuickPupilId(null);
    setMultiMode(false);
    setSelectedDeskIndices([]);
    setMoveMode(false);
    setSwapFirstIdx(null);
    setRandomHighlightId(null);
  }, [classId]);

  const classScoreMap = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => e.classId === cls?.id)
      .forEach((e) => map.set(e.pupilId, (map.get(e.pupilId) ?? 0) + e.points));
    return map;
  }, [events, cls?.id]);''')
sub('''const classScoreMap = useMemo(() => {
    const map = new Map<string, number>();
    events
      .filter((e) => e.classId === cls.id)
      .forEach((e) => {
        const cur = map.get(e.pupilId) ?? 0;
        map.set(e.pupilId, cur + e.points);
      });
    return map;
  }, [events, cls.id]);''', '')

# Selection by pupil, click-to-move, whole card clickable
sub('useState<number[]>([])', 'useState<string[]>([])')
sub('''if (multiMode) {
      const idx = slots.findIndex((s) => s.kind === "pupil" && s.pupilId === pupilId);
      if (idx >= 0) toggleDeskSelect(idx);
      return;
    }''', '''if (multiMode) {
      toggleSelect(pupilId);
      return;
    }
    if (moveMode) {
      const idx = slots.findIndex((s) => s.kind === "pupil" && s.pupilId === pupilId);
      if (swapFirstIdx === null) setSwapFirstIdx(idx);
      else if (swapFirstIdx === idx) setSwapFirstIdx(null);
      else handleDeskSwap(swapFirstIdx, idx);
      return;
    }''')
sub('''const toggleDeskSelect = (deskIdx: number) => {
    setSelectedDeskIndices((prev) =>
      prev.includes(deskIdx) ? prev.filter((i) => i !== deskIdx) : [...prev, deskIdx]
    );
  };''', '''const toggleSelect = (id: string) => {
    setSelectedDeskIndices((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };''')
sub('''const targetPupilIds = selectedDeskIndices
      .map((idx) => slots[idx])
      .filter((s): s is DeskSlot & { kind: "pupil" } => s?.kind === "pupil")
      .map((s) => s.pupilId);''', 'const targetPupilIds = selectedDeskIndices;')
sub('''const allIndices = slots
                .map((s, idx) => (s.kind === "pupil" ? idx : null))
                .filter((x): x is number => x !== null);''',
'''const allIndices = slots.flatMap((s) => (s.kind === "pupil" ? [s.pupilId] : []));''')
sub('selectedDeskIndices.includes(idx)', 'selectedDeskIndices.includes(p.id)')
sub('setMultiMode(!multiMode);', 'setMultiMode(!multiMode);\n                setMoveMode(false);\n                setSwapFirstIdx(null);')
sub('onDragStart={() => setDragFromIdx(idx)}', '''onDragStart={() => setDragFromIdx(idx)}
                onClick={() => handlePupilCardClick(p.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === "Enter" && handlePupilCardClick(p.id)}''')
sub('onClick={() => handlePupilCardClick(p.id)} className="font-bold', 'className="font-bold')
sub('} ${influenceBorder}`}', '} ${influenceBorder} ${isSwapFirst ? "ring-4 ring-primary" : ""}`}')
sub('<button type="button" onClick={() => setRearrangeOpen(true)}', '''<button
                type="button"
                aria-pressed={moveMode}
                onClick={() => {
                  setMoveMode(!moveMode);
                  setSwapFirstIdx(null);
                }}
                className={`rounded border px-2.5 py-1 ${moveMode ? "border-primary bg-primary/10 text-primary" : "border-border bg-background"}`}
              >
                {moveMode ? "Done moving" : "Move seats"}
              </button>

              <button type="button" onClick={() => setRearrangeOpen(true)}''')

# Author names: replace CURRENT_STAFF with the signed-in user's name
sub('author: "Mr S Dumbbell"', 'author: CURRENT_STAFF')
sub('author: "Class Teacher"', 'author: CURRENT_STAFF')
sub('author: "Subject Teacher"', 'author: CURRENT_STAFF', 2)
sub('function ClassSeatingPlanPage() {', '// TODO: use the signed-in staff member\'s name\nconst CURRENT_STAFF = "Class Teacher";\n\nfunction ClassSeatingPlanPage() {')

# Safeguarding: real fields, no unverified claim of a DSL alert
sub('if (!sgReason.trim()) {', 'if (!sgReporter.trim() || !sgDate || sgConcerns.length === 0 || !sgReason.trim()) {')
sub('"Please enter a reason for the safeguarding concern"', '"Enter your name, date, concern type and reason"')
sub('"Safeguarding concern securely recorded and alerted to DSL"', '"Concern saved. Now tell your DSL directly."')
sub('⚠️ Safeguarding concerns are dispatched immediately to the Designated Safeguarding Lead (DSL).',
    '⚠️ Saving here may not alert anyone. Tell your Designated Safeguarding Lead (DSL) directly.')
sub('<div> <label className="text-[11px] font-bold text-muted-foreground block mb-1"> Reason for concern',
'''<div className="space-y-2 text-xs">
                  <input aria-label="Your name" placeholder="Your name" value={sgReporter}
                    onChange={(e) => setSgReporter(e.target.value)}
                    className="w-full rounded border border-border bg-background p-2" />
                  <input aria-label="Date and time" type="datetime-local" value={sgDate}
                    onChange={(e) => setSgDate(e.target.value)}
                    className="w-full rounded border border-border bg-background p-2" />
                  <select aria-label="Concern type" value={sgConcerns[0] ?? ""}
                    onChange={(e) => setSgConcerns(e.target.value ? [e.target.value] : [])}
                    className="w-full rounded border border-border bg-background p-2">
                    <option value="">Choose a concern type</option>
                    {["Neglect", "Physical abuse", "Emotional abuse", "Sexual abuse", "Bullying", "Self-harm", "Online safety", "Antisocial behaviour", "Other"].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={sgAllegation} onChange={(e) => setSgAllegation(e.target.checked)} />
                    This is an allegation against a member of staff
                  </label>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-muted-foreground block mb-1">
                    Reason for concern''')

if missed:
    sys.exit("Nothing changed. These did not match:\n" + "\n".join(missed))
src = src.replace("setSelectedDeskIndices", "setSelectedIds").replace("selectedDeskIndices", "selectedIds")
shutil.copy(path, path + ".bak")
open(path, "w", encoding="utf-8").write(src)
print("Fixes applied. Backup:", path + ".bak")
