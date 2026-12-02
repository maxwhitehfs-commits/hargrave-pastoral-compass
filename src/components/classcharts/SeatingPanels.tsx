import { useState } from "react";
import { Flag, Star, StickyNote } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useClassCharts } from "@/context/ClassChartsContext";
import type { DataFieldKey } from "@/types/classcharts";
import type { RearrangeWeights } from "@/lib/seatingAlgorithms";

const SLIDER_FIELDS: Array<{ key: DataFieldKey; label: string }> = [
  { key: "eal", label: "EAL" },
  { key: "fsm", label: "Free school meals" },
  { key: "gifted", label: "Gifted" },
  { key: "sen", label: "SEN" },
  { key: "targetLevel", label: "*KS3 / GCSE Target Level" },
  { key: "notes", label: "Notes" },
];

export function RearrangePupilsDialog({
  open,
  onOpenChange,
  onOptimise,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onOptimise: (weights: RearrangeWeights) => void;
}) {
  const [weights, setWeights] = useState<RearrangeWeights>({
    eal: 0,
    fsm: 0,
    gifted: 0,
    sen: -60,
    targetLevel: 0,
    notes: 0,
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="cc-heading text-2xl">Rearrange pupils</DialogTitle>
          <p className="text-xs text-muted-foreground">
            Use these sliders to suit your teaching style and then click &quot;Optimise&quot; to generate an optimised seating plan.
          </p>
        </DialogHeader>

        <div className="space-y-5 py-2 max-h-[60vh] overflow-y-auto pr-2">
          {SLIDER_FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <div className="text-center text-sm font-medium text-foreground">{field.label}</div>
              <Slider
                min={-100}
                max={100}
                step={10}
                value={[weights[field.key]]}
                onValueChange={([v]) =>
                  setWeights((prev) => ({ ...prev, [field.key]: v ?? 0 }))
                }
              />
              <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                <span>Cluster</span>
                <span>▲</span>
                <span>Disperse</span>
              </div>
            </div>
          ))}
        </div>

        <div className="flex justify-between pt-2 border-t border-border">
          <Button
            variant="outline"
            onClick={() =>
              setWeights({ eal: 0, fsm: 0, gifted: 0, sen: 0, targetLevel: 0, notes: 0 })
            }
          >
            Reset sliders
          </Button>
          <Button
            className="cc-btn-green px-6"
            onClick={() => {
              onOptimise(weights);
              onOpenChange(false);
            }}
          >
            Optimise
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PupilDataDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { dataFields, toggleDataField } = useClassCharts();
  const [query, setQuery] = useState("");

  const filtered = dataFields.filter((f) =>
    f.label.toLowerCase().includes(query.trim().toLowerCase())
  );

  const renderBadgePreview = (key: DataFieldKey) => {
    switch (key) {
      case "fsm":
        return <span className="text-[11px] font-bold text-cc-green-deep">FSM</span>;
      case "sen":
        return <span className="text-[11px] font-bold text-cc-blue">SEN</span>;
      case "gifted":
        return <Star className="h-4 w-4 fill-cc-gold text-cc-gold" />;
      case "eal":
        return <Flag className="h-4 w-4 fill-cc-blue text-cc-blue" />;
      case "targetLevel":
        return (
          <span className="rounded bg-cc-orange px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
            5B
          </span>
        );
      case "notes":
        return <StickyNote className="h-4 w-4 text-cc-blue" />;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle className="cc-heading text-2xl">Pupil data fields</DialogTitle>
        </DialogHeader>
        <div className="flex items-center justify-end gap-2">
          <span className="text-xs text-muted-foreground">Search:</span>
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 w-52 text-xs"
            placeholder="Filter fields..."
          />
        </div>

        <div className="rounded border border-border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-cc-surface text-[11px] uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="py-2 px-3 text-left font-semibold">Field Name</th>
                <th className="py-2 px-3 text-center font-semibold">Display</th>
                <th className="py-2 px-3 text-center font-semibold">Visible</th>
                <th className="py-2 px-3 text-center font-semibold">Flip</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((field) => (
                <tr
                  key={field.key}
                  className={
                    field.visible
                      ? "bg-cc-blue-soft/60"
                      : field.flip
                        ? "bg-cc-yellow-soft/45"
                        : "bg-card"
                  }
                >
                  <td className="py-2.5 px-3 font-medium text-foreground">{field.label}</td>
                  <td className="py-2.5 px-3">
                    <div className="flex justify-center">{renderBadgePreview(field.key)}</div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Checkbox
                      checked={field.visible}
                      onCheckedChange={() => toggleDataField(field.key, "visible")}
                      aria-label={`Show ${field.label}`}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <Checkbox
                      checked={field.flip}
                      onCheckedChange={() => toggleDataField(field.key, "flip")}
                      aria-label={`Show ${field.label} on card flip`}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  );
}