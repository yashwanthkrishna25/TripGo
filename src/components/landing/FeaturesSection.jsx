import {
  Bot,
  Calculator,
  Hotel,
  MapPinned,
  ShieldCheck,
  UtensilsCrossed,
} from "lucide-react";
import { SpotlightCard } from "@/components/reactbits/SpotlightCard";
import { Aurora } from "@/components/reactbits/Aurora";
import { Badge } from "@/components/ui/badge";

const FEATURES = [
  {
    icon: Calculator,
    title: "Precision Budget Engineering",
    desc: "Enter your exact currency & budget cap. AI splits accommodation, dining, transit, and activities with zero guesswork.",
    color: "text-primary bg-primary/10",
  },
  {
    icon: Hotel,
    title: "Budget-Matched Hotels",
    desc: "Compare vetted stays calibrated to your nightly budget, group size, and neighborhood convenience.",
    color: "text-secondary bg-secondary/10",
  },
  {
    icon: UtensilsCrossed,
    title: "Curated Restaurants & Cafés",
    desc: "Discover breakfast spots, local eateries, and fine dining tailored to vegetarian, halal, vegan, or local tastes.",
    color: "text-amber-600 bg-amber-500/10",
  },
  {
    icon: MapPinned,
    title: "Interactive Multi-Pin Maps",
    desc: "Visualize hotels, restaurants, and day-by-day attractions plotted together with one-click Google Maps directions.",
    color: "text-primary bg-primary/10",
  },
  {
    icon: Bot,
    title: "24/7 AI Travel Concierge",
    desc: "Ask your built-in AI chatbot to adjust rainy-day plans, swap expensive stops, or build a custom packing list.",
    color: "text-secondary bg-secondary/10",
  },
  {
    icon: ShieldCheck,
    title: "Cloud-Synced via Firebase",
    desc: "Sign in securely with Google or Email to save, favorite, print to PDF, and revisit every trip across devices.",
    color: "text-amber-600 bg-amber-500/10",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Search Destination & Budget",
    desc: "Choose any city worldwide, pick your travel days, currency, exact budget, and dietary or pace preferences.",
  },
  {
    num: "02",
    title: "AI Crafts Your Full Blueprint",
    desc: "Gemini builds a complete day-by-day timeline paired with hotels, restaurants, costs, and map coordinates.",
  },
  {
    num: "03",
    title: "Refine With AI Concierge & Go",
    desc: "Chat live with your trip assistant, check off packing items, explore on the interactive map, or export to PDF.",
  },
];

export function FeaturesSection() {
  return (
    <>
      <section className="relative overflow-hidden border-y bg-card/40 py-20">
        <Aurora className="opacity-50" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <Badge className="mb-3">Why Travelers Upgrade to My Trip Plane</Badge>
            <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Everything Required for Effortless Modern Travel
            </h2>
            <p className="mt-3 text-muted-foreground">
              Built with crisp vector iconography, real-time location intelligence, and end-to-end
              budget clarity.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <SpotlightCard key={feat.title} className="p-6">
                  <div
                    className={`mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl ${feat.color}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-lg font-bold">{feat.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{feat.desc}</p>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="amber" className="mb-3">
            Three Simple Steps
          </Badge>
          <h2 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
            From Idea to Ready-to-Fly Itinerary in Seconds
          </h2>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-3">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="relative rounded-3xl border bg-card p-7 shadow-sm transition-all hover:shadow-md"
            >
              <span className="font-mono text-4xl font-extrabold text-primary/25">{step.num}</span>
              <h3 className="mt-3 font-display text-xl font-bold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
