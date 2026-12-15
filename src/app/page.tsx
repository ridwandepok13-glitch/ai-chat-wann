"use client";

import { useEffect, useRef, useState } from "react";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type ChatHistory = {
  id: number;
  title: string;
  messages: ChatMessage[];
};

export default function Home() {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<ChatHistory[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("wann-history");
      if (saved) setHistory(JSON.parse(saved));
    } catch {
      localStorage.removeItem("wann-history");
    }
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  function saveHistory(data: ChatHistory[]) {
    setHistory(data);
    localStorage.setItem("wann-history", JSON.stringify(data));
  }

  function newChat() {
    if (loading) return;
    setMessages([]);
    setActiveId(null);
    setMessage("");
  }

  function openChat(chat: ChatHistory) {
    if (loading) return;
    setMessages(chat.messages);
    setActiveId(chat.id);
    setMessage("");
  }

  function deleteChat(id: number) {
    if (loading) return;

    const updated = history.filter((chat) => chat.id !== id);
    saveHistory(updated);

    if (activeId === id) {
      setMessages([]);
      setActiveId(null);
    }
  }

  async function sendMessage() {
    if (!message.trim() || loading) return;

    const question = message.trim();
    const userMessage: ChatMessage = {
      role: "user",
      content: question,
    };

    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    setMessage("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: question }),
      });

      const text = await response.text();
      let data;

      try {
        data = JSON.parse(text);
      } catch {
        throw new Error("Respons server tidak valid.");
      }

      if (!response.ok) {
        throw new Error(data.error || "Gagal mendapatkan jawaban AI.");
      }

      const finalMessages: ChatMessage[] = [
        ...updatedMessages,
        {
          role: "assistant",
          content: data.reply || "AI tidak memberikan jawaban.",
        },
      ];

      setMessages(finalMessages);

      const id = activeId ?? Date.now();

      const newHistory: ChatHistory = {
        id,
        title: question.slice(0, 35),
        messages: finalMessages,
      };

      const updatedHistory = [
        newHistory,
        ...history.filter((chat) => chat.id !== id),
      ];

      setActiveId(id);
      saveHistory(updatedHistory);
    } catch (error) {
      setMessages([
        ...updatedMessages,
        {
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Terjadi kesalahan.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="h-screen overflow-hidden bg-[#070711] text-white flex relative">

      {/* BACKGROUND EFFECT */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 left-1/4 w-96 h-96 bg-purple-700/20 blur-[130px] rounded-full" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-700/15 blur-[130px] rounded-full" />
        <div className="absolute top-1/2 left-1/2 w-80 h-80 bg-fuchsia-700/10 blur-[130px] rounded-full" />
      </div>

      {/* SIDEBAR */}
      <aside
        className={`relative z-20 ${
          sidebarOpen ? "w-72" : "w-0"
        } shrink-0 bg-[#0c0b18]/95 backdrop-blur-xl border-r border-purple-500/15 transition-all duration-300 overflow-hidden flex flex-col`}
      >
        <div className="p-5 flex items-center justify-between min-w-[288px]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-purple-500/30 text-xl">
              ✦
            </div>
            <div>
              <h1 className="font-bold text-lg tracking-wide">
                AI <span className="text-purple-400">WANN</span>
              </h1>
              <p className="text-[10px] text-purple-300/60 tracking-[3px]">
                INTELLIGENCE SYSTEM
              </p>
            </div>
          </div>

          <button
            onClick={() => setSidebarOpen(false)}
            className="text-gray-500 hover:text-white text-xl"
          >
            ×
          </button>
        </div>

        <div className="px-4 mb-6 min-w-[288px]">
          <button
            onClick={newChat}
            className="w-full p-3 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 shadow-lg shadow-purple-900/30 font-semibold flex items-center gap-3 transition"
          >
            <span className="text-xl">＋</span>
            Chat Baru
          </button>
        </div>

        <div className="px-5 mb-3 text-[10px] text-gray-500 tracking-[3px] min-w-[288px]">
          CONVERSATION HISTORY
        </div>

        <div className="flex-1 overflow-y-auto px-3 space-y-2 min-w-[288px]">
          {history.map((chat) => (
            <div
              key={chat.id}
              className={`flex items-center rounded-xl group border transition ${
                activeId === chat.id
                  ? "bg-purple-500/15 border-purple-500/30"
                  : "border-transparent hover:bg-white/5"
              }`}
            >
              <button
                onClick={() => openChat(chat)}
                className="flex-1 text-left p-3 text-sm truncate text-gray-300"
              >
                <span className="text-purple-400 mr-2">◈</span>
                {chat.title}
              </button>

              <button
                onClick={() => deleteChat(chat.id)}
                title="Hapus chat"
                className="px-3 text-gray-600 hover:text-red-400"
              >
                ×
              </button>
            </div>
          ))}

          {history.length === 0 && (
            <p className="text-gray-600 text-xs text-center mt-8">
              Belum ada percakapan.
            </p>
          )}
        </div>

        <div className="p-4 border-t border-purple-500/10 min-w-[288px]">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-white/[0.03]">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center font-bold">
              W
            </div>
            <div>
              <p className="text-sm font-semibold">AI Chat Wann</p>
              <p className="text-[10px] text-green-400">
                ● SYSTEM ONLINE
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="relative z-10 flex-1 min-w-0 flex flex-col">

        {/* HEADER */}
        <header className="h-[76px] shrink-0 border-b border-purple-500/10 backdrop-blur-xl flex items-center justify-between px-5 md:px-8">
          <div className="flex items-center gap-4">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="text-xl text-purple-300 hover:text-white"
              >
                ☰
              </button>
            )}

            <div>
              <h2 className="font-semibold tracking-wide">
                AI Assistant
              </h2>
              <p className="text-[10px] text-gray-500 tracking-[2px]">
                YOUR PERSONAL INTELLIGENCE
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-2 rounded-full border border-green-500/20 bg-green-500/5">
            <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_10px_#4ade80]" />
            <span className="text-[10px] text-green-300 tracking-wider">
              ONLINE
            </span>
          </div>
        </header>

        {/* CHAT MESSAGES */}
        <div className="flex-1 overflow-y-auto">
          <div className="max-w-4xl mx-auto px-4 md:px-8 py-8 space-y-8">

            {messages.length === 0 && (
              <div className="min-h-[60vh] flex flex-col items-center justify-center text-center">

                <div className="relative mb-8">
                  <div className="absolute inset-0 bg-purple-600 blur-3xl opacity-40 animate-pulse" />
                  <div className="relative w-24 h-24 rounded-[28px] bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 flex items-center justify-center text-5xl shadow-2xl shadow-purple-600/40 border border-white/20">
                    ✦
                  </div>
                </div>

                <p className="text-purple-300 text-xs tracking-[5px] mb-4">
                  WELCOME TO THE FUTURE
                </p>

                <h1 className="text-3xl md:text-5xl font-bold mb-5">
                  Halo,{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 via-fuchsia-400 to-blue-400">
                    ada yang bisa dibantu?
                  </span>
                </h1>

                <p className="text-gray-400 max-w-lg leading-7 text-sm">
                  Temukan jawaban, ide kreatif, dan solusi bersama AI Wann.
                  Asisten AI pribadi yang siap membantu kamu.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10 w-full max-w-2xl">
                  {[
                    {
                      icon: "⌘",
                      title: "Belajar Programming",
                      desc: "Pelajari Java, HTML, PHP, dan lainnya.",
                      prompt: "Jelaskan dasar-dasar programming untuk pemula.",
                    },
                    {
                      icon: "✧",
                      title: "Bantu Tugas Kuliah",
                      desc: "Cari ide dan pahami materi kuliah.",
                      prompt: "Bantu saya memahami materi kuliah.",
                    },
                    {
                      icon: "◈",
                      title: "Teknologi",
                      desc: "Tanyakan tentang dunia teknologi.",
                      prompt: "Apa perkembangan teknologi AI saat ini?",
                    },
                    {
                      icon: "✦",
                      title: "Ide Kreatif",
                      desc: "Temukan inspirasi dan gagasan baru.",
                      prompt: "Berikan saya ide proyek aplikasi yang menarik.",
                    },
                  ].map((item) => (
                    <button
                      key={item.title}
                      onClick={() => setMessage(item.prompt)}
                      className="text-left p-5 rounded-2xl bg-white/[0.025] border border-purple-500/15 hover:border-purple-400/50 hover:bg-purple-500/[0.08] transition duration-300 group"
                    >
                      <div className="text-2xl text-purple-400 mb-3 group-hover:text-fuchsia-400">
                        {item.icon}
                      </div>
                      <h3 className="font-semibold text-sm mb-2">
                        {item.title}
                      </h3>
                      <p className="text-xs text-gray-500">
                        {item.desc}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((item, index) => (
              <div
                key={index}
                className={`flex gap-4 ${
                  item.role === "user" ? "flex-row-reverse" : ""
                }`}
              >
                <div
                  className={`w-10 h-10 shrink-0 rounded-xl flex items-center justify-center shadow-lg ${
                    item.role === "user"
                      ? "bg-gradient-to-br from-blue-500 to-cyan-600"
                      : "bg-gradient-to-br from-violet-500 to-fuchsia-600 shadow-purple-500/20"
                  }`}
                >
                  {item.role === "user" ? "K" : "✦"}
                </div>

                <div
                  className={`max-w-[85%] min-w-0 ${
                    item.role === "user" ? "text-right" : ""
                  }`}
                >
                  <p className="text-xs text-purple-300 mb-2 font-semibold">
                    {item.role === "user" ? "KAMU" : "AI WANN"}
                  </p>

                  <div
                    className={`inline-block text-left p-4 md:p-5 rounded-2xl text-sm leading-7 whitespace-pre-wrap break-words ${
                      item.role === "user"
                        ? "bg-gradient-to-br from-violet-600 to-purple-700 rounded-tr-sm shadow-lg shadow-purple-900/20"
                        : "bg-[#171627]/90 border border-purple-500/15 rounded-tl-sm text-gray-200"
                    }`}
                  >
                    {item.content}
                  </div>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex gap-4 items-center">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
                  ✦
                </div>
                <div className="bg-[#171627] border border-purple-500/20 rounded-xl p-4">
                  <div className="flex gap-2 items-center">
                    <span className="w-2 h-2 rounded-full bg-purple-400 animate-bounce" />
                    <span className="w-2 h-2 rounded-full bg-fuchsia-400 animate-bounce [animation-delay:150ms]" />
                    <span className="w-2 h-2 rounded-full bg-blue-400 animate-bounce [animation-delay:300ms]" />
                    <span className="text-xs text-gray-400 ml-2">
                      AI Wann sedang berpikir...
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* INPUT AREA */}
        <footer className="shrink-0 px-4 md:px-8 pt-4 pb-5 bg-gradient-to-t from-[#070711] via-[#070711]/95 to-transparent">
          <div className="max-w-4xl mx-auto">

            <div className="relative p-[1px] rounded-2xl bg-gradient-to-r from-purple-600/50 via-fuchsia-500/40 to-blue-600/50 shadow-[0_0_35px_rgba(139,92,246,0.08)]">
              <div className="flex items-end gap-3 p-3 rounded-2xl bg-[#11101e]">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder="Tanyakan sesuatu kepada AI Wann..."
                  disabled={loading}
                  rows={1}
                  className="flex-1 bg-transparent resize-none outline-none p-3 text-sm text-white placeholder:text-gray-600 max-h-32"
                />

                <button
                  onClick={sendMessage}
                  disabled={loading || !message.trim()}
                  className="w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br from-violet-600 to-fuchsia-600 hover:brightness-125 disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-xl shadow-lg shadow-purple-600/20 transition"
                  title="Kirim pesan"
                >
                  ➤
                </button>
              </div>
            </div>

            <p className="text-center text-[10px] text-gray-600 mt-4 tracking-wide">
              POWERED BY AI WANN • THINK SMARTER, GO FURTHER
            </p>
          </div>
        </footer>
      </section>
    </main>
  );
}