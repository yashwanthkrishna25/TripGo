import { useState } from "react";
import { CheckSquare, Plus, Square } from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTripPackingChecklist } from "@/services/tripService";

export function PackingChecklist({ trip }) {
  const baseItems = trip?.tripData?.packingChecklist || [];
  const [customItems, setCustomItems] = useState([]);
  const [checked, setChecked] = useState(() => trip?.checkedPackingItems || []);
  const [newItem, setNewItem] = useState("");

  const allItems = [...baseItems, ...customItems];

  const toggleItem = async (label) => {
    const next = checked.includes(label)
      ? checked.filter((x) => x !== label)
      : [...checked, label];
    setChecked(next);
    try {
      await updateTripPackingChecklist(trip.id, next);
    } catch {
      // ignore if viewer is not owner
    }
  };

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    setCustomItems((prev) => [...prev, { item: trimmed, category: "Personal" }]);
    setNewItem("");
    toast.success("Added to your packing list");
  };

  const progress = allItems.length
    ? Math.round((checked.filter((c) => allItems.some((a) => a.item === c)).length / allItems.length) * 100)
    : 0;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <div>
          <CardTitle>Smart Packing Checklist</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Tailored for {trip?.userSelection?.location} ({trip?.userSelection?.noOfDays} days).
          </p>
        </div>
        <span className="font-mono text-sm font-bold text-secondary">{progress}% Packed</span>
      </CardHeader>

      <CardContent className="space-y-5">
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-secondary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <form onSubmit={handleAdd} className="flex gap-2">
          <Input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            placeholder="Add custom item (e.g., Sunglasses, Medications)..."
            className="rounded-xl"
          />
          <Button type="submit" className="gap-1.5 rounded-xl">
            <Plus className="h-4 w-4" /> Add
          </Button>
        </form>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {allItems.map((entry, idx) => {
            const isChecked = checked.includes(entry.item);
            return (
              <button
                key={`${entry.item}-${idx}`}
                type="button"
                onClick={() => toggleItem(entry.item)}
                className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                  isChecked
                    ? "border-secondary/40 bg-secondary/5 text-muted-foreground line-through"
                    : "hover:border-primary/40"
                }`}
              >
                <span className="flex items-center gap-3 text-sm font-medium">
                  {isChecked ? (
                    <CheckSquare className="h-4 w-4 shrink-0 text-secondary" />
                  ) : (
                    <Square className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  {entry.item}
                </span>
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">
                  {entry.category || "Gear"}
                </span>
              </button>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
