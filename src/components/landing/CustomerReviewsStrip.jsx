import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, MapPin, MessageSquareQuote, Sparkles, Star } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchCustomerFeedback } from "@/services/feedbackService";

function StarRow({ count = 5, size = "h-4 w-4" }) {
  return (
    <div className="inline-flex items-center gap-0.5" aria-label={`${count} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${size} ${
            n <= count
              ? "fill-amber-400 text-amber-400"
              : "fill-transparent text-muted-foreground/35"
          }`}
        />
      ))}
    </div>
  );
}

export function CustomerReviewsStrip() {
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetchCustomerFeedback()
      .then((res) => {
        if (!active) return;
        const featured = (res.reviews || []).filter((r) => r.allowFeature !== false);
        setReviews(featured.slice(0, 3));
        setSummary(res.summary || { averageRating: 0, totalReviews: 0 });
      })
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto my-14 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge className="mb-2 gap-1.5 bg-amber-500/15 text-amber-700 dark:text-amber-300">
            <Sparkles className="h-3.5 w-3.5" /> Real Traveler Ratings &amp; Reviews
          </Badge>
          <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
            Trusted Feedback From Real Users
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tried planning or booking with TripGo? Share your 5-star review in 15 seconds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {summary.totalReviews > 0 && (
            <div className="flex items-center gap-2 rounded-2xl border bg-card px-4 py-2 shadow-sm">
              <span className="font-display text-xl font-extrabold text-foreground">
                {summary.averageRating}
              </span>
              <StarRow count={Math.round(summary.averageRating)} />
              <span className="text-xs font-semibold text-muted-foreground">
                ({summary.totalReviews} {summary.totalReviews === 1 ? "review" : "reviews"})
              </span>
            </div>
          )}
          <Button
            onClick={() => navigate("/feedback")}
            className="uiverse-glow-btn gap-2 rounded-full px-6"
          >
            <Star className="h-4 w-4 fill-current" /> Rate TripGo <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {!loaded ? null : reviews.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {reviews.map((rev) => (
            <Card key={rev.id} className="flex flex-col justify-between p-5 shadow-sm transition hover:shadow-md">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <StarRow count={rev.rating} />
                  <Badge variant="secondary" className="text-[10px]">
                    {rev.category || "Overall Experience"}
                  </Badge>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-foreground">
                  “{rev.comment}”
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5 font-semibold text-foreground">
                  <span>{rev.name}</span>
                  {rev.verified && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                </div>
                {(rev.testedCity || rev.city) && (
                  <span className="inline-flex items-center gap-1 truncate">
                    <MapPin className="h-3 w-3 text-primary" /> {rev.testedCity || rev.city}
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="mt-6 flex flex-col items-center justify-between gap-4 border-dashed bg-card/60 p-6 text-center sm:flex-row sm:text-left">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <MessageSquareQuote className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold">
                Be the First to Rate TripGo Live
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Your honest rating helps travelers discover TripGo and directly shapes our next release.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => navigate("/feedback")}
            className="shrink-0 gap-2 rounded-full"
          >
            Write a 5-Star Review <ArrowRight className="h-4 w-4" />
          </Button>
        </Card>
      )}
    </section>
  );
}
