"use client";

import React, { useState, useEffect, useCallback } from "react";
import { apiFetch } from "@/lib/api";
import {
  BookOpen,
  Brain,
  BarChart3,
  PlusCircle,
  CheckCircle2,
  LogOut,
  Sparkles,
  Target,
  Layers,
  AlertTriangle,
  Database,
  Zap,
} from "lucide-react";

interface Topic {
  id: number;
  name: string;
  question_count: number;
}

interface ExamProfile {
  id: number;
  title: string;
  is_template: boolean;
  target_score: number;
  max_score: number;
  duration_minutes: number;
  penalty_ratio: number;
  topics: Topic[];
}

interface AnalyticsData {
  source: string;
  exam_title: string;
  target_score: number;
  latest_score: number;
  points_needed_for_target: number;
  total_attempts: number;
  score_history: { attempt_id: number; date: string; net: number; score: number }[];
  weakest_topics_priority: {
    topic_id: number;
    topic_name: string;
    correct: number;
    wrong: number;
    empty: number;
    accuracy_percent: number;
  }[];
}

interface ReviewCard {
  id: number;
  topic_id: number;
  front_content: string;
  back_content: string;
  error_reason: string | null;
  easiness_factor: number;
  interval_days: number;
  repetitions: number;
  next_review_date: string;
}

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);

  // Auth formu
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");

  // Uygulama sekmeleri
  const [activeTab, setActiveTab] = useState<"dashboard" | "exams" | "attempt" | "cards">("dashboard");

  // Veriler
  const [templates, setTemplates] = useState<ExamProfile[]>([]);
  const [myExams, setMyExams] = useState<ExamProfile[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [dueCards, setDueCards] = useState<ReviewCard[]>([]);

  // Özel sınav oluşturma
  const [customTitle, setCustomTitle] = useState("");
  const [customTarget, setCustomTarget] = useState(75);
  const [customPenalty, setCustomPenalty] = useState(0.25);
  const [customTopics, setCustomTopics] = useState([{ name: "", question_count: 10 }]);

  // Deneme girişi
  const [attemptInputs, setAttemptInputs] = useState<Record<number, { correct: number; wrong: number; empty: number }>>({});
  const [attemptSuccess, setAttemptSuccess] = useState("");

  // Yeni SM-2 kartı
  const [cardTopicId, setCardTopicId] = useState<number | "">("");
  const [frontContent, setFrontContent] = useState("");
  const [backContent, setBackContent] = useState("");
  const [errorReason, setErrorReason] = useState("Bilgi Eksikliği");
  const [flippedCards, setFlippedCards] = useState<Record<number, boolean>>({});

  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (saved) setToken(saved);
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const [meData, tplData, examsData, cardsData] = await Promise.all([
        apiFetch("/auth/me"),
        apiFetch("/exams/templates"),
        apiFetch("/exams/"),
        apiFetch("/study-deck/due"),
      ]);
      setUser(meData);
      setTemplates(tplData);
      setMyExams(examsData);
      setDueCards(cardsData);

      if (examsData.length > 0 && !selectedExamId) {
        setSelectedExamId(examsData[0].id);
      }
    } catch {
      localStorage.removeItem("token");
      setToken(null);
    }
  }, [selectedExamId]);

  useEffect(() => {
    if (token) {
      loadAllData();
    }
  }, [token, loadAllData]);

  const loadAnalytics = useCallback(async (examId: number) => {
    try {
      const data = await apiFetch(`/analytics/exam/${examId}`);
      setAnalytics(data);
    } catch {
      setAnalytics(null);
    }
  }, []);

  useEffect(() => {
    if (token && selectedExamId) {
      loadAnalytics(selectedExamId);
      const currentExam = myExams.find((e) => e.id === selectedExamId);
      if (currentExam) {
        const initInputs: Record<number, { correct: number; wrong: number; empty: number }> = {};
        currentExam.topics.forEach((t) => {
          initInputs[t.id] = { correct: 0, wrong: 0, empty: t.question_count };
        });
        setAttemptInputs(initInputs);
        if (currentExam.topics.length > 0) setCardTopicId(currentExam.topics[0].id);
      }
    }
  }, [token, selectedExamId, myExams, loadAnalytics]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    try {
      if (isRegister) {
        await apiFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, full_name: fullName, password }),
        });
      }
      const formBody = new URLSearchParams();
      formBody.append("username", email);
      formBody.append("password", password);

      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: formBody,
      });
      localStorage.setItem("token", res.access_token);
      setToken(res.access_token);
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : "Giriş başarısız.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setSelectedExamId(null);
    setAnalytics(null);
  };

  const handleCloneTemplate = async (templateId: number) => {
    const created = await apiFetch(`/exams/templates/${templateId}/clone`, { method: "POST" });
    await loadAllData();
    setSelectedExamId(created.id);
    setActiveTab("dashboard");
  };

  const handleCreateCustomExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const validTopics = customTopics.filter((t) => t.name.trim() !== "");
    if (!customTitle || validTopics.length === 0) return;

    const created = await apiFetch("/exams/", {
      method: "POST",
      body: JSON.stringify({
        title: customTitle,
        target_score: customTarget,
        max_score: 100,
        duration_minutes: 150,
        penalty_ratio: customPenalty,
        topics: validTopics,
      }),
    });
    setCustomTitle("");
    setCustomTopics([{ name: "", question_count: 10 }]);
    await loadAllData();
    setSelectedExamId(created.id);
    setActiveTab("dashboard");
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;
    const breakdowns = Object.entries(attemptInputs).map(([topicId, counts]) => ({
      topic_id: Number(topicId),
      correct_count: Number(counts.correct),
      wrong_count: Number(counts.wrong),
      empty_count: Number(counts.empty),
    }));

    const res = await apiFetch("/attempts/", {
      method: "POST",
      body: JSON.stringify({
        exam_profile_id: selectedExamId,
        duration_used_minutes: 120,
        breakdowns,
      }),
    });
    setAttemptSuccess(`Deneme kaydedildi! Net: ${res.total_net} | Tahmini Puan: ${res.estimated_score}`);
    await loadAnalytics(selectedExamId);
  };

  const handleCreateCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardTopicId || !frontContent || !backContent) return;
    await apiFetch("/study-deck/cards", {
      method: "POST",
      body: JSON.stringify({
        topic_id: Number(cardTopicId),
        front_content: frontContent,
        back_content: backContent,
        error_reason: errorReason,
      }),
    });
    setFrontContent("");
    setBackContent("");
    const cardsData = await apiFetch("/study-deck/due");
    setDueCards(cardsData);
  };

  const handleGradeCard = async (cardId: number, quality: number) => {
    await apiFetch(`/study-deck/cards/${cardId}/review`, {
      method: "POST",
      body: JSON.stringify({ quality }),
    });
    const cardsData = await apiFetch("/study-deck/due");
    setDueCards(cardsData);
  };

  // GİRİŞ / KAYIT EKRANI
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400">
              <Brain className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Adaptive Exam Engine</h1>
              <p className="text-xs text-slate-400">Akıllı Sınav Analitiği & SM-2 Tekrar Sistemi</p>
            </div>
          </div>

          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ad Soyad</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Büşra Sevindik"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
            )}
            <div>
              <label className="block text-xs text-slate-400 mb-1">E-posta</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@ogrenci.edu.tr"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Şifre</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>

            {authError && <p className="text-xs text-rose-400 bg-rose-950/50 p-2.5 rounded-lg">{authError}</p>}

            <button
              type="submit"
              className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-medium text-sm transition cursor-pointer"
            >
              {isRegister ? "Hesap Oluştur ve Başla" : "Giriş Yap"}
            </button>
          </form>

          <button
            onClick={() => setIsRegister(!isRegister)}
            className="w-full mt-4 text-xs text-slate-400 hover:text-indigo-400 transition cursor-pointer"
          >
            {isRegister ? "Zaten hesabın var mı? Giriş yap" : "Hesabın yok mu? Hemen kayıt ol"}
          </button>
        </div>
      </div>
    );
  }

  const activeExam = myExams.find((e) => e.id === selectedExamId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* ÜST MENÜ */}
      <header className="border-b border-slate-800 bg-slate-900/70 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Brain className="w-6 h-6 text-indigo-400" />
            <span className="font-bold tracking-tight">Adaptive Exam Engine</span>
          </div>

          <div className="flex items-center gap-3">
            {myExams.length > 0 && (
              <select
                value={selectedExamId ?? ""}
                onChange={(e) => setSelectedExamId(Number(e.target.value))}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200"
              >
                {myExams.map((exam) => (
                  <option key={exam.id} value={exam.id}>
                    {exam.title}
                  </option>
                ))}
              </select>
            )}
            <span className="text-xs text-slate-400 hidden sm:inline">{user?.full_name}</span>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              title="Çıkış Yap"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* SEKMELER */}
        <nav className="max-w-6xl mx-auto px-4 flex gap-2 overflow-x-auto pb-2">
          {[
            { id: "dashboard", label: "Performans Analizi", icon: BarChart3 },
            { id: "exams", label: "Sınav Şablonları & Ekle", icon: Layers },
            { id: "attempt", label: "Deneme Sonucu Gir", icon: PlusCircle },
            { id: "cards", label: `SM-2 Tekrar Kartları (${dueCards.length})`, icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-white hover:bg-slate-800/70"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* 1. SEKME: PERFORMANS ANALİZİ */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            {!activeExam ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center space-y-4">
                <Sparkles className="w-10 h-10 text-indigo-400 mx-auto" />
                <h2 className="text-lg font-semibold">Henüz aktif bir sınav profilin yok</h2>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  Hazır YDS/YÖKDİL veya ALES şablonlarını tek tıkla ekleyebilir ya da kendi ders sınavını oluşturabilirsin.
                </p>
                <button
                  onClick={() => setActiveTab("exams")}
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium cursor-pointer"
                >
                  Sınav Şablonlarına Git
                </button>
              </div>
            ) : (
              analytics && (
                <>
                  {/* ÖZET KARTLAR */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                        <span>SON TAHMİNİ PUAN</span>
                        <Target className="w-4 h-4 text-indigo-400" />
                      </div>
                      <div className="text-2xl font-bold">{analytics.latest_score}</div>
                      <div className="text-xs text-slate-500 mt-1">Hedef: {analytics.target_score} puan</div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                        <span>HEDEFE KALAN FARK</span>
                        <AlertTriangle className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="text-2xl font-bold text-amber-400">{analytics.points_needed_for_target}</div>
                      <div className="text-xs text-slate-500 mt-1">Puan artışı gerekiyor</div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                        <span>TOPLAM DENEME</span>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="text-2xl font-bold">{analytics.total_attempts}</div>
                      <div className="text-xs text-slate-500 mt-1">Kayıtlı sınav oturumu</div>
                    </div>

                    <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
                      <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                        <span>VERİ KAYNAĞI</span>
                        {analytics.source === "redis_cache" ? (
                          <Zap className="w-4 h-4 text-yellow-400" />
                        ) : (
                          <Database className="w-4 h-4 text-sky-400" />
                        )}
                      </div>
                      <div className="text-sm font-semibold mt-1">
                        {analytics.source === "redis_cache" ? "Redis Cache (Hızlı)" : "PostgreSQL Hesaplama"}
                      </div>
                      <div className="text-xs text-slate-500 mt-1">Otomatik önbellek aktif</div>
                    </div>
                  </div>

                  {/* KONU BAZLI ZAYIF NOKTA ANALİZİ */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
                    <h3 className="font-semibold mb-1">Konu Bazlı Öncelik Sıralaması (En Zayıftan En Güçlüye)</h3>
                    <p className="text-xs text-slate-400 mb-5">
                      Doğruluk oranı en düşük konular en üstte listelenir; SM-2 tekrar kartlarını bu konulara odaklayabilirsin.
                    </p>
                    <div className="space-y-3.5">
                      {analytics.weakest_topics_priority.map((t) => (
                        <div key={t.topic_id} className="space-y-1.5">
                          <div className="flex justify-between text-sm">
                            <span className="font-medium">{t.topic_name}</span>
                            <span className="text-slate-400 text-xs">
                              {t.correct}D / {t.wrong}Y / {t.empty}B —{" "}
                              <strong className="text-slate-200">%{t.accuracy_percent}</strong>
                            </span>
                          </div>
                          <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                t.accuracy_percent < 50
                                  ? "bg-rose-500"
                                  : t.accuracy_percent < 75
                                  ? "bg-amber-400"
                                  : "bg-emerald-500"
                              }`}
                              style={{ width: `${t.accuracy_percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        )}

        {/* 2. SEKME: HAZIR ŞABLONLAR & ÖZEL SINAV OLUŞTURMA */}
        {activeTab === "exams" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* HAZIR ŞABLONLAR */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="font-semibold text-lg">Hazır Sistem Şablonları</h3>
              <p className="text-xs text-slate-400">
                Tek tıkla profiline kopyalayıp hemen deneme girmeye başlayabilirsin.
              </p>
              <div className="space-y-3">
                {templates.map((tpl) => (
                  <div key={tpl.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-4">
                    <div>
                      <div className="font-medium">{tpl.title}</div>
                      <div className="text-xs text-slate-400 mt-1">
                        {tpl.topics.length} Konu • Süre: {tpl.duration_minutes} dk • Yanlış Götürme:{" "}
                        {tpl.penalty_ratio === 0 ? "Yok" : `1/${1 / tpl.penalty_ratio}`}
                      </div>
                    </div>
                    <button
                      onClick={() => handleCloneTemplate(tpl.id)}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer"
                    >
                      Profilime Ekle
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* ÖZEL SINAV OLUŞTUR */}
            <form onSubmit={handleCreateCustomExam} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="font-semibold text-lg">Özel Sınav Profili Oluştur</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-xs text-slate-400 mb-1">Sınav Adı</label>
                  <input
                    type="text"
                    required
                    value={customTitle}
                    onChange={(e) => setCustomTitle(e.target.value)}
                    placeholder="Örn: Algoritmalar Finali veya YÖKDİL Fen"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Hedef Puan</label>
                  <input
                    type="number"
                    value={customTarget}
                    onChange={(e) => setCustomTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-slate-400 mb-1">Puanlama Kuralı (Strategy)</label>
                  <select
                    value={customPenalty}
                    onChange={(e) => setCustomPenalty(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                  >
                    <option value={0}>Yanlış Doğruyu Götürmez (YDS/YÖKDİL/Üniversite)</option>
                    <option value={0.25}>4 Yanlış 1 Doğruyu Götürür (ALES/KPSS/YKS)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs text-slate-400">Konular ve Soru Sayıları</label>
                {customTopics.map((topic, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Konu adı (örn: Dinamik Programlama)"
                      value={topic.name}
                      onChange={(e) => {
                        const updated = [...customTopics];
                        updated[idx].name = e.target.value;
                        setCustomTopics(updated);
                      }}
                      className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                    />
                    <input
                      type="number"
                      min={1}
                      value={topic.question_count}
                      onChange={(e) => {
                        const updated = [...customTopics];
                        updated[idx].question_count = Number(e.target.value);
                        setCustomTopics(updated);
                      }}
                      className="w-24 px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCustomTopics([...customTopics, { name: "", question_count: 10 }])}
                  className="text-xs text-indigo-400 hover:underline cursor-pointer"
                >
                  + Yeni Konu Satırı Ekle
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-medium cursor-pointer"
              >
                Sınavı Oluştur
              </button>
            </form>
          </div>
        )}

        {/* 3. SEKME: DENEME SONUCU GİR */}
        {activeTab === "attempt" && activeExam && (
          <form onSubmit={handleSubmitAttempt} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="font-semibold text-lg">{activeExam.title} — Yeni Deneme Sonucu</h3>
              <p className="text-xs text-slate-400">
                Her konu için Doğru, Yanlış ve Boş sayılarını gir; sistem netini ve tahmini puanını otomatik hesaplasın.
              </p>
            </div>

            {attemptSuccess && (
              <div className="p-3.5 bg-emerald-950/70 border border-emerald-700 text-emerald-300 rounded-xl text-sm">
                {attemptSuccess}
              </div>
            )}

            <div className="space-y-3">
              {activeExam.topics.map((topic) => {
                const val = attemptInputs[topic.id] || { correct: 0, wrong: 0, empty: topic.question_count };
                return (
                  <div
                    key={topic.id}
                    className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-medium text-sm">{topic.name}</div>
                      <div className="text-xs text-slate-500">Toplam {topic.question_count} soru</div>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <label className="flex flex-col gap-1">
                        <span className="text-emerald-400">Doğru</span>
                        <input
                          type="number"
                          min={0}
                          max={topic.question_count}
                          value={val.correct}
                          onChange={(e) =>
                            setAttemptInputs({
                              ...attemptInputs,
                              [topic.id]: { ...val, correct: Number(e.target.value) },
                            })
                          }
                          className="w-16 px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-sm"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-rose-400">Yanlış</span>
                        <input
                          type="number"
                          min={0}
                          max={topic.question_count}
                          value={val.wrong}
                          onChange={(e) =>
                            setAttemptInputs({
                              ...attemptInputs,
                              [topic.id]: { ...val, wrong: Number(e.target.value) },
                            })
                          }
                          className="w-16 px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-sm"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="text-slate-400">Boş</span>
                        <input
                          type="number"
                          min={0}
                          max={topic.question_count}
                          value={val.empty}
                          onChange={(e) =>
                            setAttemptInputs({
                              ...attemptInputs,
                              [topic.id]: { ...val, empty: Number(e.target.value) },
                            })
                          }
                          className="w-16 px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-sm"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium cursor-pointer"
            >
              Denemeyi Kaydet ve Analizi Güncelle
            </button>
          </form>
        )}

        {/* 4. SEKME: SM-2 AKILLI TEKRAR KARTLARI */}
        {activeTab === "cards" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* YENİ KART EKLE */}
            <form onSubmit={handleCreateCard} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 h-fit">
              <h3 className="font-semibold">Yeni Tekrar Kartı Oluştur</h3>
              {activeExam && (
                <div>
                  <label className="block text-xs text-slate-400 mb-1">İlgili Konu</label>
                  <select
                    value={cardTopicId}
                    onChange={(e) => setCardTopicId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                  >
                    {activeExam.topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs text-slate-400 mb-1">Ön Yüz (Kelime / Soru Özeti)</label>
                <textarea
                  required
                  rows={2}
                  value={frontContent}
                  onChange={(e) => setFrontContent(e.target.value)}
                  placeholder="Örn: 'Alleviate' ne anlama gelir?"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Arka Yüz (Anlam / Çözüm İpucu)</label>
                <textarea
                  required
                  rows={2}
                  value={backContent}
                  onChange={(e) => setBackContent(e.target.value)}
                  placeholder="Hafifletmek, azaltmak (mitigate, relieve)"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Hata Nedeni</label>
                <select
                  value={errorReason}
                  onChange={(e) => setErrorReason(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                >
                  <option value="Bilgi Eksikliği">Bilgi Eksikliği</option>
                  <option value="Süre Yetmedi">Süre Yetmedi</option>
                  <option value="Dikkat Hatası">Dikkat Hatası</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-medium cursor-pointer"
              >
                Karta Ekle
              </button>
            </form>

            {/* BUGÜN TEKRAR EDİLECEK KARTLAR */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="font-semibold">Bugün Tekrar Edilecek Kartlar ({dueCards.length})</h3>
              {dueCards.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-400">
                  Bugün için bekleyen tekrar kartın kalmadı! Yeni kart ekleyebilirsin.
                </div>
              ) : (
                dueCards.map((card) => {
                  const isFlipped = !!flippedCards[card.id];
                  return (
                    <div key={card.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span className="px-2.5 py-1 bg-slate-800 rounded-md">{card.error_reason || "Genel"}</span>
                        <span>
                          Aralık: {card.interval_days} gün • Zorluk Katsayısı (EF): {card.easiness_factor}
                        </span>
                      </div>

                      <div className="text-base font-medium">{card.front_content}</div>

                      {!isFlipped ? (
                        <button
                          onClick={() => setFlippedCards({ ...flippedCards, [card.id]: true })}
                          className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Cevabı Göster
                        </button>
                      ) : (
                        <div className="space-y-4 pt-3 border-t border-slate-800">
                          <div className="text-sm text-indigo-300 bg-indigo-950/30 p-3.5 rounded-xl">
                            {card.back_content}
                          </div>
                          <div>
                            <div className="text-xs text-slate-400 mb-2">
                              Hatırlama zorluğunu seç (SM-2 sonraki tekrar gününü otomatik hesaplar):
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <button
                                onClick={() => handleGradeCard(card.id, 1)}
                                className="px-3 py-1.5 bg-rose-600/20 text-rose-300 border border-rose-700/50 rounded-lg text-xs cursor-pointer"
                              >
                                Unuttum (Yarın Tekrar)
                              </button>
                              <button
                                onClick={() => handleGradeCard(card.id, 3)}
                                className="px-3 py-1.5 bg-amber-600/20 text-amber-300 border border-amber-700/50 rounded-lg text-xs cursor-pointer"
                              >
                                Zorlandım
                              </button>
                              <button
                                onClick={() => handleGradeCard(card.id, 4)}
                                className="px-3 py-1.5 bg-sky-600/20 text-sky-300 border border-sky-700/50 rounded-lg text-xs cursor-pointer"
                              >
                                İyi Hatırladım
                              </button>
                              <button
                                onClick={() => handleGradeCard(card.id, 5)}
                                className="px-3 py-1.5 bg-emerald-600/20 text-emerald-300 border border-emerald-700/50 rounded-lg text-xs cursor-pointer"
                              >
                                Çok Kolay
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}