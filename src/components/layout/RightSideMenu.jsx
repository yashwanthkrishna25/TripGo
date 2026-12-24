import { useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  Building2,
  Compass,
  CreditCard,
  FolderHeart,
  LogOut,
  MessageSquareText,
  Moon,
  Plus,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Star,
  Sun,
  Tag,
  TicketCheck,
  User,
  Users,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export function RightSideMenu({ open = false, onClose, embedded = false, onOpenChat }) {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();

  if (!embedded && !open) return null;

  const go = (path) => {
    onClose?.();
    navigate(path);
  };

  const handleLogout = async () => {
    await logout();
    onClose?.();
    toast.success("Signed out cleanly");
    navigate("/");
  };

  const isAdmin = user?.role === "admin";

  const customerItems = [
    { icon: Compass, label: "Home & Famous Picks", desc: "Destinations, food & hotels", path: "/" },
    { icon: Tag, label: "Live Travel Offers", desc: "Instant ₹200–₹500 discounts", path: "/#offers" },
    { icon: Plus, label: "Plan New AI Trip", desc: "End-to-end budget & transit", path: "/create-trip" },
    { icon: FolderHeart, label: "Saved AI Trips", desc: "Your planned itineraries", path: "/my-trips?tab=trips" },
    { icon: TicketCheck, label: "Tickets & QR Passes", desc: "Bookings, PNRs & receipts", path: "/my-trips?tab=bookings" },
    { icon: Bot, label: "TripGo Genius Studio", desc: "Upload food, hotel or antique photo", path: "/ai-concierge" },
    { icon: Star, label: "Rate & Review TripGo", desc: "5-star customer feedback", path: "/feedback" },
    {
      icon: MessageSquareText,
      label: "Quick AI Chat",
      desc: "Instant popup assistant",
      action: () => {
        onClose?.();
        onOpenChat?.();
      },
    },
    { icon: Settings, label: "Profile & Device Photo", desc: "Upload photo, phone & currency", path: "/settings" },
    { icon: ShieldCheck, label: "Pricing & Security Policy", desc: "Privacy, fees & terms", path: "/pricing-policy" },
  ];

  const adminItems = [
    { icon: BarChart3, label: "Admin Overview & Graphs", desc: "Live KPIs & dynamic charts", path: "/admin?tab=overview" },
    { icon: CreditCard, label: "Real-Time Bookings", desc: "Payments & reconciliation", path: "/admin?tab=bookings" },
    { icon: Building2, label: "Manage Hotels & Photos", desc: "Upload device images & publish", path: "/admin?tab=hotels" },
    { icon: Compass, label: "Customer AI Trips", desc: "Inspect all generated trips", path: "/admin?tab=trips" },
    { icon: Star, label: "Customer Reviews", desc: "Ratings & social feedback", path: "/admin?tab=reviews" },
    { icon: Users, label: "Users & Roles", desc: "Manage customer accounts", path: "/admin?tab=users" },
    { icon: ShieldAlert, label: "20-Point Security Audit", desc: "Checklist & system health", path: "/admin?tab=security" },
    { icon: Settings, label: "Admin Settings", desc: "Profile photo & preferences", path: "/settings" },
  ];

  const menuItems = isAdmin ? adminItems : customerItems;

  const content = (
    <div className="flex h-full flex-col bg-card text-card-foreground">
      <div className="flex items-center justify-between border-b p-4">
        <div className="flex min-w-0 items-center gap-3">
          {user?.picture ? (
            <img
              src={user.picture}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-10 w-10 shrink-0 rounded-full border-2 border-primary/40 object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
              <User className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold">
              {user?.name || "Traveler"}
            </p>
            <Badge variant={isAdmin ? "default" : "secondary"} className="mt-0.5 text-[10px]">
              {isAdmin ? (
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3 w-3" /> ADMIN ACCESS
                </span>
              ) : (
                "CUSTOMER"
              )}
            </Badge>
          </div>
        </div>

        {!embedded && (
          <Button type="button" size="icon" variant="ghost" onClick={onClose} className="rounded-full">
            <X className="h-5 w-5" />
          </Button>
        )}
      </div>

      <div className="no-scrollbar flex-1 space-y-1 overflow-y-auto p-3">
        <p className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          {isAdmin ? "Admin Control Panel" : "Customer Workspace"}
        </p>
        {menuItems.map((item) => {
          const Icon = item.icon;
          const active =
            item.path &&
            (location.pathname + location.search + location.hash === item.path ||
              location.pathname + location.search === item.path ||
              (item.path === "/" && location.pathname === "/" && !location.hash));
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => (item.action ? item.action() : go(item.path))}
              className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${
                active
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-transparent hover:border-border hover:bg-muted/70"
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                  active ? "bg-primary text-white" : "bg-muted text-foreground"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold">{item.label}</p>
                <p className="truncate text-[10px] text-muted-foreground">{item.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="space-y-2 border-t p-3">
        <div className="flex items-center justify-between rounded-xl border bg-muted/40 px-3 py-2">
          <span className="text-xs font-semibold">Theme</span>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="h-7 gap-1.5 rounded-full text-xs"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" /> Light
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" /> Dark
              </>
            )}
          </Button>
        </div>

        {user ? (
          <Button
            type="button"
            variant="destructive"
            onClick={handleLogout}
            className="w-full gap-2 rounded-xl text-xs"
          >
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        ) : (
          <Button type="button" onClick={() => go("/auth")} className="w-full rounded-xl text-xs">
            Sign In / Create Account
          </Button>
        )}
      </div>
    </div>
  );

  if (embedded) return content;

  return (
    <div className="no-print fixed inset-0 z-50 flex justify-start bg-black/55 backdrop-blur-sm lg:hidden">
      <div className="h-full w-full max-w-xs border-r shadow-2xl animate-in slide-in-from-left duration-200">
        {content}
      </div>
    </div>
  );
}
