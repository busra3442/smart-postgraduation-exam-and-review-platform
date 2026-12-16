# 🎓 Lisansüstü Sınav Asistanı (Smart Postgraduation Exam & Review Platform)

Lisansüstü (Yüksek Lisans & Doktora) adayları için **ALES**, **YDS** ve **YÖKDİL** deneme performans takibi, ağırlıklı yüksek lisans yerleştirme puanı simülasyonu, deneme bazlı konu teşhisi ve **SM-2 aralıklı tekrar (Spaced Repetition)** kartları sunan; **FastAPI, PostgreSQL, Redis ve Next.js** ile geliştirilmiş full-stack karar destek platformu.

<p align="left">
  <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white" alt="Next.js" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/PostgreSQL_16-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL" />
  <img src="https://img.shields.io/badge/Redis_7-DC382D?style=for-the-badge&logo=redis&logoColor=white" alt="Redis" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
</p>

---

## ✨ Öne Çıkan Özellikler

* **🎯 Aday Profili & Akademik Hedef Yönetimi:** Hedef üniversite, anabilim dalı, program türü (Tezli/Tezsiz YL, Doktora), ALES puan türü (`SAY`, `EA`, `SÖZ`), yabancı dil sınavı alanı (`YÖKDİL Fen/Sağlık/Sosyal`, `YDS`) ve kişisel hedef puan tanımlama.
* **📊 Yüksek Lisans Başvuru Puanı Simülatörü:** Güncel ALES ve YDS/YÖKDİL netlerinden hesaplanan puanları lisans mezuniyet ortalaması (GNO) ve özelleştirilebilir üniversite ağırlık oranlarıyla (`%50 ALES + %20 Dil + %30 GNO` vb.) anlık birleştirerek yerleştirme puanı ve hedef farkı analizi sunar.
* **📝 Gerçek ÖSYM Sınav Şablonları:**
  * **ALES Genel:** 100 Soru (50 Sayısal + 50 Sözel) / 150 Dakika
  * **YDS:** 80 Soru (11 farklı soru tipi dağılımı) / 180 Dakika
  * **YÖKDİL:** 80 Soru (Kelime 6, Dil Bilgisi 14, Cloze Test 10, Cümle Tamamlama 11, Çeviri 12, Paragraf Tamamlama 6, Anlam Bütünlüğü 6, Okuma Parçaları 15) / 180 Dakika
* **🔍 Deneme Bazlı ve Kümülatif Konu Analitiği:** Tüm denemelerin ortak konu başarı sıralamasının yanı sıra her deneme (`1. Deneme`, `2. Deneme`...) için bağımsız konu doğruluk analizi ve hatalı konuları tek tıkla tekrar kartlarına aktarma.
* **🧠 Deneme Seti Bazlı SM-2 Aralıklı Tekrar Kartları:** Her deneme setine özel sınırsız flashcard oluşturma, kart içi düzenleme, hata nedeni etiketleme (*Bilgi Eksikliği*, *Süre Yetmedi*, *Dikkat Hatası*) ve **SuperMemo-2 (SM-2)** algoritmasıyla dinamik tekrar aralığı ve zorluk katsayısı (`Easiness Factor`) hesaplama.
* **⚡ Redis Cache & Strategy Pattern Mimarisi:** Kümülatif performans sorgularında Redis önbellekleme (cache-aside + otomatik invalidation) ve sınav türlerine göre genişletilebilir puanlama stratejileri.

---

## 🛠️ Teknoloji Yığını

| Katman | Teknolojiler |
| :--- | :--- |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy (Async), Pydantic v2, JWT (OAuth2), Passlib/Bcrypt |
| **Veritabanı & Önbellek** | PostgreSQL 16, Redis 7 |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, Lucide Icons |
| **Altyapı & Araçlar** | Docker, Docker Compose, OpenAPI / Swagger UI |

---

## 📸 Ekran Görüntüleri

### 📊 Genel Performans & Yüksek Lisans Yerleştirme Simülatörü
<p align="center">
  <img src="https://github.com/user-attachments/assets/d3a9bf30-d9d6-461b-8370-444d8c2f8489" alt="Genel Performans ve Yerleştirme Simülatörü" width="92%" />
</p>

<br />

