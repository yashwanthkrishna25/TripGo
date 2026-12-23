import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Camera,
  Compass,
  Copy,
  Expand,
  ImagePlus,
  Loader2,
  Send,
  Share2,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/context/AuthContext";
import { loadRecentChatHistory, sendConciergeMessage } from "@/services/chatService";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function compressVisionImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 1024;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Cannot read file"));
    reader.readAsDataURL(file);
  });
}

export function renderRichMessage(text = "") {
  const dividerRegex = new RegExp("^\\s*\\|?[-:\\s|]+\\|?\\s*$");
  const cleanedLines = String(text)
    .replace(/```[\s\S]*?```/g, "")
    .split("\n")
    .filter((line) => !dividerRegex.test(line))
    .map((line) => {
      let l = line.replace(/^#{1,6}\s*/, "").trimEnd();
      if (l.startsWith("|") && l.endsWith("|")) {
        l = l
          .slice(1, -1)
          .split("|")
          .map((cell) => cell.trim())
          .filter(Boolean)
          .join(" • ");
      }
      return l.replace(/^[-*]\s+/, "• ");
    });

  return cleanedLines.join("\n").split(/(\*\*[^*]+\*\*)/g).map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

export function AIChatWidget({ open, onOpenChange, tripContext }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const tripId = tripContext?.id || "global";
  const destination = tripContext?.userSelection?.location || tripContext?.tripData?.location;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState("");
  const [activePhotoMemory, setActivePhotoMemory] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const fileRef = useRef(null);

  useEffect(() => {
    const welcome = destination
      ? `Welcome to **TripGo Genius**! I'm synced with your **${destination}** plan. Ask any budget question or upload a photo of a dish, monument, or antique piece for instant identification.`
      : `Welcome to **TripGo Genius**! Upload a photo of any landmark, hotel dish, or antique artifact — or ask me to plan routes, fares, and food recommendations.`;

    if (user?.uid) {
      loadRecentChatHistory(user.uid, tripId).then((saved) => {
        if (saved.length) setMessages(saved);
        else setMessages([{ id: "welcome", role: "assistant", content: welcome }]);
      });
    } else {
      setMessages([{ id: "welcome", role: "assistant", content: welcome }]);
    }
  }, [tripId, destination, user?.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const handleImagePick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Please upload a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be under 5 MB.");
      return;
    }
    try {
      const dataUrl = await compressVisionImage(file);
      setPendingImage(dataUrl);
      setActivePhotoMemory(dataUrl);
      toast.success("Photo attached — upload once & ask unlimited follow-ups!");
    } catch {
      toast.error("Could not process image.");
    }
  };

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if ((!text && !pendingImage) || sending) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text || "Analyze this photo and tell me everything about it.",
      imageDataUrl: pendingImage,
    };
    setMessages((prev) => [...prev, userMsg]);
    const attached = pendingImage;
    if (attached) setActivePhotoMemory(attached);
    if (!customText) setInput("");
    setPendingImage("");
    setSending(true);

    try {
      const { reply, provider } = await sendConciergeMessage({
        user,
        message: userMsg.content,
        imageDataUrl: attached,
        activePhotoContext: activePhotoMemory,
        history: messages,
        tripContext,
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: reply, provider },
      ]);
    } catch (err) {
      toast.error(err?.message || "TripGo Genius could not respond.");
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = destination
    ? [
        `Best famous street food in ${destination} with prices`,
        `Cheaper train or bus route options`,
        `What if it rains on Day 2?`,
      ]
    : [
        "Best 4-day Goa trip under ₹20,000",
        "Compare train vs flight Delhi to Jaipur",
        "Must-try street food in Old Delhi",
      ];

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="Open TripGo Genius AI"
          className="no-print fixed bottom-6 right-6 z-40 flex items-center gap-2.5 rounded-full border border-white/20 bg-moss-900 px-5 py-3.5 text-sm font-semibold text-white shadow-2xl shadow-black/30 transition-transform hover:scale-105"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-white">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="hidden sm:inline">TripGo Genius</span>
        </button>
      )}

      {open && (
        <div className="no-print fixed bottom-4 right-4 z-50 flex h-[600px] max-h-[86vh] w-[calc(100vw-2rem)] max-w-md flex-col overflow-hidden rounded-3xl border bg-card shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-moss-900 px-5 py-4 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow">
                <Compass className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-sm font-bold">TripGo Genius AI</h3>
                <p className="text-[11px] text-slate-300">
                  {destination ? `Synced: ${destination}` : "Vision + Travel Intelligence"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                title="Open Full Studio"
                onClick={() => {
                  onOpenChange(false);
                  navigate("/ai-concierge");
                }}
                className="h-8 w-8 rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <Expand className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-full text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-background/50 p-4">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2.5 ${isUser ? "flex-row-reverse" : ""}`}
                >
                  <div
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                      isUser ? "bg-primary text-white" : "bg-moss-900 text-primary"
                    }`}
                  >
                    {isUser ? <User className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                  </div>
                  <div
                    className={`max-w-[82%] space-y-2 whitespace-pre-line rounded-2xl px-4 py-3 text-xs leading-relaxed sm:text-sm ${
                      isUser
                        ? "rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm border bg-card text-foreground shadow-sm"
                    }`}
                  >
                    {msg.imageDataUrl && (
                      <img
                        src={msg.imageDataUrl}
                        alt="Uploaded by traveler"
                        className="max-h-44 w-full rounded-xl object-cover"
                      />
                    )}
                    <div>{renderRichMessage(msg.content)}</div>
                    {!isUser && (
                      <div className="flex items-center gap-2 pt-1.5 border-t border-border/50">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(msg.content);
                            toast.success("Response copied!");
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-primary"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (navigator.share) {
                              try {
                                await navigator.share({ title: "TripGo Genius", text: msg.content });
                                return;
                              } catch {
                                // fallback
                              }
                            }
                            window.open(
                              `https://web.whatsapp.com/send?text=${encodeURIComponent(msg.content)}`,
                              "_blank",
                              "noopener,noreferrer"
                            );
                          }}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted-foreground hover:text-secondary"
                        >
                          <Share2 className="h-3 w-3" /> Share
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            {sending && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-primary" /> Analyzing with TripGo
                Genius...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Pending Photo Preview */}
          {pendingImage && (
            <div className="flex items-center justify-between border-t bg-muted/50 px-3 py-2">
              <div className="flex items-center gap-2">
                <img src={pendingImage} alt="Preview" className="h-10 w-10 rounded-lg object-cover" />
                <span className="text-xs font-medium">Photo ready for Vision AI analysis</span>
              </div>
              <button
                type="button"
                onClick={() => setPendingImage("")}
                className="rounded-full p-1 hover:bg-muted"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Quick Prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t bg-muted/30 px-3 py-2">
            {quickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleSend(prompt)}
                className="shrink-0 rounded-full border bg-background px-3 py-1 text-[11px] font-medium text-foreground transition hover:border-primary hover:text-primary"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t p-3"
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImagePick}
              className="hidden"
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => fileRef.current?.click()}
              title="Upload location, food, or antique image"
              className="h-10 w-10 shrink-0 rounded-full"
            >
              <ImagePlus className="h-4 w-4 text-primary" />
            </Button>
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask or upload food / antique / place photo..."
              className="h-10 rounded-full"
            />
            <Button
              type="submit"
              size="icon"
              disabled={sending || (!input.trim() && !pendingImage)}
              className="h-10 w-10 shrink-0 rounded-full"
            >
              {pendingImage ? <Camera className="h-4 w-4" /> : <Send className="h-4 w-4" />}
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
