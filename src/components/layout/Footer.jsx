import { Link } from "react-router-dom";
import { Compass, HeartHandshake, MapPin, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="no-print border-t bg-card/70">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2.5">
              <img src="/logo.svg" alt="TripGo Logo" className="h-10 w-10 rounded-xl shadow-sm" />
              <div>
                <span className="font-display text-xl font-extrabold">
                  TripGo<span className="text-primary">.</span>
                </span>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
                  Travel Companion
                </p>
              </div>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              End-to-end AI travel companion comparing flights, trains, buses, cars &amp; bikes,
              curating verified stays, famous foods, and real-time multi-method bookings.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <Link to="/" className="hover:text-primary transition-colors">
                  Destinations &amp; Transit
                </Link>
              </li>
              <li>
                <Link to="/create-trip" className="hover:text-primary transition-colors">
                  AI Trip Builder
                </Link>
              </li>
              <li>
                <Link to="/ai-concierge" className="hover:text-primary transition-colors">
                  TripGo Genius Vision AI
                </Link>
              </li>
              <li>
                <Link to="/my-trips" className="hover:text-primary transition-colors">
                  Trips &amp; Bookings
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-primary transition-colors">
                  Customer Reviews &amp; Ratings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground">Powered By</h4>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-primary" /> Multi-Provider AI &amp; Vision
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-secondary" /> Google Maps &amp; Leaflet
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-primary" /> YouPI PG &amp; Firebase Auth
              </li>
              <li className="flex items-center gap-2">
                <HeartHandshake className="h-4 w-4 text-secondary" /> WhatsApp &amp; Gmail Alerts
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} TripGo. Travel Companion. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/privacy-policy" className="hover:text-primary transition-colors">
              Privacy &amp; Encryption
            </Link>
            <Link to="/terms" className="hover:text-primary transition-colors">
              Terms &amp; Conditions
            </Link>
            <Link to="/pricing-policy" className="hover:text-primary transition-colors">
              Fee &amp; Refund Policy
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
