import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  Landmark,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Printer,
  QrCode,
  Smartphone,
  Sparkles,
  Tag,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import {
  PROMO_OFFERS,
  activatePromoOffer,
  applyOfferToBooking,
  clearPromoOffer,
  getActivePromoOffer,
} from "@/constants/offers";
import {
  buildGmailDispatchUrl,
  buildUpiDeepLink,
  buildWhatsAppDispatchUrl,
  calculatePlatformFee,
  formatTripAndBookingSummary,
  getCustomerBookings,
  initiateYoupiOrMultiMethodPayment,
  isValidNpciUtr,
} from "@/services/bookingService";
import {
  createBackendOrder,
  createRazorpayRouteOrder,
  dispatchServerNotifications,
  fetchConnectorStatus,
  pollBackendOrderStatus,
  searchLiveFlights,
  searchLiveHotels,
  searchLiveTrains,
  submitUtrForVerification,
  verifyRazorpayPayment,
} from "@/services/apiClient";
import { buildTripQrUrl, generateBrandedTripQrCardPng } from "@/services/notificationService";
import { formatCurrency } from "@/utils/formatters";

const PAYMENT_METHODS = [
  { id: "UPI", label: "UPI / Dynamic QR", desc: "GPay · PhonePe · FamPay", icon: QrCode },
  { id: "CARD", label: "Credit / Debit Card", desc: "Visa · Mastercard · RuPay", icon: CreditCard },
  { id: "NETBANKING", label: "NetBanking", desc: "All Major Banks", icon: Landmark },
  { id: "WALLET", label: "Mobile Wallet", desc: "PhonePe · GPay · Paytm", icon: Smartphone },
  { id: "PAY_AT_PROPERTY", label: "Pay at Arrival Desk", desc: "Reserve seat & pay on arrival", icon: Building },
];

const WALLETS = ["Google Pay Wallet", "PhonePe Wallet", "Paytm Wallet", "Amazon Pay"];

function getSeatMapChoices(bookingType, itemTitle = "") {
  const lower = String(itemTitle || "").toLowerCase();
  if (lower.includes("train") || lower.includes("rail")) {
    return ["S1 • 12 (Lower)", "B2 • 21 (Lower)", "B2 • 23 (Upper)", "B4 • 07 (Side Lower)", "A1 • 04 (Lower)", "A1 • 11 (Side Lower)"];
  }
  if (lower.includes("bus")) {
    return ["U1 (Lower Sleeper)", "L2 (Lower Sleeper)", "L5 (Window Seat)", "L6 (Aisle Seat)", "U8 (Upper Single)", "U11 (Upper Double)"];
  }
  if (lower.includes("flight") || lower.includes("air")) {
    return ["12A (Window)", "12C (Aisle)", "14F (Window)", "16A (Extra Legroom)", "18D (Aisle)", "21F (Window)"];
  }
  if (bookingType === "hotel") {
    return ["Room 204 • Garden", "Room 308 • Sunset View", "Room 412 • Deluxe King", "Suite 501 • Corner"];
  }
  if (bookingType === "dining") {
    return ["Window Table • 7:30 PM", "Rooftop Patio • 8:00 PM", "Family Booth • 1:00 PM", "Chef Counter • 8:30 PM"];
  }
  if (lower.includes("bike") || lower.includes("car")) {
    return ["Express Hub Pickup (08:00 AM)", "Central Station Delivery", "Airport Terminal Handover", "Hotel Doorstep Drop"];
  }
  return ["Priority Confirmed Allocation", "Flexible Morning Slot"];
}

