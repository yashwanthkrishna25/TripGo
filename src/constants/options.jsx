import {
  User,
  Users,
  Heart,
  Briefcase,
  Backpack,
  Wallet,
  Gem,
  Crown,
  Landmark,
  Utensils,
  Mountain,
  Palmtree,
  ShoppingBag,
  Sparkles,
  Camera,
  Music,
  Gauge,
  Coffee,
  Zap,
} from "lucide-react";

export const CURRENCIES = [
  { code: "USD", symbol: "$", label: "USD ($)", defaultBudget: 1500, step: 100 },
  { code: "INR", symbol: "₹", label: "INR (₹)", defaultBudget: 60000, step: 2500 },
  { code: "EUR", symbol: "€", label: "EUR (€)", defaultBudget: 1400, step: 100 },
  { code: "GBP", symbol: "£", label: "GBP (£)", defaultBudget: 1200, step: 100 },
  { code: "JPY", symbol: "¥", label: "JPY (¥)", defaultBudget: 200000, step: 10000 },
];

export const SelectTravelersList = [
  {
    id: "solo",
    title: "Solo Explorer",
    desc: "Flexible pace tailored for one traveler",
    icon: User,
    people: "1 Person",
    count: 1,
  },
  {
    id: "couple",
    title: "Couple",
    desc: "Romantic stays & scenic dining for two",
    icon: Heart,
    people: "2 People",
    count: 2,
  },
  {
    id: "family",
    title: "Family",
    desc: "Kid-friendly sights & spacious accommodations",
    icon: Users,
    people: "3 to 5 People",
    count: 4,
  },
  {
    id: "friends",
    title: "Friends Group",
    desc: "Vibrant neighborhoods, culture & adventures",
    icon: Sparkles,
    people: "4 to 6 People",
    count: 5,
  },
  {
    id: "business",
    title: "Bleisure / Work",
    desc: "Fast Wi-Fi hotels & efficient city routing",
    icon: Briefcase,
    people: "1 to 2 People",
    count: 1,
  },
];

export const SelectBudgetOptions = [
  {
    id: "budget",
    title: "Smart Economy",
    desc: "Hostels, boutique stays, street food & transit",
    icon: Backpack,
    multiplier: 0.55,
  },
  {
    id: "moderate",
    title: "Balanced Comfort",
    desc: "Rated 3-4 star hotels, great cafés & top sights",
    icon: Wallet,
    multiplier: 1.0,
  },
  {
    id: "luxury",
    title: "Premium Luxury",
    desc: "5-star resorts, fine dining & private transfers",
    icon: Gem,
    multiplier: 1.85,
  },
  {
    id: "ultra",
    title: "Ultra Bespoke",
    desc: "Iconic suites, Michelin dining & VIP access",
    icon: Crown,
    multiplier: 3.0,
  },
];

export const TRAVEL_PACES = [
  { id: "relaxed", title: "Relaxed", desc: "2-3 unhurried stops per day", icon: Coffee },
  { id: "balanced", title: "Balanced", desc: "3-4 curated highlights per day", icon: Gauge },
  { id: "packed", title: "Explorer", desc: "Maximized dawn-to-dusk discovery", icon: Zap },
];

export const TRAVEL_INTERESTS = [
  { id: "culture", label: "Culture & Heritage", icon: Landmark },
  { id: "food", label: "Food & Local Dining", icon: Utensils },
  { id: "adventure", label: "Outdoor & Adventure", icon: Mountain },
  { id: "relaxation", label: "Beaches & Wellness", icon: Palmtree },
  { id: "photography", label: "Scenic & Photography", icon: Camera },
  { id: "shopping", label: "Markets & Shopping", icon: ShoppingBag },
  { id: "nightlife", label: "Nightlife & Music", icon: Music },
];

export const DIETARY_OPTIONS = [
  "Any / Local Cuisine",
  "Vegetarian",
  "Vegan",
  "Halal",
  "Gluten-Free",
  "Seafood & Coastal",
];
