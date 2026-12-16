"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { apiFetch } from "@/lib/api";
import {
  BookOpen,
  BarChart3,
  PlusCircle,
  CheckCircle2,
  LogOut,
  Target,
  AlertTriangle,
  Database,
  Zap,
  GraduationCap,
  Clock,
  TrendingUp,
  RotateCcw,
  Layers,
  Check,
  ChevronRight,
  ChevronLeft,
  Award,
  FileSpreadsheet,
  Calendar,
  Trash2,
  Infinity as InfinityIcon,
  FolderOpen,
  UserCog,
  Building2,
  X,
  Compass,
  Pencil,
  Languages,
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

interface AttemptBreakdownItem {
  topic_id: number;
  correct_count: number;
  wrong_count: number;
  empty_count: number;
  time_spent_minutes?: number | null;
}

interface ExamAttemptItem {
  id: number;
  exam_profile_id: number;
  attempt_date: string;
  total_correct: number;
  total_wrong: number;
  total_empty: number;
  total_net: number;
  estimated_score: number;
  duration_used_minutes: number | null;
  breakdowns: AttemptBreakdownItem[];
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

interface AcademicGoalProfile {
  targetUniversity: string;
  targetDepartment: string;
  programType: "Tezli Yüksek Lisans" | "Tezsiz Yüksek Lisans" | "Doktora";
  alesTrack: "ALES Sayısal (SAY)" | "ALES Eşit Ağırlık (EA)" | "ALES Sözel (SÖZ)";
  languageExamTrack:
    | "YÖKDİL Fen Bilimleri"
    | "YÖKDİL Sağlık Bilimleri"
    | "YÖKDİL Sosyal Bilimler"
    | "YDS (Yabancı Dil Bilgisi Seviye Tespit Sınavı)";
  alesTargetScore: number;
  ydsTargetScore: number;
}

const DEFAULT_ACADEMIC_PROFILE: AcademicGoalProfile = {
  targetUniversity: "Selçuk Üniversitesi",
  targetDepartment: "Bilgisayar Mühendisliği",
  programType: "Tezli Yüksek Lisans",
  alesTrack: "ALES Sayısal (SAY)",
  languageExamTrack: "YÖKDİL Fen Bilimleri",
  alesTargetScore: 90,
  ydsTargetScore: 80,
};

const CARD_PALETTES = [
  {
    border: "border-indigo-500/50",
    bg: "from-indigo-950/70 via-slate-900/95 to-purple-950/40",
    badge: "bg-indigo-500/20 text-indigo-200 border-indigo-400/40",
    accent: "text-indigo-300",
  },
  {
    border: "border-emerald-500/50",
    bg: "from-emerald-950/60 via-slate-900/95 to-teal-950/40",
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
    accent: "text-emerald-300",
  },
  {
    border: "border-amber-500/50",
    bg: "from-amber-950/60 via-slate-900/95 to-orange-950/40",
    badge: "bg-amber-500/20 text-amber-200 border-amber-400/40",
    accent: "text-amber-300",
  },
  {
    border: "border-sky-500/50",
    bg: "from-sky-950/60 via-slate-900/95 to-cyan-950/40",
    badge: "bg-sky-500/20 text-sky-200 border-sky-400/40",
    accent: "text-sky-300",
  },
  {
    border: "border-fuchsia-500/50",
    bg: "from-fuchsia-950/60 via-slate-900/95 to-pink-950/40",
    badge: "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/40",
    accent: "text-fuchsia-300",
  },
];

function getExamDisplayLabel(title: string): string {
  const clean = title.replace("Hazır Şablonu", "").trim();
  if (clean.toUpperCase() === "YÖKDİL") {
    return "YÖKDİL";
  }
  if (clean.toUpperCase().includes("YDS")) {
    return "YDS";
  }
  return clean;
}

function getExamTheme(title: string) {
  const upper = title.replace("Hazır Şablonu", "").trim().toUpperCase();
  if (upper === "YÖKDİL") {
    return {
      activeBtn: "bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-lg shadow-amber-500/25",
      badge: "bg-amber-900/60 text-amber-100",
      textAccent: "text-amber-400",
      borderAccent: "border-amber-500/40",
    };
  }
  if (upper.includes("YDS")) {
    return {
      activeBtn: "bg-gradient-to-r from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25",
      badge: "bg-emerald-900/60 text-emerald-100",
      textAccent: "text-emerald-400",
      borderAccent: "border-emerald-500/40",
    };
  }
  return {
    activeBtn: "bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/25",
    badge: "bg-indigo-900/60 text-indigo-100",
    textAccent: "text-indigo-400",
    borderAccent: "border-indigo-500/40",
  };
}

function parseCardMeta(errorReason: string | null): { attemptIndex: number; cleanReason: string } {
  if (!errorReason) return { attemptIndex: 1, cleanReason: "Bilgi Eksikliği" };
  const match = errorReason.match(/^\[D(\d+)\]\s*(.*)$/);
  if (match) {
    return {
      attemptIndex: Number(match[1]) || 1,
      cleanReason: match[2] || "Bilgi Eksikliği",
    };
  }
  return { attemptIndex: 1, cleanReason: errorReason };
}

const ALES_VERBAL_KEYWORDS = ["sözcük", "cümle", "paragraf", "sözel"];
function isAlesVerbalTopic(topicName: string): boolean {
  const lower = topicName.toLocaleLowerCase("tr-TR");
  return ALES_VERBAL_KEYWORDS.some((kw) => lower.includes(kw));
}

export default function HomePage() {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);

  // Kullanıcı Akademik Hedef Profili & Modal State'i
  const [academicProfile, setAcademicProfile] = useState<AcademicGoalProfile>(DEFAULT_ACADEMIC_PROFILE);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [draftProfile, setDraftProfile] = useState<AcademicGoalProfile>(DEFAULT_ACADEMIC_PROFILE);
  const [profileSavedToast, setProfileSavedToast] = useState(false);

  // Auth formu
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [authError, setAuthError] = useState("");

  // Uygulama sekmeleri
  const [activeTab, setActiveTab] = useState<"dashboard" | "attempts_list" | "attempt" | "cards">("dashboard");

  // Veriler
  const [myExams, setMyExams] = useState<ExamProfile[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [allAnalytics, setAllAnalytics] = useState<Record<number, AnalyticsData>>({});
  const [attemptsByExam, setAttemptsByExam] = useState<Record<number, ExamAttemptItem[]>>({});
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);
  const [dueCards, setDueCards] = useState<ReviewCard[]>([]);
  const [allCards, setAllCards] = useState<ReviewCard[]>([]);
  const [isInitializing, setIsInitializing] = useState(false);

  // Yüksek Lisans Yerleştirme Puanı Simülatörü State'leri
  const [gpa100, setGpa100] = useState<number>(82);
  const [targetGradScore, setTargetGradScore] = useState<number>(80);
  const [alesWeight, setAlesWeight] = useState<number>(50);
  const [ydsWeight, setYdsWeight] = useState<number>(20);
  const [gpaWeight, setGpaWeight] = useState<number>(30);

  // Deneme girişi
  const [attemptInputs, setAttemptInputs] = useState<Record<number, { correct: number; wrong: number; empty: number }>>({});
  const [durationUsed, setDurationUsed] = useState<number>(150);
  const [attemptSuccess, setAttemptSuccess] = useState("");
  const [weakTopicsFromAttempt, setWeakTopicsFromAttempt] = useState<
    { topicId: number; topicName: string; wrong: number }[]
  >([]);
  const [autoCardCreatedMessage, setAutoCardCreatedMessage] = useState("");

  // Deneme Seti Bazlı Tekrar Kartları State'leri
  const [manualDeckCount, setManualDeckCount] = useState<number>(1);
  const [selectedDeckAttemptNumber, setSelectedDeckAttemptNumber] = useState<number>(1);
  const [cardSubView, setCardSubView] = useState<"study" | "library">("study");
  const [practiceScope, setPracticeScope] = useState<"due" | "all">("all");
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<number | "ALL">("ALL");
  const [currentCardIndex, setCurrentCardIndex] = useState<number>(0);
  const [isCardFlipped, setIsCardFlipped] = useState<boolean>(false);
  const [completedReviewsCount, setCompletedReviewsCount] = useState<number>(0);
  const [cardTopicId, setCardTopicId] = useState<number | "">("");
  const [frontContent, setFrontContent] = useState("");
  const [backContent, setBackContent] = useState("");
  const [errorReason, setErrorReason] = useState("Bilgi Eksikliği");

  // Kart Düzenleme State'leri
  const [editingCardId, setEditingCardId] = useState<number | null>(null);
  const [editFrontContent, setEditFrontContent] = useState("");
  const [editBackContent, setEditBackContent] = useState("");
  const [editTopicId, setEditTopicId] = useState<number>(0);
  const [editErrorReason, setEditErrorReason] = useState("Bilgi Eksikliği");

  useEffect(() => {
    const saved = localStorage.getItem("token");
    if (saved) setToken(saved);
  }, []);

  useEffect(() => {
    if (user?.email) {
      const storageKey = `academic_goal_profile_${user.email}`;
      const savedProfile = localStorage.getItem(storageKey);
      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile);
          const merged = { ...DEFAULT_ACADEMIC_PROFILE, ...parsed };
          setAcademicProfile(merged);
          setDraftProfile(merged);
        } catch {
          // Hatalı JSON durumunda varsayılanı koru
        }
      }
    }
  }, [user]);

  const handleOpenProfileModal = () => {
    setDraftProfile(academicProfile);
    setProfileSavedToast(false);
    setIsProfileModalOpen(true);
  };

  const handleSaveAcademicProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setAcademicProfile(draftProfile);
    if (user?.email) {
      localStorage.setItem(`academic_goal_profile_${user.email}`, JSON.stringify(draftProfile));
    }
    setProfileSavedToast(true);
    setTimeout(() => {
      setIsProfileModalOpen(false);
      setProfileSavedToast(false);
    }, 600);
  };

  const refreshCards = useCallback(async () => {
    try {
      const [dueData, allData] = await Promise.all([
        apiFetch("/study-deck/due"),
        apiFetch("/study-deck/cards"),
      ]);
      setDueCards(dueData);
      setAllCards(allData);
      setIsCardFlipped(false);
    } catch {
      setDueCards([]);
      setAllCards([]);
    }
  }, []);

  const fetchAttemptsForExam = useCallback(async (examId: number) => {
    try {
      const list: ExamAttemptItem[] = await apiFetch(`/attempts/${examId}`);
      setAttemptsByExam((prev) => ({ ...prev, [examId]: list }));
      return list;
    } catch {
      return [];
    }
  }, []);

  const loadAllData = useCallback(async () => {
    try {
      const [meData, tplData, examsData] = await Promise.all([
        apiFetch("/auth/me"),
        apiFetch("/exams/templates"),
        apiFetch("/exams/"),
      ]);
      setUser(meData);
      await refreshCards();

      let finalExams: ExamProfile[] = [...examsData];

      // Eksik olan herhangi bir şablon (örneğin yeni eklenen YÖKDİL) varsa kullanıcıya otomatik klonla
      const existingTitles = new Set(finalExams.map((e) => getExamDisplayLabel(e.title).toUpperCase()));
      const missingTemplates = (tplData as ExamProfile[]).filter(
        (tpl) => !existingTitles.has(getExamDisplayLabel(tpl.title).toUpperCase())
      );

      if (missingTemplates.length > 0) {
        setIsInitializing(true);
        for (const tpl of missingTemplates) {
          const created = await apiFetch(`/exams/templates/${tpl.id}/clone`, { method: "POST" });
          finalExams.push(created);
        }
        setIsInitializing(false);
      }

      setMyExams(finalExams);

      const analyticsMap: Record<number, AnalyticsData> = {};
      const attemptsMap: Record<number, ExamAttemptItem[]> = {};

      await Promise.all(
        finalExams.map(async (ex) => {
          try {
            const [anData, attList] = await Promise.all([
              apiFetch(`/analytics/exam/${ex.id}`),
              apiFetch(`/attempts/${ex.id}`),
            ]);
            analyticsMap[ex.id] = anData;
            attemptsMap[ex.id] = attList;
          } catch {
            // Henüz deneme yoksa göz ardı et
          }
        })
      );

      setAllAnalytics(analyticsMap);
      setAttemptsByExam(attemptsMap);

      if (finalExams.length > 0 && !selectedExamId) {
        const firstId = finalExams[0].id;
        setSelectedExamId(firstId);
        const firstAttempts = attemptsMap[firstId] || [];
        if (firstAttempts.length > 0) {
          setSelectedAttemptId(firstAttempts[firstAttempts.length - 1].id);
        }
      }
    } catch {
      localStorage.removeItem("token");
      setToken(null);
    }
  }, [selectedExamId, refreshCards]);

  useEffect(() => {
    if (token) {
      loadAllData();
    }
  }, [token, loadAllData]);

  const loadAnalytics = useCallback(async (examId: number) => {
    try {
      const data = await apiFetch(`/analytics/exam/${examId}`);
      setAnalytics(data);
      setAllAnalytics((prev) => ({ ...prev, [examId]: data }));
    } catch {
      setAnalytics(null);
    }
  }, []);

  useEffect(() => {
    if (token && selectedExamId) {
      loadAnalytics(selectedExamId);
      setSelectedTopicFilter("ALL");
      setCurrentCardIndex(0);
      setIsCardFlipped(false);
      setEditingCardId(null);

      const existingAttempts = attemptsByExam[selectedExamId] || [];
      if (existingAttempts.length > 0) {
        setSelectedAttemptId(existingAttempts[existingAttempts.length - 1].id);
      } else {
        setSelectedAttemptId(null);
      }

      const currentExam = myExams.find((e) => e.id === selectedExamId);
      if (currentExam) {
        setDurationUsed(currentExam.duration_minutes);
        const initInputs: Record<number, { correct: number; wrong: number; empty: number }> = {};
        currentExam.topics.forEach((t) => {
          initInputs[t.id] = { correct: 0, wrong: 0, empty: t.question_count };
        });
        setAttemptInputs(initInputs);
        if (currentExam.topics.length > 0) setCardTopicId(currentExam.topics[0].id);
      }
    }
  }, [token, selectedExamId, myExams, loadAnalytics, attemptsByExam]);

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

  const handleTopicInputChange = (
    topicId: number,
    totalQuestions: number,
    field: "correct" | "wrong",
    rawValue: number
  ) => {
    const safeVal = Math.max(0, Math.min(totalQuestions, rawValue));
    const current = attemptInputs[topicId] || { correct: 0, wrong: 0, empty: totalQuestions };
    const otherField = field === "correct" ? "wrong" : "correct";
    const otherVal = Math.min(current[otherField], totalQuestions - safeVal);
    const emptyVal = Math.max(0, totalQuestions - safeVal - otherVal);

    setAttemptInputs({
      ...attemptInputs,
      [topicId]: {
        correct: field === "correct" ? safeVal : otherVal,
        wrong: field === "wrong" ? safeVal : otherVal,
        empty: emptyVal,
      },
    });
  };

  const handleSubmitAttempt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedExamId) return;
    const currentExam = myExams.find((ex) => ex.id === selectedExamId);

    const breakdowns = Object.entries(attemptInputs).map(([topicId, counts]) => ({
      topic_id: Number(topicId),
      correct_count: Number(counts.correct),
      wrong_count: Number(counts.wrong),
      empty_count: Number(counts.empty),
    }));

    const res: ExamAttemptItem = await apiFetch("/attempts/", {
      method: "POST",
      body: JSON.stringify({
        exam_profile_id: selectedExamId,
        duration_used_minutes: Number(durationUsed),
        breakdowns,
      }),
    });

    if (currentExam) {
      const weakOnes = currentExam.topics
        .map((t) => ({
          topicId: t.id,
          topicName: t.name,
          wrong: attemptInputs[t.id]?.wrong || 0,
        }))
        .filter((item) => item.wrong > 0)
        .sort((a, b) => b.wrong - a.wrong);
      setWeakTopicsFromAttempt(weakOnes);
      setAutoCardCreatedMessage("");

      const resetInputs: Record<number, { correct: number; wrong: number; empty: number }> = {};
      currentExam.topics.forEach((t) => {
        resetInputs[t.id] = { correct: 0, wrong: 0, empty: t.question_count };
      });
      setAttemptInputs(resetInputs);
    }

    const updatedList = await fetchAttemptsForExam(selectedExamId);
    await loadAnalytics(selectedExamId);
    setSelectedAttemptId(res.id);
    setSelectedDeckAttemptNumber(Math.max(1, updatedList.length));
    setAttemptSuccess(`Deneme kaydedildi! Toplam Net: ${res.total_net} | Tahmini Puan: ${res.estimated_score}`);
  };

  const handleCreateCardsFromSpecificAttempt = async (attempt: ExamAttemptItem) => {
    if (!activeExam) return;
    const wrongTopics = attempt.breakdowns.filter((b) => b.wrong_count > 0);
    if (wrongTopics.length === 0) return;

    const attemptOrder = (attemptsByExam[activeExam.id] || []).findIndex((a) => a.id === attempt.id) + 1;

    for (const item of wrongTopics) {
      const tName = topicNameById[item.topic_id] || "Konu";
      await apiFetch("/study-deck/cards", {
        method: "POST",
        body: JSON.stringify({
          topic_id: item.topic_id,
          front_content: `${tName} — ${attemptOrder}. Denemede ${item.wrong_count} yanlış yapılan soru tipini tekrar et`,
          back_content: `${attemptOrder}. Denemedeki ${tName} yanlışlarını çöz, temel kural ve kalıpları gözden geçir.`,
          error_reason: `[D${attemptOrder}] Bilgi Eksikliği`,
        }),
      });
    }
    await refreshCards();
    setSelectedDeckAttemptNumber(attemptOrder);
    setAutoCardCreatedMessage(
      `${attemptOrder}. Denemedeki ${wrongTopics.length} hatalı konu, ${attemptOrder}. Deneme Tekrar Kartlarına eklendi!`
    );
  };

  const handleCreateCardsFromWeakTopics = async () => {
    if (weakTopicsFromAttempt.length === 0 || !selectedExamId) return;
    const attemptOrder = Math.max(1, (attemptsByExam[selectedExamId] || []).length);

    for (const item of weakTopicsFromAttempt) {
      await apiFetch("/study-deck/cards", {
        method: "POST",
        body: JSON.stringify({
          topic_id: item.topicId,
          front_content: `${item.topicName} — ${attemptOrder}. Denemede ${item.wrong} yanlış yapılan soru tipini tekrar et`,
          back_content: `${item.topicName} konusundaki hatalı soruları çöz, temel kural ve kalıpları gözden geçir.`,
          error_reason: `[D${attemptOrder}] Bilgi Eksikliği`,
        }),
      });
    }
    await refreshCards();
    setSelectedDeckAttemptNumber(attemptOrder);
    setAutoCardCreatedMessage(
      `${weakTopicsFromAttempt.length} zayıf konu, ${attemptOrder}. Deneme Tekrar Kartlarına eklendi!`
    );
    setWeakTopicsFromAttempt([]);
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
        error_reason: `[D${selectedDeckAttemptNumber}] ${errorReason}`,
      }),
    });
    setFrontContent("");
    setBackContent("");
    setCurrentCardIndex(0);
    await refreshCards();
  };

  const handleStartEditCard = (card: ReviewCard, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const { cleanReason } = parseCardMeta(card.error_reason);
    setEditingCardId(card.id);
    setEditFrontContent(card.front_content);
    setEditBackContent(card.back_content);
    setEditTopicId(card.topic_id);
    setEditErrorReason(cleanReason || "Bilgi Eksikliği");
  };

  const handleSaveEditCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCardId || !editFrontContent.trim() || !editBackContent.trim()) return;

    const targetCard = allCards.find((c) => c.id === editingCardId);
    const attemptIdx = targetCard ? parseCardMeta(targetCard.error_reason).attemptIndex : selectedDeckAttemptNumber;

    await apiFetch(`/study-deck/cards/${editingCardId}`, {
      method: "PATCH",
      body: JSON.stringify({
        topic_id: Number(editTopicId),
        front_content: editFrontContent.trim(),
        back_content: editBackContent.trim(),
        error_reason: `[D${attemptIdx}] ${editErrorReason}`,
      }),
    });

    setEditingCardId(null);
    await refreshCards();
  };

  const handleDeleteCard = async (cardId: number) => {
    if (editingCardId === cardId) setEditingCardId(null);
    await apiFetch(`/study-deck/cards/${cardId}`, { method: "DELETE" });
    await refreshCards();
  };

  const handleResetAllCards = async () => {
    if (!window.confirm("Tüm tekrar kartları veritabanından silinecek ve sayaçlar sıfırlanacak. Onaylıyor musun?")) {
      return;
    }
    await apiFetch("/study-deck/cards", { method: "DELETE" });
    setEditingCardId(null);
    setCurrentCardIndex(0);
    setCompletedReviewsCount(0);
    setManualDeckCount(1);
    setSelectedDeckAttemptNumber(1);
    await refreshCards();
  };

  const handleGradeCard = async (cardId: number, quality: number) => {
    await apiFetch(`/study-deck/cards/${cardId}/review`, {
      method: "POST",
      body: JSON.stringify({ quality }),
    });
    setCompletedReviewsCount((prev) => prev + 1);
    await refreshCards();
    if (practiceScope === "all" && examAllCards.length > 0) {
      setCurrentCardIndex((prev) => (prev + 1) % examAllCards.length);
    } else {
      setCurrentCardIndex(0);
    }
  };

  const activeExam = myExams.find((e) => e.id === selectedExamId);
  const alesExam = myExams.find((e) => e.title.toUpperCase().includes("ALES"));
  const ydsExam = myExams.find((e) => e.title.toUpperCase().includes("YDS"));
  const yokdilExam = myExams.find((e) => getExamDisplayLabel(e.title) === "YÖKDİL");

  const activeExamTopicIds = useMemo(() => {
    if (!activeExam) return new Set<number>();
    return new Set(activeExam.topics.map((t) => t.id));
  }, [activeExam]);

  const topicNameById = useMemo(() => {
    const map: Record<number, string> = {};
    myExams.forEach((ex) => {
      ex.topics.forEach((t) => {
        map[t.id] = t.name;
      });
    });
    return map;
  }, [myExams]);

  const deckAttemptFolders = useMemo(() => {
    const alesList = alesExam ? attemptsByExam[alesExam.id] || [] : [];
    const ydsList = ydsExam ? attemptsByExam[ydsExam.id] || [] : [];
    const yokdilList = yokdilExam ? attemptsByExam[yokdilExam.id] || [] : [];

    let maxCardAttemptNum = 0;
    allCards.forEach((c) => {
      const { attemptIndex } = parseCardMeta(c.error_reason);
      if (attemptIndex > maxCardAttemptNum) maxCardAttemptNum = attemptIndex;
    });

    const totalSets = Math.max(
      1,
      manualDeckCount,
      alesList.length,
      ydsList.length,
      yokdilList.length,
      maxCardAttemptNum
    );

    const alesTopicIds = new Set(alesExam?.topics.map((t) => t.id) || []);
    const ydsTopicIds = new Set(ydsExam?.topics.map((t) => t.id) || []);
    const yokdilTopicIds = new Set(yokdilExam?.topics.map((t) => t.id) || []);

    return Array.from({ length: totalSets }, (_, idx) => {
      const attemptNum = idx + 1;
      const alesAtt = alesList[idx] || null;
      const ydsAtt = ydsList[idx] || null;
      const yokdilAtt = yokdilList[idx] || null;

      let alesSay = { d: 0, y: 0, b: 0, net: 0 };
      let alesSoz = { d: 0, y: 0, b: 0, net: 0 };

      if (alesAtt && alesExam) {
        alesAtt.breakdowns.forEach((b) => {
          const tName = topicNameById[b.topic_id] || "";
          if (isAlesVerbalTopic(tName)) {
            alesSoz.d += b.correct_count;
            alesSoz.y += b.wrong_count;
            alesSoz.b += b.empty_count;
          } else {
            alesSay.d += b.correct_count;
            alesSay.y += b.wrong_count;
            alesSay.b += b.empty_count;
          }
        });
        alesSay.net = Number((alesSay.d - alesSay.y * 0.25).toFixed(2));
        alesSoz.net = Number((alesSoz.d - alesSoz.y * 0.25).toFixed(2));
      }

      const cardsInThisSet = allCards.filter(
        (c) => parseCardMeta(c.error_reason).attemptIndex === attemptNum
      );
      const alesCardCount = cardsInThisSet.filter((c) => alesTopicIds.has(c.topic_id)).length;
      const ydsCardCount = cardsInThisSet.filter((c) => ydsTopicIds.has(c.topic_id)).length;
      const yokdilCardCount = cardsInThisSet.filter((c) => yokdilTopicIds.has(c.topic_id)).length;

      return {
        attemptNum,
        alesAtt,
        ydsAtt,
        yokdilAtt,
        alesSay,
        alesSoz,
        alesCardCount,
        ydsCardCount,
        yokdilCardCount,
      };
    });
  }, [alesExam, ydsExam, yokdilExam, attemptsByExam, allCards, topicNameById, manualDeckCount]);

  const examDueCards = useMemo(() => {
    return dueCards.filter((card) => {
      if (!activeExamTopicIds.has(card.topic_id)) return false;
      if (parseCardMeta(card.error_reason).attemptIndex !== selectedDeckAttemptNumber) return false;
      if (selectedTopicFilter !== "ALL" && card.topic_id !== selectedTopicFilter) return false;
      return true;
    });
  }, [dueCards, activeExamTopicIds, selectedDeckAttemptNumber, selectedTopicFilter]);

  const examAllCards = useMemo(() => {
    return allCards.filter((card) => {
      if (!activeExamTopicIds.has(card.topic_id)) return false;
      if (parseCardMeta(card.error_reason).attemptIndex !== selectedDeckAttemptNumber) return false;
      if (selectedTopicFilter !== "ALL" && card.topic_id !== selectedTopicFilter) return false;
      return true;
    });
  }, [allCards, activeExamTopicIds, selectedDeckAttemptNumber, selectedTopicFilter]);

  const studyDeckList = practiceScope === "due" ? examDueCards : examAllCards;

  const setCountByExamId = useMemo(() => {
    const counts: Record<number, number> = {};
    myExams.forEach((ex) => {
      const tIds = new Set(ex.topics.map((t) => t.id));
      counts[ex.id] = allCards.filter(
        (c) =>
          tIds.has(c.topic_id) &&
          parseCardMeta(c.error_reason).attemptIndex === selectedDeckAttemptNumber
      ).length;
    });
    return counts;
  }, [myExams, allCards, selectedDeckAttemptNumber]);

  const totalAllExamsAttempts = useMemo(() => {
    return Object.values(attemptsByExam).reduce((acc, list) => acc + list.length, 0);
  }, [attemptsByExam]);

  const activeExamAttempts = useMemo(() => {
    if (!selectedExamId) return [];
    return attemptsByExam[selectedExamId] || [];
  }, [attemptsByExam, selectedExamId]);

  const selectedAttemptDetail = useMemo(() => {
    if (activeExamAttempts.length === 0) return null;
    return (
      activeExamAttempts.find((a) => a.id === selectedAttemptId) ||
      activeExamAttempts[activeExamAttempts.length - 1]
    );
  }, [activeExamAttempts, selectedAttemptId]);

  // GİRİŞ / KAYIT EKRANI
  if (!token) {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-950 via-slate-950 to-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-slate-900/90 backdrop-blur border border-indigo-500/30 rounded-2xl p-8 shadow-2xl shadow-indigo-950/50">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border border-indigo-400/40 rounded-xl text-indigo-300">
              <GraduationCap className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-white via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                Lisansüstü Sınav Asistanı
              </h1>
              <p className="text-xs text-slate-400">ALES, YDS &amp; YÖKDİL Ortak Performans ve SM-2 Platformu</p>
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
              className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg font-medium text-sm transition cursor-pointer shadow-lg shadow-indigo-600/25"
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

  const latestAlesScore = alesExam && allAnalytics[alesExam.id] ? allAnalytics[alesExam.id].latest_score : 0;
  const latestYdsScore = ydsExam && allAnalytics[ydsExam.id] ? allAnalytics[ydsExam.id].latest_score : 0;
  const latestYokdilScore = yokdilExam && allAnalytics[yokdilExam.id] ? allAnalytics[yokdilExam.id].latest_score : 0;

  // Simülatörde kullanıcının seçtiği dil sınavı veya en yüksek dil puanı esas alınır
  const preferredLangIsYokdil = academicProfile.languageExamTrack.toUpperCase().includes("YÖKDİL");
  const effectiveLangScore = preferredLangIsYokdil
    ? latestYokdilScore || latestYdsScore
    : latestYdsScore || latestYokdilScore;

  const isActiveExamAles = activeExam?.title.toUpperCase().includes("ALES");
  const customExamTargetScore = isActiveExamAles
    ? academicProfile.alesTargetScore
    : academicProfile.ydsTargetScore;
  const customPointsNeeded = analytics
    ? Math.max(0, Number((customExamTargetScore - analytics.latest_score).toFixed(2)))
    : customExamTargetScore;

  const compositeGradScore = Number(
    (
      (latestAlesScore * alesWeight) / 100 +
      (effectiveLangScore * ydsWeight) / 100 +
      (gpa100 * gpaWeight) / 100
    ).toFixed(2)
  );
  const gradScoreGap = Math.max(0, Number((targetGradScore - compositeGradScore).toFixed(2)));

  const safeCardIndex = studyDeckList.length > 0 ? Math.min(currentCardIndex, studyDeckList.length - 1) : 0;
  const currentCard = studyDeckList[safeCardIndex];

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-indigo-950/50 via-slate-950 to-slate-950 text-slate-100">
      {/* ÜST MENÜ */}
      <header className="border-b border-indigo-500/20 bg-slate-900/80 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-indigo-500/25 to-purple-500/25 border border-indigo-400/30 rounded-xl">
              <GraduationCap className="w-6 h-6 text-indigo-300" />
            </div>
            <div>
              <span className="font-bold tracking-tight block leading-none bg-gradient-to-r from-white via-indigo-200 to-purple-200 bg-clip-text text-transparent">
                Lisansüstü Sınav Asistanı
              </span>
              <span className="text-[11px] text-slate-400">
                Toplam <strong className="text-slate-200">{totalAllExamsAttempts}</strong> Deneme •{" "}
                <span className="text-indigo-300 font-medium">{academicProfile.alesTrack}</span> •{" "}
                <span className="text-amber-300 font-medium">{academicProfile.languageExamTrack.split(" ")[0]}</span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* HIZLI SINAV GEÇİŞ BUTONLARI (YDS / YÖKDİL / ALES - RENKLİ) */}
            <div className="flex bg-slate-950/90 p-1 rounded-xl border border-slate-800 gap-1">
              {myExams.map((exam) => {
                const isSelected = exam.id === selectedExamId;
                const count = (attemptsByExam[exam.id] || []).length;
                const theme = getExamTheme(exam.title);
                return (
                  <button
                    key={exam.id}
                    onClick={() => setSelectedExamId(exam.id)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer ${
                      isSelected ? theme.activeBtn : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                    }`}
                  >
                    <span>{getExamDisplayLabel(exam.title)}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded text-[10px] ${
                        isSelected ? theme.badge : "bg-slate-800 text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* TIKLANABİLİR KULLANICI PROFİLİ BUTONU */}
            <button
              type="button"
              onClick={handleOpenProfileModal}
              className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-slate-900 to-indigo-950/60 hover:from-slate-800 hover:to-indigo-900/60 border border-indigo-500/30 rounded-xl text-xs transition cursor-pointer"
              title="Akademik Hedef & Profil Ayarlarını Düzenle"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white flex items-center justify-center font-bold text-[11px] shadow">
                {user?.full_name ? user.full_name.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="text-slate-200 font-medium hidden sm:inline">{user?.full_name}</span>
              <UserCog className="w-3.5 h-3.5 text-indigo-300" />
            </button>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition cursor-pointer"
              title="Çıkış Yap"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4 ANA SEKME */}
        <nav className="max-w-6xl mx-auto px-4 flex gap-2 overflow-x-auto pb-2.5">
          {[
            { id: "dashboard", label: "Genel Performans & Yerleştirme", icon: BarChart3 },
            {
              id: "attempts_list",
              label: `Denemelerim & Bireysel Analiz (${activeExamAttempts.length})`,
              icon: FileSpreadsheet,
            },
            { id: "attempt", label: "Yeni Deneme Ekle", icon: PlusCircle },
            {
              id: "cards",
              label: `Deneme Tekrar Kartları (${allCards.length})`,
              icon: BookOpen,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setAttemptSuccess("");
                  setWeakTopicsFromAttempt([]);
                  setAutoCardCreatedMessage("");
                  setEditingCardId(null);
                  setActiveTab(tab.id as typeof activeTab);
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md shadow-indigo-600/20"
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

      {/* PROFİL & AKADEMİK HEDEFLER MODALI */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-gradient-to-b from-slate-900 to-slate-950 border border-indigo-500/40 rounded-2xl p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
              <div className="flex items-center gap-2.5">
                <div className="p-2.5 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border border-indigo-400/30 rounded-xl text-indigo-300">
                  <UserCog className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base">Aday Profili &amp; Lisansüstü Hedeflerim</h3>
                  <p className="text-xs text-slate-400">
                    {user?.full_name} • {user?.email}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsProfileModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveAcademicProfile} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Hedef Üniversite / Enstitü</label>
                <input
                  type="text"
                  required
                  value={draftProfile.targetUniversity}
                  onChange={(e) => setDraftProfile({ ...draftProfile, targetUniversity: e.target.value })}
                  placeholder="Örn: Selçuk Üniversitesi / İTÜ / ODTÜ"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">Hedef Bölüm / Anabilim Dalı</label>
                  <input
                    type="text"
                    required
                    value={draftProfile.targetDepartment}
                    onChange={(e) => setDraftProfile({ ...draftProfile, targetDepartment: e.target.value })}
                    placeholder="Örn: Bilgisayar Mühendisliği"
                    className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Program Türü</label>
                  <select
                    value={draftProfile.programType}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        programType: e.target.value as AcademicGoalProfile["programType"],
                      })
                    }
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Tezli Yüksek Lisans">Tezli Yüksek Lisans</option>
                    <option value="Tezsiz Yüksek Lisans">Tezsiz Yüksek Lisans</option>
                    <option value="Doktora">Doktora</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">ALES Puan Türü</label>
                  <select
                    value={draftProfile.alesTrack}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        alesTrack: e.target.value as AcademicGoalProfile["alesTrack"],
                      })
                    }
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="ALES Sayısal (SAY)">ALES Sayısal (SAY)</option>
                    <option value="ALES Eşit Ağırlık (EA)">ALES Eşit Ağırlık (EA)</option>
                    <option value="ALES Sözel (SÖZ)">ALES Sözel (SÖZ)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Tercih Edilen Dil Sınavı (YDS / YÖKDİL)</label>
                  <select
                    value={draftProfile.languageExamTrack}
                    onChange={(e) =>
                      setDraftProfile({
                        ...draftProfile,
                        languageExamTrack: e.target.value as AcademicGoalProfile["languageExamTrack"],
                      })
                    }
                    className="w-full px-3 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 focus:outline-none focus:border-amber-500"
                  >
                    <option value="YÖKDİL Fen Bilimleri">YÖKDİL Fen Bilimleri (80 Soru)</option>
                    <option value="YÖKDİL Sağlık Bilimleri">YÖKDİL Sağlık Bilimleri (80 Soru)</option>
                    <option value="YÖKDİL Sosyal Bilimler">YÖKDİL Sosyal Bilimler (80 Soru)</option>
                    <option value="YDS (Yabancı Dil Bilgisi Seviye Tespit Sınavı)">YDS (80 Soru)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl">
                  <label className="block text-indigo-300 mb-1">ALES Hedef Puanın</label>
                  <input
                    type="number"
                    min={50}
                    max={100}
                    step="0.5"
                    required
                    value={draftProfile.alesTargetScore}
                    onChange={(e) => setDraftProfile({ ...draftProfile, alesTargetScore: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 border border-indigo-500/40 rounded-lg text-base font-bold text-indigo-300"
                  />
                </div>

                <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-xl">
                  <label className="block text-emerald-300 mb-1">YDS / YÖKDİL Hedef Puanın</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="1.25"
                    required
                    value={draftProfile.ydsTargetScore}
                    onChange={(e) => setDraftProfile({ ...draftProfile, ydsTargetScore: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 border border-emerald-500/40 rounded-lg text-base font-bold text-emerald-300"
                  />
                </div>
              </div>

              {profileSavedToast && (
                <div className="p-2.5 bg-emerald-950/70 border border-emerald-700 text-emerald-300 rounded-xl flex items-center gap-2 font-medium">
                  <Check className="w-4 h-4" />
                  <span>Profilin ve hedeflerin ana sayfaya yansıtıldı!</span>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-xs font-medium cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-xs font-semibold cursor-pointer shadow"
                >
                  Hedefleri Kaydet ve Uygula
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <main className="max-w-6xl mx-auto px-4 py-8">
        {isInitializing && (
          <div className="bg-slate-900 border border-indigo-500/30 rounded-2xl p-8 text-center text-sm text-indigo-300">
            ALES, YDS ve YÖKDİL çalışma profillerin hazırlanıyor...
          </div>
        )}

        {/* 1. SEKME: GENEL PERFORMANS & YERLEŞTİRME SİMÜLATÖRÜ */}
        {!isInitializing && activeTab === "dashboard" && (
          <div className="space-y-6">
            {/* RENKLİ AKADEMİK HEDEF KİMLİK KARTI */}
            <div className="bg-gradient-to-r from-indigo-950/70 via-slate-900 to-purple-950/50 border border-indigo-500/40 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-indigo-950/20">
              <div className="flex flex-wrap items-center gap-4">
                <div className="p-3 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 border border-indigo-400/40 rounded-xl text-indigo-300">
                  <Building2 className="w-6 h-6" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-white">{academicProfile.targetUniversity}</span>
                    <span className="px-2.5 py-0.5 bg-indigo-500/20 text-indigo-200 border border-indigo-400/40 rounded-md text-xs font-semibold">
                      {academicProfile.targetDepartment} • {academicProfile.programType}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                    <span className="flex items-center gap-1 text-amber-300 font-semibold">
                      <Compass className="w-3.5 h-3.5" />
                      {academicProfile.alesTrack}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span className="flex items-center gap-1 text-emerald-300 font-semibold">
                      <Languages className="w-3.5 h-3.5" />
                      {academicProfile.languageExamTrack}
                    </span>
                    <span className="text-slate-600">•</span>
                    <span>
                      Hedefler: ALES <strong className="text-indigo-300">{academicProfile.alesTargetScore}</strong> / Dil{" "}
                      <strong className="text-emerald-300">{academicProfile.ydsTargetScore}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleOpenProfileModal}
                className="px-4 py-2 bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-400/40 rounded-xl text-xs font-semibold text-indigo-200 flex items-center gap-1.5 cursor-pointer transition"
              >
                <UserCog className="w-3.5 h-3.5" />
                Hedeflerimi Düzenle
              </button>
            </div>

            {/* YÜKSEK LİSANS YERLEŞTİRME PUANI SİMÜLATÖRÜ */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950/35 to-emerald-950/25 border border-indigo-500/35 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-2.5">
                  <div className="p-2.5 bg-gradient-to-br from-emerald-500/25 to-indigo-500/25 border border-emerald-400/30 rounded-xl text-emerald-300">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-semibold text-base text-white">Yüksek Lisans Başvuru Puanı Simülatörü</h2>
                    <p className="text-xs text-slate-400">
                      {academicProfile.alesTrack} ve {academicProfile.languageExamTrack.split(" ")[0]} sonuçların ile
                      lisans ortalamanı anlık birleştirir.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-slate-950/90 border border-indigo-500/30 px-4 py-2.5 rounded-xl">
                  <div>
                    <div className="text-[11px] text-slate-400">Güncel Yerleştirme Puanın</div>
                    <div className="text-2xl font-extrabold bg-gradient-to-r from-indigo-300 to-emerald-300 bg-clip-text text-transparent">
                      {compositeGradScore}
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800" />
                  <div>
                    <div className="text-[11px] text-slate-400">Hedef ({targetGradScore}) Farkı</div>
                    <div className={`text-sm font-semibold ${gradScoreGap === 0 ? "text-emerald-400" : "text-amber-400"}`}>
                      {gradScoreGap === 0 ? "Hedefe Ulaşıldı!" : `-${gradScoreGap} puan`}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs">
                <div className="bg-slate-950/80 border border-indigo-500/25 p-3 rounded-xl">
                  <span className="text-indigo-300 block mb-1">Son ALES (%{alesWeight})</span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-bold text-white">{latestAlesScore || "Girilmedi"}</span>
                    <span className="text-[11px] text-indigo-400">Hedef: {academicProfile.alesTargetScore}</span>
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-emerald-500/25 p-3 rounded-xl">
                  <span className="text-emerald-300 block mb-1">
                    Son {academicProfile.languageExamTrack.split(" ")[0]} (%{ydsWeight})
                  </span>
                  <div className="flex items-baseline justify-between">
                    <span className="text-base font-bold text-white">{effectiveLangScore || "Girilmedi"}</span>
                    <span className="text-[11px] text-emerald-400">Hedef: {academicProfile.ydsTargetScore}</span>
                  </div>
                </div>

                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                  <label className="text-slate-400 block mb-1">Lisans GNO (100&apos;lük)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={gpa100}
                    onChange={(e) => setGpa100(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="bg-slate-950/80 border border-slate-800 p-3 rounded-xl">
                  <label className="text-slate-400 block mb-1">Hedef Yerleştirme</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={targetGradScore}
                    onChange={(e) => setTargetGradScore(Number(e.target.value))}
                    className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="sm:col-span-2 bg-slate-950/80 border border-slate-800 p-3 rounded-xl space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Özel Ağırlık Oranları (%)</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        alesWeight + ydsWeight + gpaWeight === 100
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : "bg-rose-500/20 text-rose-400 border border-rose-500/40"
                      }`}
                    >
                      Toplam: %{alesWeight + ydsWeight + gpaWeight}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">ALES %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={alesWeight}
                        onChange={(e) => setAlesWeight(Math.max(0, Math.min(100, Number(e.target.value))))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">Dil %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={ydsWeight}
                        onChange={(e) => setYdsWeight(Math.max(0, Math.min(100, Number(e.target.value))))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400 block mb-0.5">GNO %</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={gpaWeight}
                        onChange={(e) => setGpaWeight(Math.max(0, Math.min(100, Number(e.target.value))))}
                        className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold text-center focus:outline-none focus:border-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* SEÇİLİ SINAVIN ÖZET KARTLARI (RENKLİ ÜST VURGULU) */}
            {analytics && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-slate-900/90 border border-slate-800 border-t-2 border-t-indigo-500 p-5 rounded-xl shadow-md">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                      <span>{getExamDisplayLabel(analytics.exam_title)} SON PUAN</span>
                      <Target className="w-4 h-4 text-indigo-400" />
                    </div>
                    <div className="text-2xl font-bold text-white">{analytics.latest_score}</div>
                    <div className="text-xs text-indigo-400 mt-1">Profil Hedefin: {customExamTargetScore} puan</div>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 border-t-2 border-t-amber-500 p-5 rounded-xl shadow-md">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                      <span>PROFİL HEDEFİNE KALAN</span>
                      <AlertTriangle className="w-4 h-4 text-amber-400" />
                    </div>
                    <div className="text-2xl font-bold text-amber-400">{customPointsNeeded}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {customPointsNeeded === 0 ? "Hedef puana ulaşıldı!" : "Puan artışı gerekiyor"}
                    </div>
                  </div>

                  <div
                    onClick={() => setActiveTab("attempts_list")}
                    className="bg-slate-900/90 hover:bg-slate-800/80 border border-slate-800 border-t-2 border-t-emerald-500 p-5 rounded-xl cursor-pointer transition shadow-md"
                  >
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                      <span>ÇÖZÜLEN DENEME SAYISI</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <div className="text-2xl font-bold text-emerald-400">{analytics.total_attempts}</div>
                    <div className="text-xs text-emerald-300/80 mt-1">Tüm denemeleri incele →</div>
                  </div>

                  <div className="bg-slate-900/90 border border-slate-800 border-t-2 border-t-sky-500 p-5 rounded-xl shadow-md">
                    <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
                      <span>ÖNBELLEK DURUMU</span>
                      {analytics.source === "redis_cache" ? (
                        <Zap className="w-4 h-4 text-yellow-400" />
                      ) : (
                        <Database className="w-4 h-4 text-sky-400" />
                      )}
                    </div>
                    <div className="text-sm font-semibold mt-1 text-sky-300">
                      {analytics.source === "redis_cache" ? "Redis Cache Aktif" : "PostgreSQL Canlı"}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">Kümülatif performans analitiği</div>
                  </div>
                </div>

                <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-lg">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                    <div>
                      <h3 className="font-semibold text-white">
                        Tüm Denemelerin Ortak Konu Analizi (En Zayıftan En Güçlüye)
                      </h3>
                      <p className="text-xs text-slate-400">
                        Tek tek deneme analizleri için &quot;Denemelerim &amp; Bireysel Analiz&quot; sekmesine geçebilirsin.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setActiveTab("attempts_list")}
                        className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        Denemeleri Tek Tek İncele
                      </button>
                      <button
                        onClick={() => setActiveTab("attempt")}
                        className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg text-xs font-medium cursor-pointer shadow"
                      >
                        + Yeni Deneme Ekle
                      </button>
                    </div>
                  </div>

                  {analytics.total_attempts === 0 ? (
                    <div className="p-8 text-center bg-slate-950/70 border border-indigo-500/20 rounded-xl space-y-3">
                      <p className="text-sm text-slate-300">Bu sınav türü için henüz deneme kaydı girmedin.</p>
                      <button
                        onClick={() => setActiveTab("attempt")}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg text-xs font-medium cursor-pointer"
                      >
                        İlk Deneme Analizini Ekle
                      </button>
                    </div>
                  ) : (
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
                                  ? "bg-gradient-to-r from-rose-600 to-pink-500"
                                  : t.accuracy_percent < 75
                                  ? "bg-gradient-to-r from-amber-500 to-yellow-400"
                                  : "bg-gradient-to-r from-emerald-500 to-teal-400"
                              }`}
                              style={{ width: `${t.accuracy_percent}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* 2. SEKME: DENEMELERİM & HER DENEME İÇİN AYRI ANALİZ */}
        {!isInitializing && activeTab === "attempts_list" && (
          <div className="space-y-6">
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="p-3 bg-indigo-600/20 border border-indigo-500/30 rounded-xl text-indigo-400">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold">
                    {activeExam ? getExamDisplayLabel(activeExam.title) : ""} Deneme Arşivi
                  </h2>
                  <p className="text-xs text-slate-400">
                    Bu sınav türünde toplam <strong className="text-slate-200">{activeExamAttempts.length} deneme</strong>{" "}
                    (Genel toplamda <strong className="text-indigo-400">{totalAllExamsAttempts} deneme</strong>) çözdün.
                    Detaylı konu analizini görmek için bir deneme kartına tıkla.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setActiveTab("attempt")}
                className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow"
              >
                <PlusCircle className="w-4 h-4" />
                {activeExamAttempts.length + 1}. Denemeyi Ekle
              </button>
            </div>

            {activeExamAttempts.length === 0 ? (
              <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
                <FileSpreadsheet className="w-12 h-12 text-slate-600 mx-auto" />
                <h3 className="text-base font-semibold">Henüz Kayıtlı Denemen Yok</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto">
                  İlk denemeni eklediğinde burada renkli 1. Deneme kartın oluşacak ve her deneme için ayrı konu analizi
                  yapabileceksin.
                </p>
                <button
                  onClick={() => setActiveTab("attempt")}
                  className="px-5 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg text-xs font-medium cursor-pointer"
                >
                  1. Denemeyi Oluştur
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {activeExamAttempts.map((att, idx) => {
                    const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
                    const isSelected = selectedAttemptDetail?.id === att.id;
                    const formattedDate = new Date(att.attempt_date).toLocaleDateString("tr-TR", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    });

                    return (
                      <div
                        key={att.id}
                        onClick={() => {
                          setSelectedAttemptId(att.id);
                          setAutoCardCreatedMessage("");
                        }}
                        className={`rounded-2xl p-5 border bg-gradient-to-br ${palette.bg} transition-all cursor-pointer select-none ${
                          isSelected
                            ? `${palette.border} ring-2 ring-indigo-400/70 scale-[1.01] shadow-xl`
                            : "border-slate-800 hover:border-slate-700 opacity-85 hover:opacity-100"
                        }`}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${palette.badge}`}>
                            {idx + 1}. Deneme
                          </span>
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formattedDate}
                          </span>
                        </div>

                        <div className="my-3">
                          <div className="text-[11px] text-slate-400">Tahmini Puan</div>
                          <div className={`text-3xl font-extrabold ${palette.accent}`}>{att.estimated_score}</div>
                        </div>

                        <div className="pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                          <span className="text-slate-200 font-semibold">{att.total_net} Net</span>
                          <span className="text-slate-400">
                            {att.total_correct}D / {att.total_wrong}Y / {att.total_empty}B
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {selectedAttemptDetail && activeExam && (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-md text-xs font-bold">
                            {activeExamAttempts.findIndex((a) => a.id === selectedAttemptDetail.id) + 1}. Deneme Özel
                            Analizi
                          </span>
                          {selectedAttemptDetail.duration_used_minutes && (
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              Süre: {selectedAttemptDetail.duration_used_minutes} dk
                            </span>
                          )}
                        </div>
                        <h3 className="font-semibold text-base mt-2">
                          Bu Denemedeki Konu Bazlı Başarı Dağılımı
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCreateCardsFromSpecificAttempt(selectedAttemptDetail)}
                        className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-xs font-medium cursor-pointer"
                      >
                        Bu Denemedeki Yanlışları Tekrar Kartlarına Aktar
                      </button>
                    </div>

                    {autoCardCreatedMessage && (
                      <div className="p-3 bg-indigo-950/60 border border-indigo-500/40 rounded-xl text-xs text-indigo-300 flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        <span>{autoCardCreatedMessage}</span>
                      </div>
                    )}

                    {selectedAttemptDetail.breakdowns.length === 0 ? (
                      <p className="text-xs text-slate-400">Bu deneme için konu detayı bulunamadı.</p>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {[...selectedAttemptDetail.breakdowns]
                          .map((b) => {
                            const topicMeta = activeExam.topics.find((t) => t.id === b.topic_id);
                            const totalQ = topicMeta?.question_count || b.correct_count + b.wrong_count + b.empty_count;
                            const accuracy = totalQ > 0 ? Math.round((b.correct_count / totalQ) * 100) : 0;
                            return {
                              ...b,
                              topicName: topicMeta?.name || `Konu #${b.topic_id}`,
                              totalQ,
                              accuracy,
                            };
                          })
                          .sort((a, b) => a.accuracy - b.accuracy)
                          .map((item) => (
                            <div
                              key={item.topic_id}
                              className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2"
                            >
                              <div className="flex items-center justify-between text-sm">
                                <span className="font-medium text-slate-200">{item.topicName}</span>
                                <span
                                  className={`text-xs font-bold ${
                                    item.accuracy < 50
                                      ? "text-rose-400"
                                      : item.accuracy < 75
                                      ? "text-amber-400"
                                      : "text-emerald-400"
                                  }`}
                                >
                                  %{item.accuracy} Başarı
                                </span>
                              </div>

                              <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    item.accuracy < 50
                                      ? "bg-rose-500"
                                      : item.accuracy < 75
                                      ? "bg-amber-400"
                                      : "bg-emerald-500"
                                  }`}
                                  style={{ width: `${item.accuracy}%` }}
                                />
                              </div>

                              <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
                                <span>
                                  <strong className="text-emerald-400">{item.correct_count}</strong> Doğru •{" "}
                                  <strong className="text-rose-400">{item.wrong_count}</strong> Yanlış •{" "}
                                  <strong className="text-slate-300">{item.empty_count}</strong> Boş
                                </span>
                                <span>Toplam {item.totalQ} soru</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 3. SEKME: YENİ DENEME EKLE */}
        {!isInitializing && activeTab === "attempt" && (
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
            {!activeExam ? (
              <div className="text-center py-8 text-sm text-slate-400">
                Sınav profili yükleniyor, lütfen sayfayı yenileyin.
              </div>
            ) : (
              <form onSubmit={handleSubmitAttempt} className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded-md text-xs font-bold">
                        {activeExamAttempts.length + 1}. Deneme Kaydı
                      </span>
                      <span className="text-xs text-slate-400">
                        Toplam {activeExam.topics.reduce((acc, t) => acc + t.question_count, 0)} Soru
                      </span>
                    </div>
                    <h3 className="font-semibold text-lg mt-1">
                      {getExamDisplayLabel(activeExam.title)} — Deneme Analizi Gir
                    </h3>
                    <p className="text-xs text-slate-400">
                      Doğru ve yanlış sayılarını girdiğinde boş sayısı otomatik hesaplanır.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3.5 py-2 rounded-xl">
                    <Clock className="w-4 h-4 text-indigo-400" />
                    <label className="text-xs text-slate-400">Kullanılan Süre (dk):</label>
                    <input
                      type="number"
                      min={1}
                      max={activeExam.duration_minutes}
                      value={durationUsed}
                      onChange={(e) => setDurationUsed(Number(e.target.value))}
                      className="w-16 bg-slate-900 border border-slate-700 rounded px-2 py-1 text-sm font-semibold"
                    />
                    <span className="text-xs text-slate-500">/ {activeExam.duration_minutes} dk</span>
                  </div>
                </div>

                {attemptSuccess && (
                  <div className="p-4 bg-emerald-950/70 border border-emerald-700 text-emerald-200 rounded-xl space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium">
                      <span>{attemptSuccess}</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab("attempts_list")}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                      >
                        Deneme Kartını ve Özel Analizini Gör →
                      </button>
                    </div>

                    {weakTopicsFromAttempt.length > 0 && (
                      <div className="pt-2.5 border-t border-emerald-800/60 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-emerald-300/90">
                          Yanlış yaptığın <strong>{weakTopicsFromAttempt.length} konu</strong> tespit edildi (
                          {weakTopicsFromAttempt.map((w) => w.topicName).join(", ")}).
                        </div>
                        <button
                          type="button"
                          onClick={handleCreateCardsFromWeakTopics}
                          className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-medium cursor-pointer"
                        >
                          Zayıf Konuları {activeExamAttempts.length}. Deneme Kartlarına Ekle
                        </button>
                      </div>
                    )}

                    {autoCardCreatedMessage && (
                      <div className="text-xs text-indigo-300 font-medium flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        {autoCardCreatedMessage}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activeExam.topics.map((topic) => {
                    const val = attemptInputs[topic.id] || { correct: 0, wrong: 0, empty: topic.question_count };
                    return (
                      <div
                        key={topic.id}
                        className="p-3.5 bg-slate-950/90 border border-slate-800 hover:border-slate-700 rounded-xl flex items-center justify-between gap-3 transition"
                      >
                        <div>
                          <div className="font-medium text-sm text-slate-200">{topic.name}</div>
                          <div className="text-xs text-slate-500">{topic.question_count} soru</div>
                        </div>
                        <div className="flex items-center gap-2.5 text-xs">
                          <label className="flex flex-col gap-1">
                            <span className="text-emerald-400">Doğru</span>
                            <input
                              type="number"
                              min={0}
                              max={topic.question_count}
                              value={val.correct}
                              onChange={(e) =>
                                handleTopicInputChange(topic.id, topic.question_count, "correct", Number(e.target.value))
                              }
                              className="w-14 px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-sm"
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
                                handleTopicInputChange(topic.id, topic.question_count, "wrong", Number(e.target.value))
                              }
                              className="w-14 px-2 py-1.5 bg-slate-900 border border-slate-700 rounded-md text-sm"
                            />
                          </label>
                          <label className="flex flex-col gap-1">
                            <span className="text-slate-400">Boş</span>
                            <input
                              type="number"
                              readOnly
                              value={val.empty}
                              className="w-14 px-2 py-1.5 bg-slate-900/50 border border-slate-800 text-slate-400 rounded-md text-sm"
                            />
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg text-sm font-medium cursor-pointer shadow-lg shadow-indigo-600/20"
                >
                  {activeExamAttempts.length + 1}. Denemeyi Kaydet ve Analiz Oluştur
                </button>
              </form>
            )}
          </div>
        )}

        {/* 4. SEKME: DENEME BAZLI TEKRAR KARTLARI */}
        {!isInitializing && activeTab === "cards" && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2">
                    <FolderOpen className="w-5 h-5 text-indigo-400" />
                    Deneme Bazlı Tekrar Kartları (Bir Deneme Seçin)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Her deneme kartının üzerinde ALES, YDS ve YÖKDİL sonuçların yer alır. Üzerine tıklayarak o denemeden
                    öğrendiklerini sınırsızca ekleyebilir ve dilediğin an düzenleyebilirsin.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {allCards.length > 0 && (
                    <button
                      type="button"
                      onClick={handleResetAllCards}
                      className="px-3 py-1.5 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 rounded-xl text-xs font-medium flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Tüm Kartları Sıfırla
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const nextNum = deckAttemptFolders.length + 1;
                      setManualDeckCount(nextNum);
                      setSelectedDeckAttemptNumber(nextNum);
                      setCurrentCardIndex(0);
                      setIsCardFlipped(false);
                      setEditingCardId(null);
                    }}
                    className="px-3.5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-xs font-semibold text-white cursor-pointer shadow transition"
                  >
                    + Yeni Deneme Kartı
                  </button>
                </div>
              </div>

              {/* 3 SÜTUNLU RENKLİ DENEME SETİ KARTLARI */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {deckAttemptFolders.map((folder, idx) => {
                  const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
                  const isSelected = folder.attemptNum === selectedDeckAttemptNumber;

                  return (
                    <div
                      key={folder.attemptNum}
                      onClick={() => {
                        setSelectedDeckAttemptNumber(folder.attemptNum);
                        setCurrentCardIndex(0);
                        setIsCardFlipped(false);
                        setEditingCardId(null);
                      }}
                      className={`rounded-2xl p-5 border bg-gradient-to-br ${palette.bg} transition-all cursor-pointer select-none space-y-3.5 ${
                        isSelected
                          ? `${palette.border} ring-2 ring-indigo-400/70 shadow-xl scale-[1.01]`
                          : "border-slate-800 hover:border-slate-700 opacity-85 hover:opacity-100"
                      }`}
                    >
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                        <div>
                          <div className={`text-base font-extrabold ${palette.accent}`}>
                            {folder.attemptNum}. Deneme
                          </div>
                          <div className="text-[11px] text-slate-400">Tekrar Kartları &amp; Öğrenilenler</div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${palette.badge}`}>
                          {isSelected ? "Seçili Set" : "İncele →"}
                        </span>
                      </div>

                      {/* ALES ÖZETİ */}
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between font-bold text-slate-200 border-b border-slate-800/60 pb-1">
                          <span className="text-indigo-300">ALES</span>
                          <span className="text-slate-400">Net</span>
                        </div>
                        {folder.alesAtt ? (
                          <>
                            <div className="flex items-center justify-between text-slate-300">
                              <span>
                                <strong className="text-slate-400">Sayısal:</strong> {folder.alesSay.d}D{" "}
                                {folder.alesSay.y}Y {folder.alesSay.b}B
                              </span>
                              <span className="font-bold text-indigo-300">{folder.alesSay.net}</span>
                            </div>
                            <div className="flex items-center justify-between text-slate-300">
                              <span>
                                <strong className="text-slate-400">Sözel:</strong> {folder.alesSoz.d}D{" "}
                                {folder.alesSoz.y}Y {folder.alesSoz.b}B
                              </span>
                              <span className="font-bold text-indigo-300">{folder.alesSoz.net}</span>
                            </div>
                          </>
                        ) : (
                          <div className="text-[11px] text-slate-500 italic">Girilmedi</div>
                        )}
                      </div>

                      {/* YDS & YÖKDİL ÖZETİ */}
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-slate-950/60 border border-slate-800/80 p-2 rounded-lg">
                          <div className="font-bold text-emerald-300 mb-0.5">YDS</div>
                          {folder.ydsAtt ? (
                            <div className="text-slate-300 text-[11px]">
                              {folder.ydsAtt.total_correct}D {folder.ydsAtt.total_wrong}Y •{" "}
                              <strong className="text-emerald-300">{folder.ydsAtt.total_net} Net</strong>
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-500 italic">Girilmedi</div>
                          )}
                        </div>

                        <div className="bg-slate-950/60 border border-slate-800/80 p-2 rounded-lg">
                          <div className="font-bold text-amber-300 mb-0.5">YÖKDİL</div>
                          {folder.yokdilAtt ? (
                            <div className="text-slate-300 text-[11px]">
                              {folder.yokdilAtt.total_correct}D {folder.yokdilAtt.total_wrong}Y •{" "}
                              <strong className="text-amber-300">{folder.yokdilAtt.total_net} Net</strong>
                            </div>
                          ) : (
                            <div className="text-[10px] text-slate-500 italic">Girilmedi</div>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] gap-1">
                        <span className="px-2 py-0.5 rounded bg-slate-950/80 text-indigo-300 border border-slate-800">
                          ALES: <strong>{folder.alesCardCount}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950/80 text-emerald-300 border border-slate-800">
                          YDS: <strong>{folder.ydsCardCount}</strong>
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950/80 text-amber-300 border border-slate-800">
                          YÖKDİL: <strong>{folder.yokdilCardCount}</strong>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SEÇİLİ DENEME İÇERİĞİ VE SINAV GEÇİŞİ */}
            <div className="bg-slate-900/90 border border-indigo-500/30 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-3 py-1.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 rounded-xl text-xs font-extrabold mr-1">
                  {selectedDeckAttemptNumber}. Deneme İçeriği:
                </span>
                {myExams.map((exam) => {
                  const isSelected = exam.id === selectedExamId;
                  const count = setCountByExamId[exam.id] || 0;
                  const theme = getExamTheme(exam.title);
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => setSelectedExamId(exam.id)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 cursor-pointer border ${
                        isSelected
                          ? `${theme.activeBtn} border-transparent`
                          : "bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200"
                      }`}
                    >
                      <span>{getExamDisplayLabel(exam.title)} Kartları</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] ${
                          isSelected ? theme.badge : "bg-slate-800 text-slate-300"
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setPracticeScope("all");
                    setCurrentCardIndex(0);
                    setIsCardFlipped(false);
                    setEditingCardId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 ${
                    practiceScope === "all" ? "bg-emerald-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <InfinityIcon className="w-3.5 h-3.5" />
                  Sınırsız Tüm Kartlar ({examAllCards.length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPracticeScope("due");
                    setCurrentCardIndex(0);
                    setIsCardFlipped(false);
                    setEditingCardId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    practiceScope === "due" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Bugün Planlı SM-2 ({examDueCards.length})
                </button>
              </div>

              <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setCardSubView("study");
                    setEditingCardId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer ${
                    cardSubView === "study" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  Çalışma Sahnesi
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCardSubView("library");
                    setEditingCardId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-medium transition cursor-pointer flex items-center gap-1.5 ${
                    cardSubView === "library" ? "bg-indigo-600 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  Tüm Liste ({examAllCards.length})
                </button>
              </div>
            </div>

            {activeExam && (
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedTopicFilter("ALL");
                    setCurrentCardIndex(0);
                    setIsCardFlipped(false);
                    setEditingCardId(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border ${
                    selectedTopicFilter === "ALL"
                      ? "bg-slate-800 text-white border-slate-600"
                      : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
                  }`}
                >
                  Tüm {getExamDisplayLabel(activeExam.title)} Konuları
                </button>
                {activeExam.topics.map((topic) => (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      setSelectedTopicFilter(topic.id);
                      setCurrentCardIndex(0);
                      setIsCardFlipped(false);
                      setEditingCardId(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition cursor-pointer border ${
                      selectedTopicFilter === topic.id
                        ? "bg-indigo-600/20 text-indigo-300 border-indigo-500/40"
                        : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
                    }`}
                  >
                    {topic.name}
                  </button>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateCard}
                className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 h-fit shadow-lg"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 rounded text-[11px] font-bold mb-1.5">
                    {selectedDeckAttemptNumber}. Deneme Notu
                  </span>
                  <h3 className="font-semibold">
                    {activeExam ? getExamDisplayLabel(activeExam.title) : ""} Öğrenilen Bilgi Ekle
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Bu denemeden öğrendiğin kelime, kural veya çözüm yöntemlerini sınır olmadan ekleyebilirsin.
                  </p>
                </div>

                {activeExam && (
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Konu Başlığı</label>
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
                  <label className="block text-xs text-slate-400 mb-1">Ön Yüz (Soru / Kelime / Kural)</label>
                  <textarea
                    required
                    rows={2}
                    value={frontContent}
                    onChange={(e) => setFrontContent(e.target.value)}
                    placeholder={
                      activeExam?.title.toUpperCase().includes("ALES")
                        ? "Örn: Bu denemedeki sayısal mantık tablo kısayolu..."
                        : "Örn: Bu denemede bilmediğim kelime / bağlaç..."
                    }
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Arka Yüz (Anlam / Çözüm Notum)</label>
                  <textarea
                    required
                    rows={2}
                    value={backContent}
                    onChange={(e) => setBackContent(e.target.value)}
                    placeholder="Öğrendiğin cevabı veya çözüm ipucunu yaz..."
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
                  className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-lg text-sm font-medium cursor-pointer shadow"
                >
                  {selectedDeckAttemptNumber}. Deneme Kartlarına Ekle
                </button>
              </form>

              <div className="lg:col-span-2">
                {cardSubView === "study" ? (
                  studyDeckList.length === 0 || !currentCard ? (
                    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-12 text-center space-y-3">
                      <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
                      <h3 className="text-lg font-semibold">
                        {selectedDeckAttemptNumber}. Deneme —{" "}
                        {activeExam ? getExamDisplayLabel(activeExam.title) : ""} Kartı Bulunmuyor
                      </h3>
                      <p className="text-sm text-slate-400 max-w-md mx-auto">
                        Sol taraftaki formdan {selectedDeckAttemptNumber}. denemede öğrendiğin bilgileri sınırsızca
                        ekleyebilir ve kartlar halinde tekrar edebilirsin.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between text-xs text-slate-400 px-1">
                        <span>
                          <strong className="text-indigo-400">{selectedDeckAttemptNumber}. Deneme</strong> • Kart{" "}
                          <strong className="text-slate-200">{safeCardIndex + 1}</strong> / {studyDeckList.length} •{" "}
                          <span>{topicNameById[currentCard.topic_id]}</span>
                          {completedReviewsCount > 0 && (
                            <span className="ml-2 text-emerald-400">
                              • {completedReviewsCount} tekrar tamamlandı
                            </span>
                          )}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setIsCardFlipped(false);
                              setEditingCardId(null);
                              setCurrentCardIndex((prev) => (prev - 1 + studyDeckList.length) % studyDeckList.length);
                            }}
                            className="p-1.5 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 cursor-pointer"
                            title="Önceki Kart"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsCardFlipped(false);
                              setEditingCardId(null);
                              setCurrentCardIndex((prev) => (prev + 1) % studyDeckList.length);
                            }}
                            className="p-1.5 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-800 cursor-pointer"
                            title="Sonraki Kart"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {editingCardId === currentCard.id ? (
                        <form
                          onSubmit={handleSaveEditCard}
                          className="min-h-[270px] rounded-2xl p-6 border border-indigo-500/60 bg-slate-900 shadow-xl space-y-4"
                        >
                          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                            <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                              <Pencil className="w-3.5 h-3.5" />
                              Kartı Düzenle ({selectedDeckAttemptNumber}. Deneme)
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingCardId(null)}
                              className="text-xs text-slate-400 hover:text-white cursor-pointer"
                            >
                              İptal
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            {activeExam && (
                              <div>
                                <label className="block text-slate-400 mb-1">Konu Başlığı</label>
                                <select
                                  value={editTopicId}
                                  onChange={(e) => setEditTopicId(Number(e.target.value))}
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
                              <label className="block text-slate-400 mb-1">Hata Nedeni</label>
                              <select
                                value={editErrorReason}
                                onChange={(e) => setEditErrorReason(e.target.value)}
                                className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-sm"
                              >
                                <option value="Bilgi Eksikliği">Bilgi Eksikliği</option>
                                <option value="Süre Yetmedi">Süre Yetmedi</option>
                                <option value="Dikkat Hatası">Dikkat Hatası</option>
                              </select>
                            </div>
                          </div>

                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Ön Yüz (Soru / Kelime)</label>
                            <textarea
                              required
                              rows={2}
                              value={editFrontContent}
                              onChange={(e) => setEditFrontContent(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          <div>
                            <label className="block text-xs text-slate-400 mb-1">Arka Yüz (Çözüm / Anlam)</label>
                            <textarea
                              required
                              rows={2}
                              value={editBackContent}
                              onChange={(e) => setEditBackContent(e.target.value)}
                              className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          <div className="flex justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingCardId(null)}
                              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-xs font-medium cursor-pointer"
                            >
                              Vazgeç
                            </button>
                            <button
                              type="submit"
                              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Değişiklikleri Kaydet
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div
                          onClick={() => setIsCardFlipped(!isCardFlipped)}
                          className={`min-h-[270px] rounded-2xl p-8 border transition-all duration-300 flex flex-col justify-between cursor-pointer select-none shadow-xl ${
                            isCardFlipped
                              ? "bg-gradient-to-br from-indigo-950/75 via-purple-950/40 to-slate-900 border-indigo-400/60"
                              : "bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 hover:border-indigo-500/40 border-slate-800"
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2.5 py-1 rounded-md bg-indigo-600/25 text-indigo-200 border border-indigo-400/40 font-bold">
                                {selectedDeckAttemptNumber}. Deneme
                              </span>
                              <span className="px-2.5 py-1 rounded-md bg-slate-800/90 text-slate-200 font-medium">
                                {topicNameById[currentCard.topic_id]}
                              </span>
                              <span
                                className={`px-2.5 py-1 rounded-md font-medium ${
                                  parseCardMeta(currentCard.error_reason).cleanReason === "Süre Yetmedi"
                                    ? "bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                    : parseCardMeta(currentCard.error_reason).cleanReason === "Dikkat Hatası"
                                    ? "bg-sky-500/15 text-sky-300 border border-sky-500/30"
                                    : "bg-rose-500/15 text-rose-300 border border-rose-500/30"
                                }`}
                              >
                                {parseCardMeta(currentCard.error_reason).cleanReason}
                              </span>
                            </div>

                            <div className="flex items-center gap-3">
                              <span className="text-slate-400">
                                Aralık: <strong>{currentCard.interval_days}g</strong> • EF:{" "}
                                <strong>{currentCard.easiness_factor}</strong>
                              </span>
                              <button
                                type="button"
                                onClick={(e) => handleStartEditCard(currentCard, e)}
                                className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600/30 text-slate-200 hover:text-indigo-200 border border-slate-700 hover:border-indigo-500/40 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer transition"
                                title="Kelimeyi / İçeriği Düzenle"
                              >
                                <Pencil className="w-3 h-3" />
                                Düzenle
                              </button>
                            </div>
                          </div>

                          <div className="my-6 text-center space-y-3">
                            <div className="text-[11px] uppercase tracking-wider text-slate-400">
                              {isCardFlipped ? "Çözüm / Öğrenilen Not" : "Soru / Kavram (Cevabı görmek için tıkla)"}
                            </div>
                            <div className="text-lg sm:text-xl font-semibold leading-relaxed text-white">
                              {isCardFlipped ? currentCard.back_content : currentCard.front_content}
                            </div>
                          </div>

                          <div className="flex items-center justify-center text-xs text-indigo-300 gap-1.5">
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{isCardFlipped ? "Ön yüze dönmek için tıkla" : "Kartı çevir"}</span>
                          </div>
                        </div>
                      )}

                      {editingCardId !== currentCard.id &&
                        (isCardFlipped ? (
                          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                            <div className="text-xs text-slate-400 text-center">
                              Hatırlama düzeyini seç — SM-2 algoritması zorluk katsayısını güncelleyip sonraki karta geçer:
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                              <button
                                type="button"
                                onClick={() => handleGradeCard(currentCard.id, 1)}
                                className="p-2.5 bg-rose-600/15 hover:bg-rose-600/25 text-rose-300 border border-rose-700/50 rounded-xl text-xs font-medium cursor-pointer text-center"
                              >
                                <div className="font-bold">Unuttum</div>
                                <div className="text-[10px] opacity-80">1 gün sonra</div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGradeCard(currentCard.id, 3)}
                                className="p-2.5 bg-amber-600/15 hover:bg-amber-600/25 text-amber-300 border border-amber-700/50 rounded-xl text-xs font-medium cursor-pointer text-center"
                              >
                                <div className="font-bold">Zorlandım</div>
                                <div className="text-[10px] opacity-80">Kısa aralık</div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGradeCard(currentCard.id, 4)}
                                className="p-2.5 bg-sky-600/15 hover:bg-sky-600/25 text-sky-300 border border-sky-700/50 rounded-xl text-xs font-medium cursor-pointer text-center"
                              >
                                <div className="font-bold">İyi Hatırladım</div>
                                <div className="text-[10px] opacity-80">Standart artış</div>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleGradeCard(currentCard.id, 5)}
                                className="p-2.5 bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 border border-emerald-700/50 rounded-xl text-xs font-medium cursor-pointer text-center"
                              >
                                <div className="font-bold">Çok Kolay</div>
                                <div className="text-[10px] opacity-80">Uzun aralık</div>
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setIsCardFlipped(true)}
                            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 rounded-xl text-sm font-medium cursor-pointer transition shadow-lg shadow-indigo-600/20"
                          >
                            Cevabı Göster
                          </button>
                        ))}
                    </div>
                  )
                ) : (
                  <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold">
                        {selectedDeckAttemptNumber}. Deneme —{" "}
                        {activeExam ? getExamDisplayLabel(activeExam.title) : ""} Kartları ({examAllCards.length} Adet)
                      </h3>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">Sınırsız kart eklenebilir</span>
                        {allCards.length > 0 && (
                          <button
                            type="button"
                            onClick={handleResetAllCards}
                            className="px-2.5 py-1 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-700/50 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Sıfırla
                          </button>
                        )}
                      </div>
                    </div>

                    {examAllCards.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        {selectedDeckAttemptNumber}. denemede bu sınav türü için henüz kart oluşturulmamış.
                      </p>
                    ) : (
                      <div className="space-y-2.5 max-h-[500px] overflow-y-auto pr-1">
                        {examAllCards.map((c) =>
                          editingCardId === c.id ? (
                            <form
                              key={c.id}
                              onSubmit={handleSaveEditCard}
                              className="p-4 bg-slate-950 border border-indigo-500/50 rounded-xl space-y-3"
                            >
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                                <input
                                  type="text"
                                  required
                                  value={editFrontContent}
                                  onChange={(e) => setEditFrontContent(e.target.value)}
                                  placeholder="Ön Yüz"
                                  className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-sm"
                                />
                                <input
                                  type="text"
                                  required
                                  value={editBackContent}
                                  onChange={(e) => setEditBackContent(e.target.value)}
                                  placeholder="Arka Yüz"
                                  className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-sm"
                                />
                              </div>
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setEditingCardId(null)}
                                  className="px-3 py-1 bg-slate-800 rounded-lg text-xs cursor-pointer"
                                >
                                  İptal
                                </button>
                                <button
                                  type="submit"
                                  className="px-3.5 py-1 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs font-semibold cursor-pointer"
                                >
                                  Kaydet
                                </button>
                              </div>
                            </form>
                          ) : (
                            <div
                              key={c.id}
                              className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between gap-3"
                            >
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] px-2 py-0.5 bg-indigo-600/20 text-indigo-300 rounded font-semibold">
                                    {selectedDeckAttemptNumber}. Deneme
                                  </span>
                                  <span className="text-[11px] px-2 py-0.5 bg-slate-800 text-slate-300 rounded">
                                    {topicNameById[c.topic_id]}
                                  </span>
                                  <span className="text-[11px] text-slate-500">Sonraki: {c.next_review_date}</span>
                                </div>
                                <div className="text-sm font-medium text-slate-200 truncate">{c.front_content}</div>
                                <div className="text-xs text-slate-400 truncate">{c.back_content}</div>
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="text-right text-xs mr-1">
                                  <div className="text-indigo-400 font-medium">{c.interval_days}g</div>
                                  <div className="text-slate-500">EF: {c.easiness_factor}</div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => handleStartEditCard(c, e)}
                                  className="p-2 text-slate-400 hover:text-indigo-300 hover:bg-indigo-950/40 rounded-lg transition cursor-pointer"
                                  title="Kartı Düzenle"
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteCard(c.id)}
                                  className="p-2 text-slate-500 hover:text-rose-400 hover:bg-rose-950/40 rounded-lg transition cursor-pointer"
                                  title="Kartı Sil"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}