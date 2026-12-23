import { useState } from "react";
import {
  BedDouble,
  Bus,
  CheckCircle2,
  CloudSun,
  Coins,
  Languages,
  MessageCircle,
  PiggyBank,
  Plane,
  ShieldAlert,
  Ticket,
  Users,
  Utensils,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatCurrency } from "@/utils/formatters";

export function BudgetBreakdown({ trip }) {
  const tripData = trip?.tripData || {};
  const breakdown = tripData.budgetBreakdown || {};
  const currency = breakdown.currency || trip?.userSelection?.currency || "USD";
  const target = Number(breakdown.targetBudget || trip?.userSelection?.budgetAmount || 1500);
  const totalEstimated = Number(breakdown.totalEstimated || target);
  const remaining = Number(breakdown.remainingSavings ?? Math.max(0, target - (totalEstimated - Number(breakdown.buffer || 0))));

  const [splitPeople, setSplitPeople] = useState(
    Math.max(1, Number(trip?.userSelection?.travelerCount) || 2)
  );
  const [extraSharedSpend, setExtraSharedSpend] = useState(0);

  const combinedGroupTotal = Math.max(0, totalEstimated + (Number(extraSharedSpend) || 0));
  const perPersonShare = Math.round(combinedGroupTotal / Math.max(1, Number(splitPeople) || 1));

  const handleShareSplitWhatsApp = () => {
    const loc = trip?.userSelection?.location || tripData.location || "Trip";
    const msg = [
      `TripGo TripSplit — Group Expense Breakdown (${loc})`,
      `Total Planned + Shared Cost: ${formatCurrency(combinedGroupTotal, currency)}`,
      `Travelers Splitting: ${splitPeople}`,
      `Each Person's Share: ${formatCurrency(perPersonShare, currency)}`,
      `Includes Transit (${formatCurrency(breakdown.transport || 0, currency)}), Stay (${formatCurrency(breakdown.accommodation || 0, currency)}), Food (${formatCurrency(breakdown.foodAndDining || 0, currency)}) & Extra Shared (${formatCurrency(extraSharedSpend || 0, currency)}).`,
    ].join("\n");
    window.open(
      `https://web.whatsapp.com/send?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const categories = [
    {
      label: "Main Transit",
      value: Number(breakdown.transport || 0),
      icon: Plane,
      barColor: "bg-indigo-500",
      pillColor: "text-indigo-600 bg-indigo-500/10",
    },
    {
      label: "Accommodation",
      value: Number(breakdown.accommodation || 0),
      icon: BedDouble,
      barColor: "bg-primary",
      pillColor: "text-primary bg-primary/10",
    },
    {
      label: "Food & Dining",
      value: Number(breakdown.foodAndDining || 0),
      icon: Utensils,
      barColor: "bg-amber-500",
      pillColor: "text-amber-600 bg-amber-500/10",
    },
    {
      label: "Tickets & Sights",
      value: Number(breakdown.activities || 0),
      icon: Ticket,
      barColor: "bg-secondary",
      pillColor: "text-secondary bg-secondary/10",
    },
    {
      label: "Local Transit",
      value: Number(breakdown.localTransport || 0),
      icon: Bus,
      barColor: "bg-sky-500",
      pillColor: "text-sky-600 bg-sky-500/10",
    },
    {
      label: "Remaining / Buffer",
      value: Number(breakdown.buffer || 0),
      icon: PiggyBank,
      barColor: "bg-emerald-500",
      pillColor: "text-emerald-600 bg-emerald-500/10",
    },
  ];

  const withinBudget = totalEstimated <= target * 1.05;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle>End-to-End Budget Breakdown</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Planned spend:{" "}
              <strong className="font-mono text-foreground">
                {formatCurrency(totalEstimated, currency)}
              </strong>{" "}
              vs. budget cap{" "}
              <strong className="font-mono text-foreground">
                {formatCurrency(target, currency)}
              </strong>{" "}
              • Remaining Cushion:{" "}
              <strong className="font-mono text-emerald-600">
                {formatCurrency(remaining, currency)}
              </strong>
            </p>
          </div>
          <Badge variant={withinBudget ? "secondary" : "amber"} className="gap-1.5 px-3.5 py-1.5">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {withinBudget ? "Within Your Budget" : "Slightly Above Target"}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex h-4 w-full overflow-hidden rounded-full bg-muted">
            {categories.map((cat) => {
              const pct = totalEstimated > 0 ? (cat.value / totalEstimated) * 100 : 16;
              return (
                <div
                  key={cat.label}
                  style={{ width: `${pct}%` }}
                  className={`${cat.barColor} transition-all`}
                  title={`${cat.label}: ${formatCurrency(cat.value, currency)}`}
                />
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const Icon = cat.icon;
              const pct = totalEstimated > 0 ? Math.round((cat.value / totalEstimated) * 100) : 0;
              return (
                <div key={cat.label} className="rounded-2xl border bg-background/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className={`rounded-xl p-2 ${cat.pillColor}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">{pct}%</span>
                  </div>
                  <p className="mt-3 text-xs font-medium text-muted-foreground">{cat.label}</p>
                  <p className="mt-0.5 font-mono text-lg font-bold">
                    {formatCurrency(cat.value, currency)}
                  </p>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CloudSun className="h-4 w-4 text-amber-500" /> Season &amp; Weather
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Best Time:</strong> {tripData.bestTimeToVisit}
            </p>
            <p>{tripData.weatherNote}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Coins className="h-4 w-4 text-secondary" /> Currency &amp; Language
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            <p>
              <strong className="text-foreground">Local Currency:</strong> {tripData.localCurrency}
            </p>
            <p className="flex items-center gap-1.5">
              <Languages className="h-4 w-4 text-primary" /> {tripData.language}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-primary" /> Safety &amp; Transit Tips
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1.5 text-sm text-muted-foreground">
              {(tripData.safetyTips || []).map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
      {/* Famous Foods & Culture */}
      {(tripData.cultureAndEtiquette || tripData.famousFoods?.length > 0) && (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {tripData.cultureAndEtiquette && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Culture, Customs &amp; Etiquette</CardTitle>
              </CardHeader>
              <CardContent className="text-sm leading-relaxed text-muted-foreground">
                {tripData.cultureAndEtiquette}
              </CardContent>
            </Card>
          )}
          {tripData.famousFoods?.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Must-Try Famous Local Foods</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {tripData.famousFoods.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-start justify-between gap-2 rounded-xl border bg-background/60 p-3 text-xs"
                  >
                    <div>
                      <p className="font-bold text-foreground">{f.dish}</p>
                      <p className="text-muted-foreground">{f.whereToTry || f.description}</p>
                    </div>
                    <Badge variant="amber" className="shrink-0 font-mono">
                      {f.typicalPrice}
                    </Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* TripSplit Interactive Group Expense Splitter */}
      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <Users className="h-4 w-4 text-primary" /> TripSplit — Live Group Expense Splitter
            </CardTitle>
            <p className="mt-1 text-xs text-muted-foreground">
              Divide transport, stay, food &amp; shared cab/activity expenses per traveler cleanly.
            </p>
          </div>
          <Badge variant="secondary" className="font-mono text-xs">
            Per Person: {formatCurrency(perPersonShare, currency)}
          </Badge>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">
              Number of Friends / Family
            </label>
            <Input
              type="number"
              min={1}
              max={20}
              value={splitPeople}
              onChange={(e) => setSplitPeople(Math.max(1, Number(e.target.value) || 1))}
              className="h-10 rounded-xl font-mono font-bold"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground">
              Additional Shared Spend ({currency})
            </label>
            <Input
              type="number"
              min={0}
              step={100}
              value={extraSharedSpend}
              onChange={(e) => setExtraSharedSpend(Number(e.target.value) || 0)}
              className="h-10 rounded-xl font-mono font-bold"
            />
          </div>
          <Button
            type="button"
            onClick={handleShareSplitWhatsApp}
            className="h-10 gap-2 rounded-xl bg-emerald-600 text-xs text-white hover:bg-emerald-500"
          >
            <MessageCircle className="h-4 w-4" /> Send Split on WhatsApp
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
