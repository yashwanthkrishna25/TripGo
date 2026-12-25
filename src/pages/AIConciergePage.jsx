import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Compass,
  Copy,
  History,
  ImagePlus,
  Loader2,
  MapPin,
  Mic,
  MicOff,
  Send,
  Share2,
  Sparkles,
  User,
  Utensils,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Aurora } from "@/components/reactbits/Aurora";
import { compressVisionImage, renderRichMessage } from "@/components/chat/AIChatWidget";
import { useAuth } from "@/context/AuthContext";
import { loadRecentChatHistory, sendConciergeMessage } from "@/services/chatService";
import { setPageSeo } from "@/services/feedbackService";

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];

const VISION_EXAMPLES = [
  {
    icon: Utensils,
    title: "Food & Hotel Dish Identifier",
    desc: "Upload any dish or restaurant menu photo — get exact dish names, ingredients & best items to order.",
    prompt: "Identify this food and tell me the best authentic dishes to order here with typical prices.",
  },
  {
    icon: History,
    title: "Antique Piece & Age Analyzer",
    desc: "Upload a photo of an antique sculpture, coin, pottery, or artifact to learn its origin & approximate age.",
    prompt: "What antique piece is shown in this photo, what era/century is it from, and how old is it?",
  },
  {
    icon: MapPin,
    title: "Landmark & Heritage Guide",
    desc: "Snap a monument or street — get accurate history, entry ticket fees & nearby transport.",
    prompt: "Identify this landmark, share its authentic history, and give visiting hours & ticket tips.",
  },
];