### 🔍 Deneme Analizi & Yeni Deneme Girişi
| Denemelerim & Bireysel Konu Analizi | Yeni Deneme Analizi Girişi (ÖSYM Konu Dağılımlı) |
| :---: | :---: |
| <img src="https://github.com/user-attachments/assets/15c6d5cb-bd56-45be-8181-ebb160e64ecb" alt="Denemelerim ve Bireysel Konu Analizi" width="100%" /> | <img src="https://github.com/user-attachments/assets/f3cc99a6-87a6-498a-90dd-950e33be8f79" alt="Yeni Deneme Analizi Girişi" width="100%" /> |

<br />

### 🧠 SM-2 Tekrar Kartları & Akademik Hedef Yönetimi
| Deneme Seti Bazlı SM-2 Aralıklı Tekrar Kartları | Aday Profili & Akademik Hedefler Modalı |
| :---: | :---: |
| <img src="https://github.com/user-attachments/assets/67e874b0-8f1e-4178-b7b3-20187deb2c52" alt="SM-2 Aralıklı Tekrar Kartları" width="100%" /> | <img src="https://github.com/user-attachments/assets/67d46a0b-13fb-4a2b-97bf-d38ec82669a9" alt="Aday Profili ve Akademik Hedefler Modalı" width="100%" /> |

<br />

### 🔐 Kimlik Doğrulama (Kayıt & Giriş)
| Yeni Üye Kayıt Ekranı | Kullanıcı Giriş Ekranı |
| :---: | :---: |
| <img src="https://github.com/user-attachments/assets/8e4c67a3-c04c-4286-83e7-2c64abef1aae" alt="Yeni Üye Kayıt Ekranı" width="100%" /> | <img src="https://github.com/user-attachments/assets/3f3134e5-ca5a-4a51-9cd6-62c2dbbecc79" alt="Kullanıcı Giriş Ekranı" width="100%" /> |

---

## 🏗️ Proje Mimarisi

```text
smart-postgraduation-exam-and-review-platform/
├── app/
│   ├── api/
│   │   ├── deps.py                 # JWT kimlik doğrulama ve veritabanı bağımlılıkları
│   │   └── v1/endpoints/
│   │       ├── auth.py             # Kayıt, giriş (OAuth2) ve kullanıcı profili
│   │       ├── exams.py            # ALES, YDS, YÖKDİL şablonları ve klonlama
│   │       ├── attempts.py         # Deneme girişi ve net/puan hesaplama
│   │       ├── analytics.py        # Kümülatif performans ve Redis cache yönetimi
│   │       └── study_deck.py       # Deneme seti bazlı SM-2 tekrar kartları CRUD & review
│   ├── core/                       # Güvenlik, JWT ayarları ve konfigürasyon
│   ├── db/                         # Async SQLAlchemy oturum ve veritabanı bağlantısı
│   ├── models/                     # User, ExamProfile, ExamTopic, ExamAttempt, ReviewCard
│   ├── schemas/                    # Pydantic v2 doğrulama ve yanıt şemaları
│   ├── services/                   # Strategy Pattern puanlama motoru ve SM-2 algoritması
│   └── main.py                     # FastAPI uygulama giriş noktası ve başlangıç seed işlemleri
├── frontend/
│   ├── app/
│   │   ├── layout.tsx              # Uygulama metadata ve kök yerleşim
│   │   └── page.tsx                # Dashboard, simülatör, deneme analizi ve SM-2 arayüzü
│   └── lib/
│       └── api.ts                  # Merkezi JWT yetkilendirmeli HTTP istemcisi
├── docker-compose.yml              # PostgreSQL 16 ve Redis 7 konteyner yapılandırması
└── requirements.txt                # Python bağımlılıkları
```

---

## 🚀 Kurulum ve Çalıştırma

### 1. Depoyu Klonlayın
```bash
git clone https://github.com/busra3442/smart-postgraduation-exam-and-review-platform.git
cd smart-postgraduation-exam-and-review-platform
```

### 2. PostgreSQL ve Redis Servislerini Başlatın (Docker)
```bash
docker compose up -d
```

### 3. Backend (FastAPI) Kurulumu ve Başlatma
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```
* API Dokümantasyonu (Swagger UI): `http://127.0.0.1:8000/docs`

### 4. Frontend (Next.js) Kurulumu ve Başlatma
Yeni bir terminal sekmesinde:
```bash
cd frontend
npm install
npm run dev
```
* Web Uygulaması: `http://localhost:3000`
