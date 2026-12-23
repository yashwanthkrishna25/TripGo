import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Check, Copy, Gift, Sparkles, Tag, X } from "lucide-react";
import { toast } from "sonner";
import {
  PROMO_OFFERS,
  activatePromoOffer,
  clearPromoOffer,
  getActivePromoOffer,
} from "@/constants/offers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const POPUP_DISMISS_KEY = "tripgo_welcome_offer_closed";

export function OffersWelcomePopup() {
  const [visible, setVisible] = useState(false);
  const [activeOffer, setActiveOffer] = useState(() => getActivePromoOffer());

  useEffect(() => {
    const sync = () => setActiveOffer(getActivePromoOffer());
    window.addEventListener("tripgo-offer-updated", sync);
    const closed = sessionStorage.getItem(POPUP_DISMISS_KEY);
    let timer;
    if (!closed) {
      timer = setTimeout(() => setVisible(true), 1200);
    }
    return () => {
      clearTimeout(timer);
      window.removeEventListener("tripgo-offer-updated", sync);
    };
  }, []);

  const dismiss = () => {
    sessionStorage.setItem(POPUP_DISMISS_KEY, "1");
    setVisible(false);
  };

  if (!visible) return null;

  const deal = PROMO_OFFERS[0];
  const isApplied = activeOffer?.code === deal.code;

  return (
    <div className="no-print fixed bottom-5 left-5 z-40 w-[calc(100vw-2.5rem)] max-w-sm animate-in slide-in-from-bottom-5 duration-300">
      <div className="overflow-hidden rounded-3xl border border-primary/40 bg-[#232620] text-[#F4EFEA] shadow-2xl">
        <div className="relative h-28 w-full">
          <img
            src={deal.image}
            alt={deal.title}
            className="h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#232620] via-[#232620]/40 to-transparent" />
          <Badge className="absolute left-3 top-3 bg-primary text-white text-[10px]">
            <Gift className="mr-1 h-3 w-3" /> {deal.badge}
          </Badge>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Close offer popup"
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-4 pt-2">
          <h3 className="font-display text-base font-extrabold leading-snug">{deal.title}</h3>
          <p className="mt-1 text-xs text-[#F4EFEA]/80">{deal.subtitle}</p>

          <div className="mt-3.5 flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                activatePromoOffer(deal.code);
                toast.success(`Offer ${deal.code} activated! Real discount applies on checkout.`);
                dismiss();
              }}
              className="uiverse-glow-btn flex-1 gap-1.5 rounded-full text-xs"
            >
              {isApplied ? <Check className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
              {isApplied ? "Applied at Checkout" : `Claim ${deal.code}`}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={dismiss}
              className="rounded-full text-xs text-white/75 hover:bg-white/10 hover:text-white"
            >
              Close
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OffersShowcase() {
  const navigate = useNavigate();
  const [activeOffer, setActiveOffer] = useState(() => getActivePromoOffer());

  useEffect(() => {
    const sync = () => setActiveOffer(getActivePromoOffer());
    window.addEventListener("tripgo-offer-updated", sync);
    return () => window.removeEventListener("tripgo-offer-updated", sync);
  }, []);

  const handleClaim = (offer) => {
    if (activeOffer?.code === offer.code) {
      clearPromoOffer();
      toast.info(`Removed offer ${offer.code}`);
      return;
    }
    activatePromoOffer(offer.code);
    toast.success(`Offer ${offer.code} claimed! Real discount applies automatically in Checkout.`);
  };

  return (
    <section id="offers" className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <Badge className="mb-2 gap-1.5">
            <Tag className="h-3.5 w-3.5" /> Verified TripGo Travel Deals
          </Badge>
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Real Travel, Train &amp; Hotel Offers — Instant Checkout Savings
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap any destination or transit offer below — the discount deducts live from your booking
            price inside TripGo checkout.
          </p>
        </div>
        {activeOffer && (
          <Badge variant="secondary" className="gap-1.5 px-3.5 py-1.5 text-xs">
            <Check className="h-3.5 w-3.5" /> Active Offer: {activeOffer.code} ({activeOffer.savingsText})
          </Badge>
        )}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        {PROMO_OFFERS.map((offer) => {
          const isClaimed = activeOffer?.code === offer.code;
          return (
            <Card
              key={offer.id}
              className={`group overflow-hidden border transition-all hover:-translate-y-1 hover:shadow-xl ${
                isClaimed ? "ring-2 ring-primary" : ""
              }`}
            >
              <div className="relative h-44 w-full overflow-hidden">
                <img
                  src={offer.image}
                  alt={offer.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
                  <span className="rounded-full bg-black/60 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white backdrop-blur-md">
                    {offer.badge}
                  </span>
                  <span className="rounded-full bg-primary px-3 py-1 font-mono text-xs font-extrabold text-white shadow">
                    {offer.savingsText}
                  </span>
                </div>
                <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                  <h3 className="font-display text-lg font-extrabold leading-snug">
                    {offer.title}
                  </h3>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <p className="text-xs leading-relaxed text-muted-foreground">{offer.subtitle}</p>

                <div className="flex items-center justify-between rounded-xl border border-dashed bg-muted/40 px-3 py-2">
                  <span className="font-mono text-xs font-bold text-primary">
                    CODE: {offer.code}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(offer.code);
                      toast.success(`Copied ${offer.code}`);
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>

                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={isClaimed ? "secondary" : "default"}
                    onClick={() => handleClaim(offer)}
                    className="uiverse-glow-btn flex-1 gap-1.5 rounded-full text-xs"
                  >
                    {isClaimed ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Active (Click to Clear)
                      </>
                    ) : (
                      <>
                        Claim &amp; Apply Discount <ArrowRight className="h-3.5 w-3.5" />
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (!isClaimed) activatePromoOffer(offer.code);
                      navigate("/create-trip");
                    }}
                    className="rounded-full text-xs"
                  >
                    Book
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