export default function AIConciergePage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pendingImage, setPendingImage] = useState("");
  const [activePhotoMemory, setActivePhotoMemory] = useState("");
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState("en-IN");
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const toggleVoiceInput = () => {
    const SpeechRec =
      typeof window !== "undefined" &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRec) {
      toast.error("Voice input requires Chrome or Edge browser.");
      return;
    }
    if (listening) return;
    const recognition = new SpeechRec();
    recognition.lang = voiceLang;
    recognition.interimResults = false;
    recognition.onstart = () => setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => toast.error("Could not capture voice audio.");
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  useEffect(() => {
    setPageSeo({
      title: "TripGo Genius — AI Travel, Food & Landmark Vision Chat",
      description:
        "Upload any dish, hotel menu, landmark or antique photo for instant AI identification, local food recommendations & trip budget help.",
      path: "/ai-concierge",
    });
  }, []);

  useEffect(() => {
    const intro =
      "Hello! I am **TripGo Genius**, your interactive Multimodal AI Travel & Heritage Companion. Upload a photo of any **famous dish**, **hotel menu**, **landmark**, or **antique piece**, or ask me to compare flights, trains, buses, cars, bikes, and budgets!";
    if (user?.uid) {
      loadRecentChatHistory(user.uid, "global").then((saved) => {
        setMessages(saved.length ? saved : [{ id: "intro", role: "assistant", content: intro }]);
      });
    } else {
      setMessages([{ id: "intro", role: "assistant", content: intro }]);
    }
  }, [user?.uid]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Only JPG, PNG, or WebP images are supported.");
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
      toast.success("Photo ready — upload once & ask unlimited follow-up questions!");
    } catch {
      toast.error("Could not process image.");
    }
  };

  const handleSend = async (overrideText) => {
    const text = (overrideText ?? input).trim();
    if ((!text && !pendingImage) || sending) return;

    const msgObj = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text || "Analyze this uploaded photo thoroughly with accurate facts.",
      imageDataUrl: pendingImage,
    };
    setMessages((prev) => [...prev, msgObj]);
    const attached = pendingImage;
    if (attached) setActivePhotoMemory(attached);
    if (!overrideText) setInput("");
    setPendingImage("");
    setSending(true);

    try {
      const { reply, provider } = await sendConciergeMessage({
        user,
        message: msgObj.content,
        imageDataUrl: attached,
        activePhotoContext: activePhotoMemory,
        history: messages,
      });
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: reply, provider },
      ]);
    } catch (err) {
      toast.error(err?.message || "Failed to reach TripGo Genius.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-4rem)] pb-10">
      <Aurora className="opacity-35" />

      <div className="relative z-10 w-full px-4 pt-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Badge className="mb-2 gap-1">
              <Sparkles className="h-3.5 w-3.5" /> Multimodal Vision + Travel AI
            </Badge>
            <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
              TripGo Genius Interactive Studio
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Upload photos of local dishes, hotel menus, landmarks, or antique artifacts for
              accurate real-time AI identification.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Vision Capabilities */}
          <div className="space-y-4 lg:col-span-4">
            {VISION_EXAMPLES.map((ex) => {
              const Icon = ex.icon;
              return (
                <Card
                  key={ex.title}
                  onClick={() => {
                    setInput(ex.prompt);
                    fileRef.current?.click();
                  }}
                  className="cursor-pointer p-5 transition hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-base font-bold">{ex.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{ex.desc}</p>
                  <p className="mt-3 text-[11px] font-semibold text-primary">
                    Click to upload photo →
                  </p>
                </Card>
              );
            })}
          </div>

          {/* Right Interactive Chat Workspace */}
          <Card className="flex h-[640px] flex-col overflow-hidden rounded-3xl lg:col-span-8">
            <div className="flex items-center justify-between border-b bg-moss-900 px-6 py-4 text-white">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-white">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold">TripGo Genius Live</h2>
                  <p className="text-[11px] text-slate-300">
                    Vision Image Analysis • Route &amp; Budget Advisor
                  </p>
                </div>
              </div>
              <Badge className="bg-white/15 text-white">Online 24/7</Badge>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto bg-background/40 p-5">
              {messages.map((msg) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        isUser ? "bg-primary text-white" : "bg-moss-900 text-primary"
                      }`}
                    >
                      {isUser ? <User className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
                    </div>
                    <div
                      className={`max-w-[82%] space-y-2.5 whitespace-pre-line rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? "rounded-tr-sm bg-primary text-primary-foreground"
                          : "rounded-tl-sm border bg-card text-foreground shadow-sm"
                      }`}
                    >
                      {msg.imageDataUrl && (
                        <img
                          src={msg.imageDataUrl}
                          alt="Uploaded visual"
                          className="max-h-60 w-full rounded-xl object-cover"
                        />
                      )}
                      <div>{renderRichMessage(msg.content)}</div>
                      {!isUser && (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-2">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(msg.content);
                                toast.success("Copied to clipboard!");
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-primary"
                            >
                              <Copy className="h-3.5 w-3.5" /> Copy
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
                              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-secondary"
                            >
                              <Share2 className="h-3.5 w-3.5" /> Share
                            </button>
                          </div>
                          {msg.provider && (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {msg.provider}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
              {sending && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-4 w-4 animate-spin text-primary" /> Analyzing your request &amp;
                  visual details...
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {pendingImage && (
              <div className="flex items-center justify-between border-t bg-muted/50 px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src={pendingImage}
                    alt="Upload preview"
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                  <div>
                    <p className="text-xs font-bold">Image Attached</p>
                    <p className="text-[11px] text-muted-foreground">
                      Type what you want to ask (e.g., age of antique or best food)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingImage("")}
                  className="rounded-full p-1.5 hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            {activePhotoMemory && !pendingImage && (
              <div className="flex items-center justify-between border-t bg-secondary/10 px-4 py-2 text-xs">
                <div className="flex items-center gap-2.5">
                  <img
                    src={activePhotoMemory}
                    alt="Active photo memory"
                    className="h-8 w-8 rounded-lg object-cover"
                  />
                  <span className="font-semibold text-secondary">
                    Photo Memory Active — Ask follow-up questions without re-uploading
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePhotoMemory("")}
                  className="rounded-full px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"
                >
                  Clear
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex items-center gap-2 border-t p-4"
            >
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFile}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => fileRef.current?.click()}
                className="gap-2 rounded-full"
              >
                <ImagePlus className="h-4 w-4 text-primary" />
                <span className="hidden sm:inline">Upload Photo</span>
              </Button>
              <select
                value={voiceLang}
                onChange={(e) => setVoiceLang(e.target.value)}
                aria-label="Voice language"
                className="hidden h-11 rounded-full border bg-background px-2.5 text-xs font-semibold sm:block"
              >
                <option value="en-IN">EN</option>
                <option value="te-IN">తెలుగు</option>
                <option value="hi-IN">हिन्दी</option>
                <option value="ta-IN">தமிழ்</option>
              </select>
              <Button
                type="button"
                size="icon"
                variant={listening ? "destructive" : "outline"}
                onClick={toggleVoiceInput}
                title="Voice input (English / Telugu / Hindi / Tamil)"
                className="h-11 w-11 shrink-0 rounded-full"
              >
                {listening ? <MicOff className="h-4 w-4 animate-pulse" /> : <Mic className="h-4 w-4 text-secondary" />}
              </Button>
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask or speak about an antique, dish, hotel, or route..."
                className="h-11 rounded-full"
              />
              <Button
                type="submit"
                disabled={sending || (!input.trim() && !pendingImage)}
                className="uiverse-glow-btn h-11 gap-2 rounded-full px-5"
              >
                {pendingImage ? <Camera className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                Send
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
