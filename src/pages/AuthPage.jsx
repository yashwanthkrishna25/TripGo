import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import {
  ArrowRight,
  Hotel,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
  UtensilsCrossed,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Aurora } from "@/components/reactbits/Aurora";
import { useAuth } from "@/context/AuthContext";

const AUTH_SLIDES = [
  {
    id: "loc-santorini",
    category: "Famous Location",
    icon: MapPin,
    title: "Santorini Cliffside Caldera, Greece",
    headline: "Walk Sun-Drenched Villages Crafted to Your Exact Budget.",
    image:
      "https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=2400&q=85",
  },
  {
    id: "food-biryani",
    category: "Famous Food",
    icon: UtensilsCrossed,
    title: "Hyderabadi Dum Biryani & Heritage Streets",
    headline: "Discover Authentic Dishes, Real Prices & Top Local Kitchens.",
    image:
      "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=2400&q=85",
  },
  {
    id: "hotel-goa",
    category: "Famous Hotel",
    icon: Hotel,
    title: "Taj Fort Aguada Luxury Resort, Goa",
    headline: "Book Verified Heritage Stays & Scenic Resorts Inside TripGo.",
    image:
      "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=2400&q=85",
  },
  {
    id: "loc-kyoto",
    category: "Famous Location",
    icon: MapPin,
    title: "Kyoto Historic Temples & Bamboo Trails",
    headline: "Compare Trains, Flights, Buses, Cars & Bikes Side-by-Side.",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=2400&q=85",
  },
  {
    id: "food-dosa",
    category: "Famous Food",
    icon: UtensilsCrossed,
    title: "South Indian Crispy Masala Dosa & Thalis",
    headline: "Snap Any Dish Photo — AI Identifies Recipes & Nearby Spots.",
    image:
      "https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=2400&q=85",
  },
  {
    id: "hotel-delhi",
    category: "Famous Hotel",
    icon: Hotel,
    title: "The Imperial Boutique Suites, New Delhi",
    headline: "Instant QR E-Tickets Sent Directly to WhatsApp & Gmail.",
    image:
      "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=2400&q=85",
  },
];

