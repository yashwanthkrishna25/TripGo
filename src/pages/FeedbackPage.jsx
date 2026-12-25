import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Globe,
  MapPin,
  MessageSquareHeart,
  Send,
  Share2,
  Sparkles,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import {
  FEEDBACK_CATEGORIES,
  fetchCustomerFeedback,
  setPageSeo,
  submitCustomerFeedback,
} from "@/services/feedbackService";

const RATING_LABELS = {
  1: "Needs Major Work",
  2: "Below Expectations",
  3: "Good, Can Improve",
  4: "Great Experience",
  5: "Loved It — 5 Stars!",
};

const FEEDBACK_PUBLIC_URL = "https://trip-go-chi.vercel.app/feedback";

export default function FeedbackPage() {
  const { user } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({
    averageRating: 0,
    totalReviews: 0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
  });
  const [loadingList, setLoadingList] = useState(true);
  const [filterCategory, setFilterCategory] = useState("All");

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [name, setName] = useState(user?.name || "");
  const [city, setCity] = useState("");
  const [testedCity, setTestedCity] = useState("");
  const [category, setCategory] = useState("Overall Experience");
  const [comment, setComment] = useState("");
  const [allowFeature, setAllowFeature] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setPageSeo({
      title: "Customer Reviews & 5-Star Ratings | TripGo",
      description:
        "Read real traveler reviews or rate your TripGo AI trip planning & booking experience in 15 seconds.",
      path: "/feedback",
    });
    fetchCustomerFeedback()
      .then((res) => {
        setReviews(res.reviews || []);
        setSummary(res.summary || summary);
      })
      .finally(() => setLoadingList(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (user?.name && !name) {
      setName(user.name);
    }
  }, [user, name]);

  const filteredReviews = useMemo(() => {
    if (filterCategory === "All") return reviews;
    if (filterCategory === "5 Stars") return reviews.filter((r) => Number(r.rating) === 5);
    return reviews.filter((r) => r.category === filterCategory);
  }, [reviews, filterCategory]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const sourceParam = new URLSearchParams(window.location.search).get("src") || "direct";
      const res = await submitCustomerFeedback({
        rating,
        name,
        city,
        testedCity,
        category,
        comment,
        allowFeature,
        source: sourceParam,
        user,
      });
      setReviews((prev) => [res.review, ...prev.filter((p) => p.id !== res.review.id)]);
      const fresh = await fetchCustomerFeedback();
      setReviews(fresh.reviews);
      setSummary(fresh.summary);
      setComment("");
      setTestedCity("");
      toast.success("Thank you! Your rating & feedback are now live on TripGo.");
    } catch (err) {
      toast.error(err?.message || "Could not submit review right now.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(FEEDBACK_PUBLIC_URL);
      toast.success("Copied TripGo Feedback link for LinkedIn, Instagram & WhatsApp!");
    } catch {
      toast.info(`Share link: ${FEEDBACK_PUBLIC_URL}`);
    }
  };

  const handleShareWhatsApp = () => {
    const text = `Please rate my new AI Travel App TripGo. (takes 15 seconds):\n${FEEDBACK_PUBLIC_URL}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const activeStars = hoverRating || rating;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-[#232620] p-6 text-[#F4EFEA] shadow-xl sm:p-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <Badge className="mb-3 gap-1.5 bg-[#F25C6E] text-white">
              <Sparkles className="h-3.5 w-3.5" /> Public Customer Ratings &amp; Feedback
            </Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              Rate Your TripGo Experience
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#F4EFEA]/80">
              Visited from LinkedIn, Instagram, Facebook, or WhatsApp? Drop your 1–5 star rating
              and honest critique below — no account sign-in required.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={handleCopyShareLink}
                className="gap-2 rounded-full border-white/25 bg-white/10 text-xs text-white hover:bg-white/20"
              >
                <Copy className="h-3.5 w-3.5" /> Copy Feedback URL
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={handleShareWhatsApp}
                className="gap-2 rounded-full border-emerald-400/40 bg-emerald-500/15 text-xs text-emerald-200 hover:bg-emerald-500/25"
              >
                <Share2 className="h-3.5 w-3.5" /> Ask Friends on WhatsApp
              </Button>
            </div>
          </div>

          {/* Live Rating Scoreboard */}
          <Card className="w-full max-w-sm border-white/15 bg-white/10 p-5 text-white backdrop-blur-md">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-white/70">
                  Live Community Score
                </p>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-extrabold">
                    {summary.totalReviews > 0 ? summary.averageRating.toFixed(1) : "—"}
                  </span>
                  <span className="text-xs text-white/70">/ 5.0</span>
                </div>
                <p className="mt-1 text-xs text-white/75">
                  {summary.totalReviews}{" "}
                  {summary.totalReviews === 1 ? "verified review" : "verified reviews"}
                </p>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={`h-5 w-5 ${
                      n <= Math.round(summary.averageRating)
                        ? "fill-amber-400 text-amber-400"
                        : "text-white/25"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-1.5">
              {[5, 4, 3, 2, 1].map((star) => {
                const count = summary.distribution?.[star] || 0;
                const pct = summary.totalReviews
                  ? Math.round((count / summary.totalReviews) * 100)
                  : 0;
                return (
                  <div key={star} className="flex items-center gap-2 text-[11px]">
                    <span className="w-6 font-mono font-bold text-white/80">{star}★</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
                      <div
                        className="h-full rounded-full bg-amber-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-7 text-right font-mono text-white/70">{count}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>

      {/* Form + Reviews Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.05fr_1.35fr]">
        {/* Submit Feedback Card */}
        <Card className="h-fit p-6 shadow-md">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <MessageSquareHeart className="h-5 w-5 text-primary" /> Leave Your Rating
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Takes 15 seconds. Verified reviews also power TripGo’s Google Search schema rating.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {/* Star Picker */}
            <div className="rounded-2xl border bg-muted/40 p-4 text-center">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    aria-label={`Rate ${star} stars`}
                    className="rounded-xl p-1.5 transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star
                      className={`h-8 w-8 transition-colors ${
                        star <= activeStars
                          ? "fill-amber-400 text-amber-400"
                          : "text-muted-foreground/35"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs font-bold text-primary">
                {RATING_LABELS[activeStars]}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold">Your Name *</label>
                <Input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  maxLength={80}
                  className="rounded-xl"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Your City / Country</label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Hyderabad, India"
                  maxLength={80}
                  className="rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Which feature are you rating?
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FEEDBACK_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                      category === cat
                        ? "border-primary bg-primary text-white"
                        : "bg-card text-muted-foreground hover:border-primary/40"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold">
                Destination you tested in TripGo (optional)
              </label>
              <Input
                value={testedCity}
                onChange={(e) => setTestedCity(e.target.value)}
                placeholder="e.g. Kyoto, Goa, Kerala, Paris"
                maxLength={80}
                className="rounded-xl"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold">Your Honest Review *</label>
                <span className="text-[10px] text-muted-foreground">{comment.length}/600</span>
              </div>
              <textarea
                required
                rows={4}
                maxLength={600}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Tell us what you loved and what one thing we should improve next..."
                className="w-full rounded-2xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none ring-offset-background focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input
                type="checkbox"
                checked={allowFeature}
                onChange={(e) => setAllowFeature(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-primary"
              />
              Allow TripGo &amp; YK STUDIO to feature my feedback publicly
            </label>

            <Button
              type="submit"
              disabled={submitting}
              className="uiverse-glow-btn h-11 w-full gap-2 rounded-2xl text-sm font-bold"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Publishing Review..." : "Submit 5-Star Feedback"}
            </Button>
          </form>
        </Card>

        {/* Live Reviews List */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold">
              Recent Customer Feedback ({filteredReviews.length})
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {["All", "5 Stars", ...FEEDBACK_CATEGORIES.slice(0, 3)].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setFilterCategory(chip)}
                  className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                    filterCategory === chip
                      ? "border-secondary bg-secondary text-white"
                      : "bg-card text-muted-foreground hover:bg-muted"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {loadingList ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Loading verified reviews...
            </Card>
          ) : filteredReviews.length === 0 ? (
            <Card className="border-dashed p-10 text-center">
              <Globe className="mx-auto h-8 w-8 text-primary/60" />
              <p className="mt-3 font-display text-base font-bold">No reviews in this filter yet</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Be the first traveler to share your rating using the form on the left!
              </p>
            </Card>
          ) : (
            <div className="space-y-3">
              {filteredReviews.map((rev) => (
                <Card key={rev.id} className="p-5 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15 text-xs font-extrabold text-primary">
                        {rev.name?.slice(0, 2).toUpperCase() || "TG"}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-bold">{rev.name}</span>
                          {rev.verified && (
                            <CheckCircle2
                              className="h-3.5 w-3.5 text-emerald-500"
                              title="Signed-in verified user"
                            />
                          )}
                        </div>
                        <p className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                          {rev.city && (
                            <span className="inline-flex items-center gap-0.5">
                              <MapPin className="h-3 w-3" /> {rev.city}
                            </span>
                          )}
                          {rev.testedCity && <span>• Tested: {rev.testedCity}</span>}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className={`h-4 w-4 ${
                              n <= Number(rev.rating)
                                ? "fill-amber-400 text-amber-400"
                                : "text-muted-foreground/30"
                            }`}
                          />
                        ))}
                      </div>
                      <Badge variant="secondary" className="text-[10px]">
                        {rev.category || "Overall Experience"}
                      </Badge>
                    </div>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-foreground">{rev.comment}</p>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
