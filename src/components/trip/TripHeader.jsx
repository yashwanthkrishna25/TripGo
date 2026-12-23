import { useState } from "react";
import {
  CalendarDays,
  Download,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareText,
  Printer,
  QrCode,
  Share2,
  Users,
  Utensils,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SmartImage } from "@/components/ui/smart-image";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAuth } from "@/context/AuthContext";
import {
  buildCompleteTripMessage,
  buildTripQrUrl,
  dispatchTripToWhatsAppAndGmail,
  generateBrandedTripQrCardPng,
} from "@/services/notificationService";
import { formatCurrency } from "@/utils/formatters";

export function TripHeader({
  trip,
  isFavorite,
  onToggleFavorite,
  onOpenChat,
  bookedSpent = 0,
}) {
  const { user } = useAuth();
  const [qrOpen, setQrOpen] = useState(false);
  const [downloadingQr, setDownloadingQr] = useState(false);
  const selection = trip?.userSelection || {};
  const tripData = trip?.tripData || {};
  const locationLabel = selection.location || tripData.location || "Your Trip";
  const currency = selection.currency || tripData?.budgetBreakdown?.currency || "INR";
  const budget = Number(selection.budgetAmount || tripData?.budgetBreakdown?.targetBudget || 0);
  const remainingBudget = Math.max(0, budget - bookedSpent);

  const tripUrl =
    typeof window !== "undefined" && trip?.id
      ? `${window.location.origin}/view-trip/${trip.id}?qr=1`
      : typeof window !== "undefined"
      ? window.location.href
      : "";
  const qrImageUrl = buildTripQrUrl(tripUrl);

  const handleDownloadBrandedQr = async () => {
    setDownloadingQr(true);
    try {
      const pngUrl = await generateBrandedTripQrCardPng({
        user,
        userSelection: selection,
        tripData,
        tripId: trip?.id,
      });
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `TripGo-Trip-Pass-${locationLabel.replace(/[^a-z0-9]/gi, "-")}.png`;
      a.click();
      toast.success("Downloaded branded TripGo QR Pass PNG!");
    } catch {
      toast.error("Could not generate QR card");
    } finally {
      setDownloadingQr(false);
    }
  };

  const handleDispatchFullPlan = async (channel) => {
    const { whatsappUrl, gmailUrl } = await dispatchTripToWhatsAppAndGmail({
      user,
      userSelection: selection,
      tripData,
      tripId: trip?.id,
    });
    window.open(channel === "whatsapp" ? whatsappUrl : gmailUrl, "_blank", "noopener,noreferrer");
  };

  const handleShare = async () => {
    const shareUrl = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${locationLabel} — TripGo Plan`,
          text: `Check out this ${selection.noOfDays || ""}-day itinerary for ${locationLabel}`,
          url: shareUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Trip link copied to clipboard!");
  };

  return (
    <div className="overflow-hidden rounded-3xl border bg-card shadow-lg">
      <div className="relative h-72 w-full sm:h-96">
        <SmartImage
          query={locationLabel}
          category="destination"
          alt={locationLabel}
          className="h-full w-full"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

        <div className="no-print absolute right-4 top-4 flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={() => setQrOpen(true)}
            className="gap-1.5 rounded-full bg-white/95 text-slate-900 shadow-md backdrop-blur-md hover:bg-white"
          >
            <QrCode className="h-4 w-4 text-primary" />
            Trip QR Pass
          </Button>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            onClick={onOpenChat}
            className="gap-1.5 rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-md hover:bg-white"
          >
            <MessageSquareText className="h-4 w-4 text-primary" />
            Ask TripGo Genius
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={onToggleFavorite}
            aria-label="Toggle favorite"
            className="rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-md hover:bg-white"
          >
            <Heart
              className={`h-4 w-4 ${isFavorite ? "fill-rose-500 text-rose-500" : ""}`}
            />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={handleShare}
            aria-label="Share trip"
            className="rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-md hover:bg-white"
          >
            <Share2 className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            size="icon"
            variant="secondary"
            onClick={() => window.print()}
            aria-label="Print or save PDF"
            className="rounded-full bg-white/90 text-slate-900 shadow-md backdrop-blur-md hover:bg-white"
          >
            <Printer className="h-4 w-4" />
          </Button>
        </div>

        <div className="absolute bottom-0 left-0 right-0 p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-200">
            <MapPin className="h-4 w-4 text-primary" />
            <span>
              {selection.origin ? `${selection.origin} → ` : ""}
              AI-Curated Blueprint
            </span>
            {selection.pace && (
              <Badge className="bg-white/20 text-white backdrop-blur-md">
                {selection.pace} Pace
              </Badge>
            )}
          </div>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl lg:text-5xl">
            {locationLabel}
          </h1>
          {tripData.summary && (
            <p className="mt-2 max-w-3xl text-sm text-slate-200/95 sm:text-base">
              {tripData.summary}
            </p>
          )}
        </div>
      </div>

      {/* Live Metadata + Remaining Budget Wallet Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-card px-6 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="outline" className="gap-1.5 py-1.5 text-xs">
            <CalendarDays className="h-3.5 w-3.5 text-primary" />
            {selection.noOfDays || tripData?.itinerary?.length || 3} Days
          </Badge>
          <Badge variant="amber" className="gap-1.5 py-1.5 font-mono text-xs">
            <Wallet className="h-3.5 w-3.5" />
            Total Budget: {formatCurrency(budget, currency)}
          </Badge>
          <Badge variant="secondary" className="gap-1.5 py-1.5 text-xs">
            <Users className="h-3.5 w-3.5" />
            {selection.traveler || "2 People"}
          </Badge>
          {selection.dietary && (
            <Badge variant="muted" className="gap-1.5 py-1.5 text-xs">
              <Utensils className="h-3.5 w-3.5 text-primary" />
              {selection.dietary}
            </Badge>
          )}
        </div>

        {/* Live Remaining Budget after Customer Bookings */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-muted/40 px-4 py-2 text-xs">
          <span className="text-muted-foreground">
            Booked:{" "}
            <strong className="font-mono text-foreground">
              {formatCurrency(bookedSpent, currency)}
            </strong>
          </span>
          <span className="text-muted-foreground">|</span>
          <span className="font-semibold text-emerald-700 dark:text-emerald-300">
            Remaining Budget:{" "}
            <strong className="font-mono">{formatCurrency(remainingBudget, currency)}</strong>
          </span>
        </div>
      </div>

      {tripData.budgetWarning && (
        <div className="border-t bg-amber-500/10 px-6 py-3 text-xs text-amber-900 dark:text-amber-200">
          <strong>Budget Advisory:</strong> {tripData.budgetWarning}
        </div>
      )}

      {/* Branded TripGo Master QR Pass Modal */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 font-display text-lg font-extrabold">
              <img src="/logo.svg" alt="TripGo" className="h-6 w-6 rounded-md" />
              TripGo Official Master QR Pass
            </DialogTitle>
            <DialogDescription>
              Scan this QR code on any phone to view the full {locationLabel} itinerary, hotels,
              foods &amp; route map.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col items-center space-y-4">
            <div className="flex flex-col items-center rounded-3xl border bg-white p-4 text-center shadow-md">
              {qrImageUrl && (
                <img
                  src={qrImageUrl}
                  alt="Master Trip QR Pass"
                  className="h-48 w-48 rounded-xl"
                />
              )}
              <p className="mt-2 font-display text-sm font-bold text-[#232620]">{locationLabel}</p>
              <p className="text-[11px] text-slate-500">
                {selection.origin ? `${selection.origin} → ` : ""}
                {selection.noOfDays || 3} Days • {formatCurrency(budget, currency)}
              </p>
            </div>

            <div className="grid w-full grid-cols-2 gap-2.5">
              <Button
                type="button"
                onClick={() => handleDispatchFullPlan("whatsapp")}
                className="gap-1.5 rounded-xl bg-emerald-600 text-xs text-white hover:bg-emerald-500"
              >
                <MessageCircle className="h-4 w-4" /> Send QR on WhatsApp
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleDispatchFullPlan("gmail")}
                className="gap-1.5 rounded-xl border-primary/40 text-xs text-primary"
              >
                <Mail className="h-4 w-4" /> Send QR via Gmail
              </Button>
            </div>

            <Button
              type="button"
              variant="secondary"
              disabled={downloadingQr}
              onClick={handleDownloadBrandedQr}
              className="w-full gap-2 rounded-xl text-xs"
            >
              <Download className="h-4 w-4" />
              {downloadingQr ? "Rendering Branded Pass..." : "Download TripGo Logo QR Pass (PNG)"}
            </Button>

            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                navigator.clipboard.writeText(
                  buildCompleteTripMessage({
                    user,
                    userSelection: selection,
                    tripData,
                    tripUrl,
                  })
                );
                toast.success("Copied full trip message + QR link!");
              }}
              className="w-full rounded-xl text-xs"
            >
              Copy Full Plan + QR Link
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