export default function AuthPage() {
  const [mode, setMode] = useState("signin"); // signin | signup | reset
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % AUTH_SLIDES.length);
    }, 3800);
    return () => clearInterval(timer);
  }, []);

  const {
    user,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signInAsAdmin,
    resetPassword,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectFallback = location.state?.from;

  useEffect(() => {
    if (user) {
      navigate(user.role === "admin" ? "/admin" : "/", { replace: true });
    }
  }, [user, navigate]);

  const routeByRole = (loggedInUser) => {
    if (redirectFallback) {
      navigate(redirectFallback, { replace: true });
      return;
    }
    if (loggedInUser?.role === "admin") {
      navigate("/admin", { replace: true });
    } else {
      navigate("/", { replace: true });
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    try {
      const signedUser = await signInWithGoogle();
      toast.success(`Welcome to TripGo, ${signedUser.name}!`);
      routeByRole(signedUser);
    } catch (err) {
      toast.error(err?.message || "Google sign-in failed");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "reset") {
        await resetPassword(email.trim());
        toast.success("Password reset link sent to your email!");
        setMode("signin");
        return;
      }

      if (mode === "signup") {
        if (password.length < 6) {
          toast.error("Password must be at least 6 characters");
          setBusy(false);
          return;
        }
        const created = await signUpWithEmail({
          name,
          phone,
          email: email.trim(),
          password,
        });
        toast.success("Customer account created!");
        routeByRole(created);
        return;
      }

      // Direct Admin detection on the unified Sign In form (Yash / Yash@1234)
      if (email.trim() === "Yash") {
        const adminUser = await signInAsAdmin({ username: email.trim(), password });
        toast.success("Admin access granted — Welcome Yash");
        routeByRole(adminUser);
        return;
      }

      const signed = await signInWithEmail({ email: email.trim(), password });
      toast.success(`Welcome back, ${signed.name}!`);
      routeByRole(signed);
    } catch (err) {
      toast.error(err?.message?.replace("Firebase: ", "") || "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-4rem)] items-center justify-center overflow-hidden px-4 py-10">
      <Aurora />

      <div className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-3xl border bg-card/95 shadow-2xl backdrop-blur-xl md:grid-cols-2">
        {/* Left Auto-Sliding 4K Luxury Showcase: Famous Locations, Foods & Hotels */}
        <div className="relative hidden min-h-[580px] flex-col justify-between overflow-hidden p-8 text-white md:flex">
          {AUTH_SLIDES.map((s, idx) => (
            <img
              key={s.id}
              src={s.image}
              alt={s.title}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-1000 ${
                idx === slideIdx ? "opacity-100 scale-100" : "opacity-0 scale-105"
              }`}
            />
          ))}
          <div className="absolute inset-0 bg-gradient-to-t from-moss-950/95 via-moss-950/45 to-moss-950/35" />

          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/logo.svg" alt="TripGo" className="h-11 w-11 rounded-xl shadow-lg" />
              <div>
                <p className="font-display text-xl font-extrabold">
                  TripGo<span className="text-primary">.</span>
                </p>
                <p className="text-[10px] uppercase tracking-[0.2em] text-slate-300">
                  Travel Companion
                </p>
              </div>
            </div>
            <span className="rounded-full bg-black/45 px-3 py-1 text-[11px] font-semibold backdrop-blur-md">
              {AUTH_SLIDES[slideIdx].category}
            </span>
          </div>

          <div className="relative z-10 space-y-4">
            {(() => {
              const ActiveSlide = AUTH_SLIDES[slideIdx];
              const SlideIcon = ActiveSlide.icon;
              return (
                <>
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/15 px-3.5 py-1 text-xs font-semibold backdrop-blur-md">
                    <SlideIcon className="h-3.5 w-3.5 text-primary" />
                    {ActiveSlide.title}
                  </span>
                  <h2 className="font-serif text-3xl font-bold leading-tight lg:text-4xl">
                    {ActiveSlide.headline}
                  </h2>
                </>
              );
            })()}
            <p className="text-sm text-slate-200/90">
              Sign in as a <strong>Customer</strong> to plan budgets, book seats &amp; hotels
              inside TripGo, and receive Master QR passes on WhatsApp &amp; Gmail — or sign in as{" "}
              <strong>Admin</strong> for live analytics.
            </p>
            <div className="flex items-center gap-1.5 pt-1">
              {AUTH_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Auth slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? "w-6 bg-primary" : "w-1.5 bg-white/40 hover:bg-white/70"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          <div className="mb-6 flex flex-wrap gap-1.5 rounded-2xl border bg-muted/60 p-1">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                mode === "signin"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`flex-1 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                mode === "signup"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              New Customer Sign Up
            </button>
          </div>

          <div className="mb-5">
            <h1 className="font-display text-2xl font-extrabold text-foreground">
              {mode === "signup"
                ? "Create Customer Account"
                : mode === "reset"
                ? "Reset Password"
                : "Sign In to TripGo."}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              {mode === "signup"
                ? "Unlock AI end-to-end trip planning, photo analysis, and instant bookings."
                : mode === "reset"
                ? "Receive a Firebase password reset link."
                : "Sign in with Google, Customer email, or Admin credentials."}
            </p>
          </div>

          {(mode === "signin" || mode === "signup") && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={handleGoogle}
                className="h-11 w-full gap-3 rounded-xl font-semibold hover:bg-muted"
              >
                <FcGoogle className="h-5 w-5" />
                Continue with Google
              </Button>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-border" />
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  or email
                </span>
                <div className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === "signup" && (
              <>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Alex Rivera"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="h-11 rounded-xl pl-10"
                      required
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold">
                    WhatsApp / Phone Number (saved once for ticket alerts)
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-secondary" />
                    <Input
                      placeholder="+91 98765 43210"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="h-11 rounded-xl pl-10"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">
                {mode === "signin" ? "Email or Username" : "Email Address"}
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  type={mode === "signin" ? "text" : "email"}
                  placeholder={mode === "signin" ? "you@example.com or Admin username" : "you@example.com"}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-11 rounded-xl pl-10"
                  required
                />
              </div>
            </div>

            {mode !== "reset" && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold">Password</label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => setMode("reset")}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 rounded-xl pl-10"
                    required
                  />
                </div>
              </div>
            )}

            <Button
              type="submit"
              disabled={busy}
              className="uiverse-glow-btn h-11 w-full gap-2 rounded-xl text-sm font-semibold shadow-md shadow-primary/20"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : mode === "reset" ? (
                <>
                  <KeyRound className="h-4 w-4" /> Send Reset Link
                </>
              ) : (
                <>
                  {mode === "signup" ? "Create Customer Account" : "Sign In"}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