export function PaymentModal({
  open,
  onOpenChange,
  itemTitle,
  destination,
  bookingType = "hotel",
  tripId = "",
  tripData = null,
  tripBudget = 0,
  travelDate = "",
  seatPreference = "",
  partnerUpiId = "",
  amount = 0,
  currency = "INR",
  guests = 2,
}) {
  const { user, updateUserSettings } = useAuth();
  const [stage, setStage] = useState("select"); // select | gateway | receipt
  const [method, setMethod] = useState("UPI");
  const [customerPhone, setCustomerPhone] = useState(user?.phone || "");
  const [editingPhone, setEditingPhone] = useState(!user?.phone);
  const [customerEmail, setCustomerEmail] = useState(user?.email || "");
  const [activeOffer, setActiveOffer] = useState(() => getActivePromoOffer());

  const seatChoices = useMemo(
    () => getSeatMapChoices(bookingType, itemTitle),
    [bookingType, itemTitle]
  );
  const [selectedSeat, setSelectedSeat] = useState(seatChoices[0]);

  const [utrInput, setUtrInput] = useState("");
  const [cardHolder, setCardHolder] = useState(user?.name || "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [bankName, setBankName] = useState("HDFC Bank");
  const [walletApp, setWalletApp] = useState(WALLETS[0]);
  const [arrivalSlot, setArrivalSlot] = useState("Afternoon (12:00 PM - 4:00 PM)");

  const [activeOrderId, setActiveOrderId] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [alreadyBookedSpent, setAlreadyBookedSpent] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [connectors, setConnectors] = useState({});
  const [liveProviderHint, setLiveProviderHint] = useState("");
  // Fee-only mode collects ONLY TripGo's ₹9-₹29 fee into 9391216414@fam until Razorpay Partner Route Split is active
  const [checkoutMode, setCheckoutMode] = useState("fee_only"); // "fee_only" | "full_split"

  useEffect(() => {
    if (!open) return;
    fetchConnectorStatus().then((s) => {
      const c = s.connectors || {};
      setConnectors(c);
      if (c.razorpayRoute && c.razorpaySplitAccount) {
        setCheckoutMode("full_split");
      } else {
        setCheckoutMode("fee_only");
      }
    });
    setLiveProviderHint("");
    const lower = String(itemTitle || "").toLowerCase();
    const originCity = tripData?.origin || "Bengaluru";
    if (bookingType === "hotel") {
      searchLiveHotels({ cityName: destination || "Goa" }).then((r) => {
        const count = r?.data?.hotels?.length || 0;
        if (count > 0) {
          setLiveProviderHint(
            `Live Server Verified (${r.data.provider === "liteapi" ? "LiteAPI" : "Google Places"}): ${count} properties checked in ${destination}`
          );
        }
      });
    } else if (lower.includes("train") || lower.includes("rail")) {
      searchLiveTrains({ originCity, destinationCity: destination }).then((r) => {
        const km = r?.data?.routeMetrics?.distanceKm;
        if (km) {
          setLiveProviderHint(
            `Live Server Rail Route (${km} km • ${r.data.trains?.[0]?.estimatedDuration || "Direct"})`
          );
        }
      });
    } else if (lower.includes("flight") || lower.includes("air")) {
      searchLiveFlights({ originCity, destinationCity: destination }).then((r) => {
        const offer = r?.data?.offers?.[0];
        if (offer) {
          setLiveProviderHint(
            `Live Server Air Check: ${offer.airline} • Est. ${offer.totalCurrency} ${offer.totalAmount}`
          );
        }
      });
    }
  }, [open, bookingType, itemTitle, destination, tripData]);

  useEffect(() => {
    setSelectedSeat(seatChoices[0]);
  }, [seatChoices]);

  useEffect(() => {
    const syncOffer = () => setActiveOffer(getActivePromoOffer());
    window.addEventListener("tripgo-offer-updated", syncOffer);
    return () => window.removeEventListener("tripgo-offer-updated", syncOffer);
  }, []);

  useEffect(() => {
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
    if (user?.email && !customerEmail) setCustomerEmail(user.email);
    if (user?.name && !cardHolder) setCardHolder(user.name);
  }, [user, customerPhone, customerEmail, cardHolder]);

  useEffect(() => {
    if (!open || !user || !tripId) return;
    getCustomerBookings(user).then((list) => {
      const sum = list
        .filter((b) => b.tripId === tripId)
        .reduce(
          (acc, b) =>
            acc + (Number(b.totalTripBudgetImpact ?? b.amount) || 0),
          0
        );
      setAlreadyBookedSpent(sum);
    });
  }, [open, user, tripId]);

  useEffect(() => {
    if (stage !== "gateway" || secondsLeft <= 0) return undefined;
    const t = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [stage, secondsLeft]);

  // Poll TripGo Backend for live YouPI-PG webhook / Admin bank reconciliation (on both gateway & receipt stages)
  useEffect(() => {
    if (
      (stage !== "gateway" &&
        !(stage === "receipt" && receipt?.settlementState === "PENDING_UTR_VERIFICATION")) ||
      !activeOrderId ||
      !connectors.backendOnline
    ) {
      return undefined;
    }
    const poller = setInterval(async () => {
      const res = await pollBackendOrderStatus(activeOrderId);
      const ord = res?.data?.order;
      if (ord && ord.settlementState === "RECONCILED" && ord.verifiedWebhook) {
        clearInterval(poller);
        toast.success("Bank settlement verified! Official Confirmed Ticket unlocked.");
        if (stage === "receipt") {
          setReceipt((prev) =>
            prev
              ? {
                  ...prev,
                  event: "RECONCILED",
                  settlementState: "RECONCILED",
                  allocationNote: `Verified & Confirmed • PNR ${prev.pnr}`,
                }
              : prev
          );
        } else {
          finalizeBooking(activeOrderId, ord.utr || "", true);
        }
      }
    }, 3000);
    return () => clearInterval(poller);
  });

  const baseFare = Math.max(0, Number(amount) || 0);
  const standardFee = useMemo(
    () => calculatePlatformFee(baseFare, currency, bookingType),
    [baseFare, currency, bookingType]
  );

  // When checkoutMode is "fee_only", customer pays ONLY TripGo's ₹9-₹29 fee to 9391216414@fam
  // When "full_split" (or Razorpay Route active), customer pays Fare + Fee combined
  const chargeBaseNow = checkoutMode === "fee_only" ? 0 : baseFare;

  // Real Offer Discount applied cleanly onto payable total
  const { subtotal, discountAmount, finalPayable, appliedCode } = useMemo(
    () =>
      checkoutMode === "fee_only"
        ? {
            subtotal: standardFee,
            discountAmount: 0,
            finalPayable: standardFee,
            appliedCode: activeOffer?.code || "",
          }
        : applyOfferToBooking(chargeBaseNow, standardFee, currency, bookingType, activeOffer),
    [checkoutMode, chargeBaseNow, standardFee, currency, bookingType, activeOffer]
  );

  const effectiveBudget =
    Number(tripBudget) || Number(tripData?.budgetBreakdown?.targetBudget) || 0;
  const totalEstimatedSpend = checkoutMode === "fee_only" ? baseFare + finalPayable : finalPayable;
  const remainingAfterBooking = effectiveBudget
    ? Math.max(0, effectiveBudget - alreadyBookedSpent - totalEstimatedSpend)
    : 0;

  const dynamicUpiUri = useMemo(
    () =>
      buildUpiDeepLink({
        amount: finalPayable,
        currency,
        orderRef: activeOrderId || `ORD${Date.now().toString().slice(-6)}`,
      }),
    [finalPayable, currency, activeOrderId]
  );

  const dynamicGatewayQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=190x190&data=${encodeURIComponent(
    dynamicUpiUri
  )}`;

  const partnerUpiUri = useMemo(() => {
    if (!partnerUpiId || baseFare <= 0) return "";
    return buildUpiDeepLink({
      amount: baseFare,
      currency,
      orderRef: activeOrderId || `ORD${Date.now().toString().slice(-6)}`,
      payeeUpi: partnerUpiId,
      payeeName: itemTitle || "Partner",
      note: `DirectFare-${activeOrderId || "TripGo"}`,
    });
  }, [partnerUpiId, baseFare, currency, activeOrderId, itemTitle]);

  const partnerQrUrl = partnerUpiUri
    ? `https://api.qrserver.com/v1/create-qr-code/?size=170x170&data=${encodeURIComponent(
        partnerUpiUri
      )}`
    : "";

  const tripShareUrl =
    typeof window !== "undefined" && tripId
      ? `${window.location.origin}/view-trip/${tripId}?qr=1`
      : "";

  const masterPassQrUrl = useMemo(() => {
    if (!receipt) return "";
    if (tripShareUrl) return buildTripQrUrl(tripShareUrl);
    const payload = `TRIPGO|PNR:${receipt.pnr}|ORD:${receipt.orderId}|AMT:${receipt.currency}${receipt.amount}|SEAT:${receipt.seatPreference || "STD"}`;
    return buildTripQrUrl(payload);
  }, [receipt, tripShareUrl]);

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const fullSeatLabel = [seatPreference, selectedSeat].filter(Boolean).join(" • ");

  const handleProceedToGateway = async () => {
    if (!user) {
      toast.error("Please sign in first to complete a booking.");
      return;
    }
    const phoneToUse = (customerPhone || user?.phone || "").trim();
    if (!phoneToUse || phoneToUse.replace(/\D/g, "").length < 8) {
      setEditingPhone(true);
      toast.error("Please enter a valid WhatsApp / mobile number (saved once).");
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes("@")) {
      toast.error("Please enter a valid Gmail / email address.");
      return;
    }

    if (phoneToUse !== user?.phone) {
      await updateUserSettings({ phone: phoneToUse }).catch(() => {});
    }

    if (method === "CARD" || method === "NETBANKING" || method === "WALLET") {
      if (connectors.razorpayRoute) {
        await handleRazorpayCheckout();
        return;
      }
      toast.error(
        "Live Card/NetBanking processing requires Razorpay Key ID & Secret in Admin → Security. Use UPI QR (9391216414@fam) or Pay at Arrival Desk."
      );
      return;
    }

    const newOrderId = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;
    setActiveOrderId(newOrderId);
    setSecondsLeft(300);
    setUtrInput("");

    if (window.Youpi && typeof window.Youpi.pay === "function" && method === "UPI") {
      try {
        window.Youpi.pay({
          order_id: newOrderId,
          amount: finalPayable,
          currency,
          name: "TripGo Travel Companion",
          description: `${itemTitle} (${fullSeatLabel})`,
          handler: async (response) => {
            if (response?.utr) {
              setUtrInput(String(response.utr));
              await finalizeBooking(newOrderId, String(response.utr));
            }
          },
        });
      } catch {
        // Fallback smoothly to in-app dynamic QR stage
      }
    }

    // Register order with TripGo Node Backend (/api/payments/create-order)
    createBackendOrder({
      orderId: newOrderId,
      itemTitle,
      destination,
      bookingType,
      baseAmount: baseFare,
      platformFee: standardFee,
      discountAmount,
      finalAmount: finalPayable,
      currency,
      method,
      customerPhone: phoneToUse,
      customerEmail: customerEmail.trim(),
      customerName: user?.name || "Traveler",
      travelDate,
      seatPreference: fullSeatLabel,
    }).catch(() => {});

    setStage("gateway");
  };

  const handleRazorpayCheckout = async () => {
    const phoneToUse = (customerPhone || user?.phone || "").trim();
    if (!phoneToUse || !customerEmail.trim()) {
      toast.error("Please enter your WhatsApp phone and email first.");
      return;
    }
    const newOrderId = `ORD-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 899)}`;
    const res = await createRazorpayRouteOrder({
      orderId: newOrderId,
      baseAmount: baseFare,
      platformFee: standardFee,
      finalAmount: finalPayable,
      currency,
      itemTitle: `${itemTitle} (${fullSeatLabel})`,
    });
    if (!res.ok || !res.data?.razorpayOrder) {
      toast.error(res.data?.error || "Razorpay order creation failed");
      return;
    }

    if (!window.Razorpay) {
      await new Promise((resolve) => {
        const s = document.createElement("script");
        s.src = "https://checkout.razorpay.com/v1/checkout.js";
        s.onload = resolve;
        s.onerror = resolve;
        document.body.appendChild(s);
      });
    }

    if (!window.Razorpay) {
      toast.error("Could not load Razorpay Checkout SDK.");
      return;
    }

    const rzp = new window.Razorpay({
      key: res.data.keyId,
      amount: res.data.razorpayOrder.amount,
      currency: res.data.razorpayOrder.currency,
      name: "TripGo. Travel Companion",
      description: `${itemTitle} • ${fullSeatLabel}`,
      order_id: res.data.razorpayOrder.id,
      prefill: {
        name: user?.name || "",
        email: customerEmail.trim(),
        contact: phoneToUse,
      },
      handler: async (response) => {
        const ver = await verifyRazorpayPayment({
          orderId: newOrderId,
          ...response,
        });
        if (ver.ok) {
          await finalizeBooking(newOrderId, response.razorpay_payment_id, true);
        } else {
          toast.error("Razorpay signature verification failed.");
        }
      },
    });
    rzp.open();
  };

  const finalizeBooking = async (
    orderIdToUse = activeOrderId,
    overrideUtr = "",
    serverVerified = false
  ) => {
    const cleanUtr = (overrideUtr || utrInput).trim();
    if (finalPayable > 0 && !serverVerified && method === "UPI") {
      const utrCheck = isValidNpciUtr(cleanUtr, orderIdToUse);
      if (!utrCheck.valid) {
        toast.error(utrCheck.reason);
        return;
      }
    }

    setProcessing(true);
    try {
      if (finalPayable > 0 && !serverVerified && method === "UPI" && connectors.backendOnline) {
        const submitRes = await submitUtrForVerification({
          orderId: orderIdToUse,
          utr: cleanUtr,
          finalAmount: finalPayable,
          currency,
        });
        if (!submitRes.ok) {
          toast.error(
            submitRes.data?.message ||
              submitRes.data?.error ||
              "UTR rejected by server verification."
          );
          setProcessing(false);
          return;
        }
      }

      const phoneToUse = (customerPhone || user?.phone || "").trim();
      const maskedCard =
        cardNumber.replace(/\D/g, "").length >= 4
          ? `Card •••• ${cardNumber.replace(/\D/g, "").slice(-4)}`
          : "Card";

      const booking = await initiateYoupiOrMultiMethodPayment({
        customer: user,
        bookingType,
        itemTitle,
        destination,
        tripId,
        orderId: orderIdToUse,
        amount: baseFare,
        platformFee: standardFee,
        discountAmount,
        finalAmount: finalPayable,
        promoCode: appliedCode,
        currency,
        method,
        travelDate,
        seatPreference: fullSeatLabel,
        customerPhone: phoneToUse,
        customerEmail: customerEmail.trim(),
        guests,
        serverVerified,
        payerDetails: {
          label:
            method === "UPI"
              ? serverVerified
                ? "UPI Bank Reconciled"
                : "UPI UTR Submitted (Pending Verification)"
              : method === "CARD"
              ? maskedCard
              : method === "NETBANKING"
              ? bankName
              : method === "WALLET"
              ? walletApp
              : `Pay at Arrival Desk (${arrivalSlot})`,
          utr: cleanUtr,
        },
      });
      setReceipt(booking);
      setStage("receipt");
      toast[booking.settlementState === "RECONCILED" ? "success" : "info"](
        booking.settlementState === "RECONCILED"
          ? `Ticket ${booking.pnr} verified & confirmed!`
          : `UTR logged for ${booking.pnr}. Awaiting Admin / bank reconciliation in 9391216414@fam.`
      );

      // Server-side WhatsApp Cloud + Gmail SMTP dispatch (when keys configured on backend)
      dispatchServerNotifications({
        ...booking,
        tripUrl: tripShareUrl,
        summaryText: formatTripAndBookingSummary(booking, tripData, tripShareUrl),
      }).catch(() => {});

      // Browser WhatsApp dispatch with Ticket + Master QR URL
      const waUrl = buildWhatsAppDispatchUrl(booking.customerPhone, booking, tripData);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err?.message || "Payment verification failed");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadQrCard = async () => {
    try {
      const dataUrl = await generateBrandedTripQrCardPng({
        user,
        userSelection: {
          origin: tripData?.origin,
          location: destination,
          noOfDays: tripData?.itinerary?.length || 3,
          budgetAmount: tripBudget || finalPayable,
          currency,
        },
        tripData,
        tripId,
        booking: receipt,
      });
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `TripGo-Ticket-${receipt?.pnr || tripId || "QR"}.png`;
      a.click();
      toast.success("Downloaded TripGo Branded Ticket & QR Pass (PNG)!");
    } catch {
      toast.error("Could not export PNG card");
    }
  };

  const handleCopyTicket = async () => {
    if (!receipt) return;
    await navigator.clipboard.writeText(
      formatTripAndBookingSummary(receipt, tripData, tripShareUrl)
    );
    setCopiedSummary(true);
    toast.success("Confirmed ticket & QR details copied!");
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const handleClose = (nextOpen) => {
    if (!nextOpen) {
      setReceipt(null);
      setStage("select");
      setUtrInput("");
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-h-[92vh] overflow-y-auto rounded-3xl sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display text-xl font-extrabold">
            <img src="/logo.svg" alt="TripGo" className="h-6 w-6 rounded-md" />
            {stage === "receipt"
              ? "Confirmed TripGo Ticket & Master QR"
              : stage === "gateway"
              ? "Verify & Complete Booking Payment"
              : "TripGo Complete In-App Booking"}
          </DialogTitle>
          <DialogDescription>
            {stage === "receipt"
              ? "Booked completely inside TripGo. Ticket & Master QR automatically prepared for your WhatsApp & Gmail."
              : stage === "gateway"
              ? `Order ${activeOrderId} • Complete payment inside TripGo before session timer expires`
              : `${itemTitle} • ${destination}${travelDate ? ` • ${travelDate}` : ""}`}
          </DialogDescription>
        </DialogHeader>

        {/* STAGE 3: RECEIPT / VERIFICATION STATUS + MASTER QR PASS */}
        {stage === "receipt" && receipt && (
          <div className="space-y-4">
            <div
              className={`rounded-2xl border p-4 ${
                receipt.settlementState === "PENDING_UTR_VERIFICATION"
                  ? "border-amber-500/40 bg-amber-500/10"
                  : "border-emerald-500/30 bg-emerald-500/10"
              }`}
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 ${
                  receipt.settlementState === "PENDING_UTR_VERIFICATION"
                    ? "text-amber-600 dark:text-amber-300"
                    : "text-emerald-700 dark:text-emerald-300"
                }`}
              >
                <span className="flex items-center gap-2 font-bold">
                  {receipt.settlementState === "PENDING_UTR_VERIFICATION" ? (
                    <Clock className="h-5 w-5" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5" />
                  )}
                  {receipt.allocationNote}
                </span>
                <Badge
                  variant={
                    receipt.settlementState === "PENDING_UTR_VERIFICATION"
                      ? "amber"
                      : "secondary"
                  }
                >
                  {receipt.settlementState}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {receipt.settlementState === "PENDING_UTR_VERIFICATION"
                  ? `Order ${receipt.orderId} logged. Waiting for Admin / bank check on 9391216414@fam — this screen updates automatically once verified.`
                  : `Order ${receipt.orderId} • Ticket & QR prepared for ${receipt.customerPhone}`}
              </p>
            </div>

            <div className="flex flex-col items-center gap-4 rounded-2xl border bg-muted/40 p-4 sm:flex-row">
              <div className="flex flex-col items-center rounded-2xl border bg-white p-2.5 text-center shadow-sm">
                <img
                  src={masterPassQrUrl}
                  alt="TripGo Scannable Master QR Pass"
                  className="h-32 w-32 rounded-lg"
                />
                <span className="mt-1.5 font-mono text-[10px] font-bold text-[#232620]">
                  PNR: {receipt.pnr}
                </span>
              </div>

              <div className="w-full flex-1 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Ticket PNR</span>
                  <span className="font-mono font-bold text-primary">
                    {receipt.carrierPnr ? `${receipt.carrierPnr} (${receipt.pnr})` : receipt.pnr}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Allocated Seat / Room</span>
                  <span className="font-semibold">{receipt.seatPreference || "Confirmed"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Base + Platform Charge</span>
                  <span className="font-mono">
                    {formatCurrency(receipt.baseAmount, receipt.currency)} +{" "}
                    {formatCurrency(receipt.platformFee, receipt.currency)}
                  </span>
                </div>
                {receipt.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>Offer Discount ({receipt.promoCode})</span>
                    <span className="font-mono font-bold">
                      -{formatCurrency(receipt.discountAmount, receipt.currency)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t pt-1.5">
                  <span className="font-bold">Total Paid</span>
                  <span className="font-mono text-sm font-extrabold text-primary">
                    {formatCurrency(receipt.amount, receipt.currency)}
                  </span>
                </div>
                {effectiveBudget > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span className="font-semibold">Remaining Trip Budget</span>
                    <span className="font-mono font-bold">
                      {formatCurrency(remainingAfterBooking, receipt.currency)}
                    </span>
                  </div>
                )}
                {receipt.utr && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">12-Digit UTR</span>
                    <span className="font-mono font-bold">{receipt.utr}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <a
                href={buildWhatsAppDispatchUrl(receipt.customerPhone, receipt, tripData)}
                target="_blank"
                rel="noreferrer"
              >
                <Button
                  type="button"
                  className="h-10 w-full gap-2 rounded-xl bg-emerald-600 text-xs text-white hover:bg-emerald-500"
                >
                  <MessageCircle className="h-4 w-4" /> Resend QR on WhatsApp
                </Button>
              </a>
              <a
                href={buildGmailDispatchUrl(receipt.customerEmail, receipt, tripData)}
                target="_blank"
                rel="noreferrer"
              >
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full gap-2 rounded-xl border-primary/40 text-xs text-primary hover:bg-primary/10"
                >
                  <Mail className="h-4 w-4" /> Send Ticket + QR on Gmail
                </Button>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleDownloadQrCard}
                className="h-9 gap-1.5 rounded-xl text-[11px]"
              >
                <Download className="h-3.5 w-3.5" /> QR Card PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyTicket}
                className="h-9 gap-1.5 rounded-xl text-[11px]"
              >
                {copiedSummary ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedSummary ? "Copied" : "Copy Ticket"}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => window.print()}
                className="h-9 gap-1.5 rounded-xl text-[11px]"
              >
                <Printer className="h-3.5 w-3.5" /> Print PDF
              </Button>
            </div>

            <Button onClick={() => handleClose(false)} variant="ghost" className="w-full rounded-xl">
              Done &amp; Close
            </Button>
          </div>
        )}

        {/* STAGE 2: IN-APP VERIFIED GATEWAY (ANTI-FAKE UTR + 3DS OTP) */}
        {stage === "gateway" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl border bg-muted/50 px-4 py-3 text-xs">
              <div>
                <p className="font-mono font-bold text-primary">
                  {activeOrderId} • {selectedSeat}
                </p>
                <p className="text-muted-foreground">
                  Total Payable:{" "}
                  <strong className="font-mono text-sm text-foreground">
                    {formatCurrency(finalPayable, currency)}
                  </strong>
                  {discountAmount > 0 && (
                    <span className="ml-2 text-emerald-500">
                      (Saved {formatCurrency(discountAmount, currency)})
                    </span>
                  )}
                </p>
              </div>
              <Badge variant="amber" className="gap-1.5 font-mono text-xs">
                <Clock className="h-3.5 w-3.5" /> {formatTimer(secondsLeft)}
              </Badge>
            </div>

            {method === "UPI" && (
              <div className="space-y-4 rounded-2xl border bg-card p-5">
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                  <div className="flex flex-col items-center rounded-2xl border bg-white p-2.5 shadow-sm">
                    <img
                      src={dynamicGatewayQrUrl}
                      alt="Order Locked Dynamic UPI QR"
                      className="h-40 w-40 rounded-lg"
                    />
                    <span className="mt-1 font-mono text-[10px] font-bold text-[#232620]">
                      Order {activeOrderId}
                    </span>
                  </div>
                  <div className="flex-1 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold">Scan &amp; Pay Inside TripGo</span>
                      <Badge variant="secondary">Order-Locked QR</Badge>
                    </div>
                    <p className="text-muted-foreground">
                      Scan with GPay, PhonePe, Paytm or FamPay to pay{" "}
                      <strong className="text-foreground">
                        {formatCurrency(finalPayable, currency)}
                      </strong>
                      . TripGo rejects dummy/repeated test UTR digits.
                    </p>
                    <a href={dynamicUpiUri} className="inline-block">
                      <Button type="button" size="sm" variant="outline" className="rounded-full text-xs">
                        Open UPI App ({formatCurrency(finalPayable, currency)})
                      </Button>
                    </a>
                    <div className="border-t pt-2.5">
                      <label className="mb-1 block font-semibold">
                        Enter Genuine 12-Digit NPCI Bank UTR After Payment *
                      </label>
                      <Input
                        value={utrInput}
                        maxLength={12}
                        onChange={(e) => setUtrInput(e.target.value.replace(/[^\d]/g, ""))}
                        placeholder="e.g., 428915036742"
                        className="h-10 rounded-xl font-mono text-sm"
                      />
                    </div>
                  </div>
                </div>
                {partnerQrUrl && (
                  <div className="mt-4 rounded-2xl border border-secondary/30 bg-secondary/5 p-4">
                    <div className="flex flex-col items-center gap-4 sm:flex-row">
                      <div className="flex flex-col items-center rounded-2xl border bg-white p-2 shadow-sm">
                        <img src={partnerQrUrl} alt="Partner Direct UPI QR" className="h-32 w-32 rounded-lg" />
                        <span className="mt-1 font-mono text-[9px] font-bold text-[#232620]">
                          Partner: {partnerUpiId}
                        </span>
                      </div>
                      <div className="flex-1 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-secondary">
                            Direct Partner Fare QR ({formatCurrency(baseFare, currency)})
                          </span>
                          <Badge variant="secondary">Goes Directly to Partner</Badge>
                        </div>
                        <p className="text-muted-foreground">
                          Pay remaining stay/ticket fare directly to <strong>{partnerUpiId}</strong>. TripGo receives ONLY the {formatCurrency(standardFee, currency)} platform fee above.
                        </p>
                        <a href={partnerUpiUri} className="inline-block">
                          <Button type="button" size="sm" variant="outline" className="rounded-full text-xs">
                            Open Partner UPI App ({formatCurrency(baseFare, currency)})
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {(method === "CARD" || method === "NETBANKING" || method === "WALLET") && (
              <div className="space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 text-xs">
                <span className="text-sm font-bold text-amber-600 dark:text-amber-300">
                  Live Payment Gateway Required for {method}
                </span>
                <p className="text-muted-foreground">
                  Connect Razorpay Route keys in Admin → Security for real card &amp; NetBanking OTPs. Use UPI QR (9391216414@fam) or Pay at Arrival Desk now.
                </p>
              </div>
            )}

            {method === "PAY_AT_PROPERTY" && (
              <div className="space-y-2 rounded-2xl border bg-card p-5 text-xs">
                <p className="text-sm font-bold text-secondary">Confirm Arrival Desk Hold</p>
                <p className="text-muted-foreground">
                  Your seat/room (<strong>{selectedSeat}</strong>) will be locked for{" "}
                  <strong>{arrivalSlot}</strong> under <strong>{customerPhone}</strong>.
                </p>
              </div>
            )}

            <div className="flex gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStage("select")}
                className="h-12 gap-1.5 rounded-2xl px-4"
              >
                <ArrowLeft className="h-4 w-4" /> Back
              </Button>
              <Button
                type="button"
                disabled={processing || secondsLeft <= 0}
                onClick={() => finalizeBooking(activeOrderId)}
                className="uiverse-glow-btn h-12 flex-1 gap-2 rounded-2xl text-sm font-semibold shadow-lg shadow-primary/25"
              >
                {processing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                {method === "UPI"
                  ? "Submit Genuine 12-Digit UTR for Bank Check"
                  : "Confirm Reservation & Send QR"}
              </Button>
            </div>
          </div>
        )}

        {/* STAGE 1: IN-APP SEAT/ROOM SELECTOR + REAL OFFER DISCOUNT + METHOD PICKER */}
        {stage === "select" && (
          <div className="space-y-4">
            {liveProviderHint && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                <span>{liveProviderHint}</span>
              </div>
            )}
            {/* Interactive Seat / Room Grid right inside TripGo */}
            <div className="space-y-2 rounded-2xl border bg-card p-4">
              <p className="text-xs font-bold text-foreground">
                1. Pick Your Exact Seat / Berth / Room Inside TripGo
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {seatChoices.map((choice) => {
                  const isPicked = selectedSeat === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => setSelectedSeat(choice)}
                      className={`rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                        isPicked
                          ? "border-primary bg-primary text-white shadow-sm"
                          : "bg-muted/40 hover:border-primary/50"
                      }`}
                    >
                      {choice}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clear Fee-Only vs Combined Split Mode Toggle (Answers exact settlement destination) */}
            <div className="space-y-2 rounded-2xl border bg-card p-3.5 text-xs">
              <p className="font-bold text-foreground">
                2. Choose Payment Mode (Platform Fee vs Carrier Fare)
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setCheckoutMode("fee_only")}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    checkoutMode === "fee_only"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "bg-muted/40 hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>TripGo Fee Only</span>
                    <span className="font-mono text-primary">
                      {formatCurrency(standardFee, currency)}
                    </span>
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Pay only {formatCurrency(standardFee, currency)} to 9391216414@fam now; pay{" "}
                    {formatCurrency(baseFare, currency)} directly to carrier/hotel.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCheckoutMode("full_split")}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    checkoutMode === "full_split"
                      ? "border-primary bg-primary/10 ring-1 ring-primary"
                      : "bg-muted/40 hover:border-primary/40"
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>Full Fare + Fee</span>
                    <Badge variant={connectors.razorpaySplitAccount ? "secondary" : "outline"} className="text-[9px]">
                      {connectors.razorpaySplitAccount ? "Auto Split" : "Full Collect"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Pay combined Fare + Fee ({formatCurrency(baseFare + standardFee, currency)}) with instant offer discount.
                  </p>
                </button>
              </div>
            </div>

            {/* Live Pricing Breakdown with Applied Offer Discount */}
            <div className="space-y-1.5 rounded-2xl border bg-muted/50 p-4">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>
                  {checkoutMode === "fee_only"
                    ? "Est. Fare Paid Directly to Hotel / Carrier"
                    : "Ticket / Stay Fare"}
                </span>
                <span className="font-mono">{formatCurrency(baseFare, currency)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>TripGo Platform Fee (→ 9391216414@fam)</span>
                <span className="font-mono">{formatCurrency(standardFee, currency)}</span>
              </div>
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Payable Subtotal Now</span>
                <span className={`font-mono ${discountAmount > 0 ? "line-through" : ""}`}>
                  {formatCurrency(subtotal, currency)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5" /> Offer Discount ({appliedCode})
                  </span>
                  <span className="font-mono">-{formatCurrency(discountAmount, currency)}</span>
                </div>
              )}
              <div className="flex items-center justify-between border-t pt-2">
                <span className="text-sm font-bold">
                  {checkoutMode === "fee_only" ? "Payable to TripGo Now (Fee)" : "Total Payable Now"}
                </span>
                <span className="font-mono text-2xl font-extrabold text-primary">
                  {formatCurrency(finalPayable, currency)}
                </span>
              </div>
              {effectiveBudget > 0 && (
                <div className="flex justify-between border-t pt-2 text-[11px]">
                  <span className="text-muted-foreground">Remaining Trip Budget After Spend</span>
                  <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(remainingAfterBooking, currency)}
                  </span>
                </div>
              )}
            </div>

            {/* Real Offer Switcher */}
            <div className="space-y-1.5">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground">
                <Tag className="h-3.5 w-3.5 text-primary" /> Claim &amp; Apply Real Booking Discount:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PROMO_OFFERS.map((offer) => {
                  const active = activeOffer?.code === offer.code;
                  return (
                    <button
                      key={offer.code}
                      type="button"
                      onClick={() => {
                        if (active) {
                          clearPromoOffer();
                          setActiveOffer(null);
                        } else {
                          const activated = activatePromoOffer(offer.code);
                          setActiveOffer(activated);
                          toast.success(`Offer ${offer.code} applied to total!`);
                        }
                      }}
                      className={`rounded-full border px-3 py-1 font-mono text-[11px] font-bold transition ${
                        active
                          ? "border-primary bg-primary text-white"
                          : "bg-background hover:border-primary/50"
                      }`}
                    >
                      {offer.code} • {offer.savingsText}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* One-Time Phone Number + Email */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-1 text-xs font-semibold">
                    <Phone className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp / Phone *
                  </label>
                  {user?.phone && !editingPhone && (
                    <button
                      type="button"
                      onClick={() => setEditingPhone(true)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                  )}
                </div>
                {user?.phone && !editingPhone ? (
                  <div className="flex h-10 items-center rounded-xl border bg-muted/40 px-3 font-mono text-xs font-semibold">
                    Saved: {customerPhone}
                  </div>
                ) : (
                  <Input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 9876543210 (saved once)"
                    className="rounded-xl"
                    required
                  />
                )}
              </div>

              <div className="space-y-1">
                <label className="flex items-center gap-1 text-xs font-semibold">
                  <Mail className="h-3.5 w-3.5 text-primary" /> Gmail / Email *
                </label>
                <Input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="you@gmail.com"
                  className="rounded-xl"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const active = method === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setMethod(pm.id)}
                    className={`flex flex-col items-start gap-1 rounded-2xl border p-3 text-left transition ${
                      active
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                        : "hover:border-primary/40"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? "text-primary" : "text-muted-foreground"}`}
                    />
                    <span className="text-xs font-bold">{pm.label}</span>
                    <span className="text-[10px] text-muted-foreground">{pm.desc}</span>
                  </button>
                );
              })}
            </div>

            {method === "CARD" && (
              <div className="space-y-2.5 rounded-2xl border bg-card p-4">
                <Input
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                  placeholder="Cardholder Full Name *"
                  className="rounded-xl text-sm"
                />
                <Input
                  value={cardNumber}
                  maxLength={19}
                  onChange={(e) =>
                    setCardNumber(
                      e.target.value
                        .replace(/\D/g, "")
                        .replace(/(.{4})/g, "$1 ")
                        .trim()
                    )
                  }
                  placeholder="16-Digit Card Number *"
                  className="rounded-xl font-mono"
                />
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    value={cardExpiry}
                    maxLength={5}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    placeholder="MM/YY *"
                    className="rounded-xl font-mono"
                  />
                  <Input
                    value={cardCvv}
                    maxLength={4}
                    onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ""))}
                    placeholder="CVV *"
                    type="password"
                    className="rounded-xl font-mono"
                  />
                </div>
              </div>
            )}

            {method === "NETBANKING" && (
              <div className="space-y-2 rounded-2xl border bg-card p-4">
                <label className="block text-xs font-semibold text-muted-foreground">
                  Select Partner Bank
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="h-10 w-full rounded-xl border bg-background px-3 text-sm font-medium"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                  <option>Bank of Baroda</option>
                </select>
              </div>
            )}

            {method === "WALLET" && (
              <div className="space-y-2.5 rounded-2xl border bg-card p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold">
                  <Wallet className="h-4 w-4 text-primary" /> Choose Digital Wallet
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {WALLETS.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWalletApp(w)}
                      className={`rounded-xl border px-3 py-2 text-left font-medium transition ${
                        walletApp === w
                          ? "border-primary bg-primary/10 text-primary"
                          : "hover:border-primary/40"
                      }`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {method === "PAY_AT_PROPERTY" && (
              <div className="space-y-2.5 rounded-2xl border bg-card p-4 text-xs">
                <div className="flex items-center gap-2 font-semibold text-secondary">
                  <Building className="h-4 w-4" /> Reserve Seat/Room &amp; Pay on Arrival
                </div>
                <select
                  value={arrivalSlot}
                  onChange={(e) => setArrivalSlot(e.target.value)}
                  className="h-10 w-full rounded-xl border bg-background px-3 text-xs font-medium"
                >
                  <option>Morning (9:00 AM - 12:00 PM)</option>
                  <option>Afternoon (12:00 PM - 4:00 PM)</option>
                  <option>Evening (4:00 PM - 8:00 PM)</option>
                  <option>Late Check-In (After 8:00 PM)</option>
                </select>
              </div>
            )}

            <Button
              type="button"
              onClick={handleProceedToGateway}
              className="uiverse-glow-btn h-12 w-full gap-2 rounded-2xl text-sm font-semibold shadow-lg shadow-primary/25"
            >
              <Lock className="h-4 w-4" />
              {method === "UPI"
                ? `Generate UPI QR & Pay ${formatCurrency(finalPayable, currency)} →`
                : `Proceed to Pay ${formatCurrency(finalPayable, currency)} →`}
            </Button>

            {connectors.razorpayRoute && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleRazorpayCheckout}
                className="h-11 w-full gap-2 rounded-2xl text-xs font-bold"
              >
                <CreditCard className="h-4 w-4" />
                Pay with Razorpay Route Split ({formatCurrency(finalPayable, currency)})
              </Button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
