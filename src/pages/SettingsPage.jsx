import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  CheckCircle2,
  Coins,
  Phone,
  Save,
  ShieldCheck,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CURRENCIES } from "@/constants/options";
import { useAuth } from "@/context/AuthContext";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

function compressImageToAvatar(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        const minDim = Math.min(img.width, img.height);
        const sx = (img.width - minDim) / 2;
        const sy = (img.height - minDim) / 2;
        ctx.drawImage(img, sx, sy, minDim, minDim, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export default function SettingsPage() {
  const { user, loading, updateUserSettings } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [preferredCurrency, setPreferredCurrency] = useState(
    user?.preferredCurrency || "INR"
  );
  const [avatarPreview, setAvatarPreview] = useState(user?.picture || "");
  const [saving, setSaving] = useState(false);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-3xl font-extrabold">Sign In Required</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Please sign in to upload your profile image and manage travel preferences.
        </p>
        <Button onClick={() => navigate("/auth")} className="mt-6 rounded-full px-8">
          Sign In
        </Button>
      </div>
    );
  }

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP images are allowed.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error("Image must be smaller than 5 MB.");
      return;
    }

    try {
      const compressed = await compressImageToAvatar(file);
      setAvatarPreview(compressed);
      await updateUserSettings({ picture: compressed });
      toast.success("Profile picture updated from your device!");
    } catch (err) {
      toast.error(err?.message || "Failed to process image");
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateUserSettings({
        name: name.trim() || user?.name,
        phone: phone.trim(),
        preferredCurrency,
        picture: avatarPreview,
      });
      toast.success("Settings saved cleanly!");
    } catch (err) {
      toast.error(err?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <div>
        <Badge className="mb-2">Account &amp; Personalization</Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">
          Profile &amp; Travel Settings
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload your profile photo from your device, set your WhatsApp alert phone number, and
          choose your default currency.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Profile Photo</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center text-center">
            <div className="relative">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={name || "Profile"}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarPreview("")}
                  className="h-32 w-32 rounded-full border-4 border-primary/30 object-cover shadow-lg"
                />
              ) : (
                <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-primary/20 bg-primary/10 text-primary">
                  <User className="h-12 w-12" />
                </div>
              )}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-md transition hover:scale-105"
                aria-label="Upload photo from device"
              >
                <Camera className="h-4 w-4" />
              </button>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fileRef.current?.click()}
              className="mt-4 rounded-full"
            >
              Upload From Device
            </Button>
            <p className="mt-2 text-[11px] text-muted-foreground">
              JPG, PNG or WebP (max 5 MB). Saved directly to your profile.
            </p>
            <Badge variant="secondary" className="mt-4 gap-1">
              <ShieldCheck className="h-3.5 w-3.5" /> Role: {user?.role?.toUpperCase()}
            </Badge>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Personal &amp; Notification Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Full Name</label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your display name"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Email Address (Verified)</label>
              <Input value={user?.email || ""} disabled className="rounded-xl opacity-70" />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <Phone className="h-3.5 w-3.5 text-secondary" /> WhatsApp / Mobile Number
              </label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210 (used for automatic trip & ticket delivery)"
                className="rounded-xl"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold">
                <Coins className="h-3.5 w-3.5 text-primary" /> Default Currency
              </label>
              <select
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value)}
                className="h-10 w-full rounded-xl border bg-background px-3 text-sm font-medium"
              >
                {CURRENCIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between pt-3">
              <span className="inline-flex items-center gap-1.5 text-xs text-emerald-600">
                <CheckCircle2 className="h-4 w-4" /> Synced to TripGo
              </span>
              <Button
                type="submit"
                disabled={saving}
                className="uiverse-glow-btn gap-2 rounded-full px-6"
              >
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Settings"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
