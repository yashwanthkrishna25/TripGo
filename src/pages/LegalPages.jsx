import { ArrowLeft, FileText, Lock, ShieldCheck, Wallet } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function PolicyShell({ badge, icon: Icon, title, subtitle, children }) {
  const navigate = useNavigate();
  return (
    <div className="w-full space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-1.5 rounded-full">
        <ArrowLeft className="h-4 w-4" /> Back
      </Button>

      <div className="rounded-3xl border bg-card p-6 shadow-sm sm:p-8">
        <Badge className="mb-3 gap-1.5">
          <Icon className="h-3.5 w-3.5" /> {badge}
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">{children}</div>
    </div>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyShell
      badge="Privacy & Encryption"
      icon={Lock}
      title="TripGo Privacy Policy & Data Security"
      subtitle="Last updated: December 2026 • How TripGo protects your personal travel data, phone number, photos & transactions."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Data We Collect &amp; Minimize</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            TripGo collects only the details required to generate personalized itineraries and
            issue your TripGo convenience receipts: your name, email address, optional WhatsApp phone
            number, profile photo, and trip inputs.
          </p>
          <p>
            Photos uploaded to TripGo Genius Vision AI are compressed locally in your browser and
            transmitted only for visual analysis. We never sell user data to third-party brokers.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Client &amp; Cloud Encryption</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            All API traffic runs over TLS/HTTPS. Local browser booking backups and cached contact
            records are encrypted with Web Crypto AES-GCM (`tripgo-client-vault-v1`), and Firebase
            Firestore enforces owner-scoped security rules (`uid` &amp; `email`).
          </p>
          <p>
            Payment verification digests are hashed via SHA-256 and never store raw CVV or banking
            passwords.
          </p>
        </CardContent>
      </Card>
    </PolicyShell>
  );
}

export function TermsConditionsPage() {
  return (
    <PolicyShell
      badge="Terms & Compliance"
      icon={FileText}
      title="TripGo Terms & Conditions"
      subtitle="Transparent responsibilities between Travelers, TripGo AI Companion, and Official Travel Carriers."
    >
      <Card>
        <CardHeader>
          <CardTitle className="text-base">1. Platform Role &amp; Direct Carrier Tickets</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            TripGo provides AI itinerary engineering, multimodal route/cost intelligence, and
            curated travel booking assistance. Customers pay only TripGo&apos;s transparent platform
            convenience fee (`₹9–₹29` or `₹0` with active welcome promos).
          </p>
          <p>
            Actual rail, airline, bus, and partner hotel tickets are paid directly on official
            authorized carriers (such as IRCTC, RedBus, airlines, or hotel partners) under their
            respective carrier terms and refund rules.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">2. Account Security &amp; Acceptable Use</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            Users must provide accurate travel/contact details and must not attempt automated
            scraping, role escalation, or payment UTR falsification. Admin actions are audited on
            Firestore and protected by role-isolated security rules.
          </p>
        </CardContent>
      </Card>
    </PolicyShell>
  );
}

export function PricingPolicyPage() {
  return (
    <PolicyShell
      badge="Transparent Pricing"
      icon={Wallet}
      title="Pricing, Convenience Fees & Refund Policy"
      subtitle="Zero hidden markups. Know exactly what you pay to TripGo vs. direct official carriers."
    >
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="h-4 w-4 text-secondary" /> Ultra-Low Flat Platform Fees
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>• Trains &amp; Buses Assist Pass: ₹9 flat (INR) — standard ₹19 without promo.</p>
          <p>• Flights, Cars, Bikes &amp; Hotels Assist Pass: ₹19 standard (₹9–₹0 with offers).</p>
          <p>• Complete End-to-End AI Trip Pass: ₹29 standard.</p>
          <p>
            Only the convenience fee settles to TripGo (`9391216414@fam`). The carrier/hotel fare
            remains with you to pay directly at check-out on IRCTC, RedBus, airlines, or hotels.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Refunds &amp; Disputes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs leading-relaxed text-muted-foreground">
          <p>
            If a TripGo convenience fee was debited without issuing a trip/booking pass due to a
            network interruption, share your 12-digit UTR and Order ID via TripGo Settings/Admin
            support for verification and resolution within 3–5 business days.
          </p>
        </CardContent>
      </Card>
    </PolicyShell>
  );
}
