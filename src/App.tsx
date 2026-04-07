/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer 
} from 'recharts';
import { 
  Camera, 
  Smile, 
  Users, 
  Zap, 
  Hammer, 
  MessageCircle, 
  Sun, 
  Cloud, 
  CloudRain, 
  Sparkles, 
  Hash, 
  Send,
  ChevronRight,
  Info
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import confetti from 'canvas-confetti';

// --- Types ---
type Mood = '신남' | '평온' | '킹받음' | '우울' | '기록하고 싶음';
type Target = '내 친구들' | '정보 탐색자' | '아무나 걸려라';
type WritingStyle = '일상적' | '공식적' | '정보 전달' | '감성적' | '유머러스';

interface AnalysisResult {
  hypeScore: number;
  laborIntensity: number;
  commIndex: number;
  radarData: { subject: string; A: number; fullMark: number }[];
  weather: 'sunny' | 'cloudy' | 'rainy';
  thumbnailColor: string;
  guide: string;
}

// --- Constants ---
const MOOD_COLORS: Record<Mood, string> = {
  '신남': '#FFD700', // Gold
  '평온': '#98FB98', // Pale Green
  '킹받음': '#FF4500', // Orange Red
  '우울': '#708090', // Slate Gray
  '기록하고 싶음': '#FF7F50' // Coral
};

const WEATHER_TEXT: Record<'sunny' | 'cloudy' | 'rainy', string> = {
  sunny: '맑음 (대박 예감!)',
  cloudy: '흐림 (나만 보는 일기)',
  rainy: '비 (노동 대비 효율 저조)'
};

// --- App Component ---
export default function App() {
  const [event, setEvent] = useState('');
  const [photoCount, setPhotoCount] = useState(0);
  const [mood, setMood] = useState<Mood>('평온');
  const [target, setTarget] = useState<Target>('내 친구들');
  const [writingStyle, setWritingStyle] = useState<WritingStyle>('일상적');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<{ titles: string[]; hashtags: string[]; blogContent: string } | null>(null);
  const [showEncouragement, setShowEncouragement] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const handleStartWriting = () => {
    setShowEncouragement(true);
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#ff7f50', '#6366f1', '#ffd700', '#98fb98']
    });
  };

  // --- Analysis Logic ---
  const analysis = useMemo((): AnalysisResult => {
    let hype = 30;
    const keywords = ['맛집', '여행', '꿀팁', '리뷰', '대박', '추천', '내돈내산'];
    keywords.forEach(k => { if (event.includes(k)) hype += 15; });
    if (mood === '킹받음') hype += 20;
    if (target === '아무나 걸려라') hype += 25;
    hype = Math.min(hype, 100);

    let labor = Math.min(photoCount * 1.5 + (event.length / 5), 100);
    
    let comm = 40;
    if (mood === '기록하고 싶음' || mood === '평온') comm += 30;
    if (target === '내 친구들') comm += 20;
    comm = Math.min(comm, 100);

    const radarData = [
      { subject: '재미', A: mood === '신남' || mood === '킹받음' ? 90 : 50, fullMark: 100 },
      { subject: '정보성', A: target === '정보 탐색자' || event.includes('팁') ? 95 : 40, fullMark: 100 },
      { subject: '감성', A: mood === '평온' || mood === '우울' || mood === '기록하고 싶음' ? 85 : 30, fullMark: 100 },
      { subject: '어그로', A: target === '아무나 걸려라' || mood === '킹받음' ? 90 : 20, fullMark: 100 },
    ];

    let weather: 'sunny' | 'cloudy' | 'rainy' = 'cloudy';
    if (hype > 70 && comm > 60) weather = 'sunny';
    else if (labor > 80 && hype < 40) weather = 'rainy';

    let guide = "오늘의 일상을 기록해보세요!";
    if (hype >= 90) guide = "이건 무조건 써야 합니다! 실시간 검색어 급이에요. 🔥";
    else if (photoCount >= 50) guide = "스크롤 압박 주의! 1편과 2편으로 나누어 올리는 건 어떨까요? 📸";
    else if (mood === '킹받음') guide = "솔직한 빡침이 최고의 유머 소재입니다. 지금 바로 키보드를 잡으세요! ⌨️";
    else if (comm >= 80) guide = "이웃들이 정말 좋아할 따뜻한 이야기네요. 소통 지수 폭발 예감! ❤️";

    return {
      hypeScore: Math.round(hype),
      laborIntensity: Math.round(labor),
      commIndex: Math.round(comm),
      radarData,
      weather,
      thumbnailColor: MOOD_COLORS[mood],
      guide
    };
  }, [event, photoCount, mood, target]);

  // --- AI Generation ---
  const generateAIContent = async () => {
    if (!event) return;
    setIsAnalyzing(true);
    setAiResult(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: `블로그 포스팅 분석을 위한 제목, 해시태그, 그리고 본문 내용을 생성해줘.
        핵심 사건: ${event}
        기분: ${mood}
        타겟: ${target}
        글 스타일: ${writingStyle}
        
        다음 JSON 형식으로 응답해줘:
        {
          "titles": ["감성 한 스푼형 제목", "조회수 유도형(어그로) 제목", "담백한 일기형 제목"],
          "hashtags": ["태그1", "태그2", "태그3", "태그4", "태그5"],
          "blogContent": "선택한 글 스타일(${writingStyle})에 맞춘 블로그 본문 내용 (최소 300자 이상)"
        }`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              titles: { type: Type.ARRAY, items: { type: Type.STRING } },
              hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
              blogContent: { type: Type.STRING }
            },
            required: ["titles", "hashtags", "blogContent"]
          }
        }
      });
      
      const data = JSON.parse(response.text);
      setAiResult(data);
    } catch (error) {
      console.error("AI Generation failed", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#fdf8f8] text-slate-800 font-sans p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <header className="text-center space-y-2 py-8 border-b-2 border-coral-200">
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-5xl font-bold text-coral-500 tracking-tight"
          >
            ✍️ 오늘의 블로그 포스팅 "각" 분석기
          </motion.h1>
          <p className="text-slate-500 font-medium italic">Power Blogger Edition — 정은님의 포스팅 가이드</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Inputs */}
          <div className="lg:col-span-5 space-y-6">
            <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
              <h2 className="text-xl font-bold flex items-center gap-2 text-coral-500">
                <Sparkles className="w-5 h-5" /> 오늘의 소스
              </h2>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-600">오늘 있었던 핵심 사건</label>
                  <textarea 
                    className="w-full p-3 rounded-xl border border-slate-200 focus:ring-2 focus:ring-coral-300 focus:border-transparent outline-none transition-all min-h-[100px]"
                    placeholder="어떤 일이 있었나요? (예: 성수동 팝업스토어 방문, 킹받는 출근길...)"
                    value={event}
                    onChange={(e) => setEvent(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-1">
                      <Camera className="w-4 h-4" /> 사진 개수
                    </label>
                    <input 
                      type="number"
                      className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-coral-300"
                      value={photoCount}
                      onChange={(e) => setPhotoCount(parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-1">
                      <Smile className="w-4 h-4" /> 현재 기분
                    </label>
                    <select 
                      className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-coral-300"
                      value={mood}
                      onChange={(e) => setMood(e.target.value as Mood)}
                    >
                      <option>신남</option>
                      <option>평온</option>
                      <option>킹받음</option>
                      <option>우울</option>
                      <option>기록하고 싶음</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-1">
                      <Users className="w-4 h-4" /> 타겟 독자
                    </label>
                    <select 
                      className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-coral-300"
                      value={target}
                      onChange={(e) => setTarget(e.target.value as Target)}
                    >
                      <option>내 친구들</option>
                      <option>정보 탐색자</option>
                      <option>아무나 걸려라</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-600 flex items-center gap-1">
                      <Sparkles className="w-4 h-4 text-indigo-400" /> 글 스타일
                    </label>
                    <select 
                      className="w-full p-3 rounded-xl border border-slate-200 outline-none focus:ring-2 focus:ring-coral-300"
                      value={writingStyle}
                      onChange={(e) => setWritingStyle(e.target.value as WritingStyle)}
                    >
                      <option>일상적</option>
                      <option>공식적</option>
                      <option>정보 전달</option>
                      <option>감성적</option>
                      <option>유머러스</option>
                    </select>
                  </div>
                </div>

                <button 
                  onClick={generateAIContent}
                  disabled={!event || isAnalyzing}
                  className="w-full py-4 bg-coral-500 hover:bg-coral-600 text-white font-bold rounded-2xl shadow-lg shadow-coral-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isAnalyzing ? (
                    <motion.div 
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                    >
                      <Zap className="w-5 h-5" />
                    </motion.div>
                  ) : <Zap className="w-5 h-5" />}
                  포스팅 각 분석하기
                </button>
              </div>
            </section>

            {/* Guide Section */}
            <section className="bg-coral-50 p-6 rounded-3xl border-2 border-dashed border-coral-200">
              <h3 className="font-bold text-coral-600 flex items-center gap-2 mb-2">
                <Info className="w-5 h-5" /> 정은님의 포스팅 가이드
              </h3>
              <p className="text-slate-700 leading-relaxed font-medium">
                {analysis.guide}
              </p>
            </section>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Scores & Radar */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <section className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
                <h2 className="text-xl font-bold text-slate-800">포스팅 지수</h2>
                <div className="space-y-4">
                  <ScoreBar label="화제성 지수 (Hype)" value={analysis.hypeScore} color="bg-amber-400" icon={<Zap className="w-4 h-4 text-amber-500" />} />
                  <ScoreBar label="예상 노동 강도" value={analysis.laborIntensity} color="bg-rose-400" icon={<Hammer className="w-4 h-4 text-rose-500" />} />
                  <ScoreBar label="이웃 소통 지수" value={analysis.commIndex} color="bg-indigo-400" icon={<MessageCircle className="w-4 h-4 text-indigo-500" />} />
                </div>
              </section>

              <section className="bg-white p-4 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center justify-center min-h-[250px]">
                <h3 className="text-sm font-bold text-slate-400 mb-2 uppercase tracking-widest">Angle Radar</h3>
                <div className="w-full h-full">
                  <ResponsiveContainer width="100%" height={200}>
                    <RadarChart cx="50%" cy="50%" outerRadius="80%" data={analysis.radarData}>
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12, fontWeight: 600 }} />
                      <Radar
                        name="Score"
                        dataKey="A"
                        stroke="#ff7f50"
                        fill="#ff7f50"
                        fillOpacity={0.4}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </section>
            </div>

            {/* Weather & Color */}
            <div className="grid grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">조회수 기상도</span>
                {analysis.weather === 'sunny' && <Sun className="w-12 h-12 text-amber-400" />}
                {analysis.weather === 'cloudy' && <Cloud className="w-12 h-12 text-slate-400" />}
                {analysis.weather === 'rainy' && <CloudRain className="w-12 h-12 text-indigo-400" />}
                <p className="font-bold text-slate-700">{WEATHER_TEXT[analysis.weather]}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center space-y-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">썸네일 추천 컬러</span>
                <div 
                  className="w-12 h-12 rounded-full shadow-inner border-4 border-white"
                  style={{ backgroundColor: analysis.thumbnailColor }}
                />
                <p className="font-bold text-slate-700">{mood} 무드</p>
              </div>
            </div>

            {/* AI Titles & Content */}
            <AnimatePresence>
              {aiResult && (
                <motion.section 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6"
                >
                  <div className="flex justify-between items-center">
                    <h2 className="text-xl font-bold flex items-center gap-2 text-indigo-500">
                      <Sparkles className="w-5 h-5" /> AI 제목 작명소
                    </h2>
                  </div>
                  <div className="space-y-3">
                    <TitleCard type="감성 한 스푼형" title={aiResult.titles[0]} icon="✨" />
                    <TitleCard type="조회수 유도형(어그로)" title={aiResult.titles[1]} icon="🔥" />
                    <TitleCard type="담백한 일기형" title={aiResult.titles[2]} icon="🌿" />
                  </div>

                  <div className="pt-6 border-t border-slate-100 space-y-4">
                    <div className="flex justify-between items-center">
                      <h2 className="text-xl font-bold flex items-center gap-2 text-indigo-500">
                        <Send className="w-5 h-5" /> AI 초안 작성기
                      </h2>
                      <button 
                        onClick={() => copyToClipboard(aiResult.blogContent)}
                        className="text-xs font-bold px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-1"
                      >
                        {copySuccess ? "복사 완료!" : "본문 복사하기"}
                      </button>
                    </div>
                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-100 text-slate-700 leading-relaxed whitespace-pre-wrap text-sm md:text-base max-h-[400px] overflow-y-auto font-medium">
                      {aiResult.blogContent}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <h3 className="text-sm font-bold text-slate-400 mb-3 flex items-center gap-2">
                      <Hash className="w-4 h-4" /> 맞춤 해시태그
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {aiResult.hashtags.map((tag, i) => (
                        <span key={i} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm font-medium">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            {/* Footer Action */}
            <div className="space-y-4">
              <button 
                onClick={handleStartWriting}
                className="w-full py-6 bg-slate-900 hover:bg-black text-white font-bold rounded-3xl shadow-xl transition-all flex items-center justify-center gap-3 group active:scale-95"
              >
                글쓰기 시작하기
                <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              
              <AnimatePresence mode="wait">
                {showEncouragement && (
                  <motion.div 
                    key="encouragement"
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    className="p-6 bg-white rounded-3xl text-center border-2 border-indigo-100 shadow-lg shadow-indigo-50 space-y-4"
                  >
                    <div className="text-2xl">🚀</div>
                    <p className="text-slate-700 font-bold text-lg leading-relaxed">
                      정은님, 지금 이 영감이 사라지기 전에 블로그로 달려가세요!<br/>
                      당신의 글을 기다리는 이웃들이 있습니다.
                    </p>
                    
                    <div className="pt-4 flex flex-wrap justify-center gap-2">
                      <a href="https://section.blog.naver.com/" target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#2DB400] text-white text-xs font-bold rounded-full hover:opacity-90 transition-opacity">네이버 블로그</a>
                      <a href="https://www.tistory.com/" target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#FF5A5F] text-white text-xs font-bold rounded-full hover:opacity-90 transition-opacity">티스토리</a>
                      <a href="https://brunch.co.kr/" target="_blank" rel="noreferrer" className="px-4 py-2 bg-[#000000] text-white text-xs font-bold rounded-full hover:opacity-90 transition-opacity">브런치</a>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
        </div>
      </div>
      
      {/* Background Accents */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none -z-10 overflow-hidden">
        <div className="absolute top-[-10%] right-[-5%] w-[40%] h-[40%] bg-coral-100/30 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] left-[-5%] w-[40%] h-[40%] bg-indigo-100/30 rounded-full blur-3xl" />
      </div>
    </div>
  );
}

// --- Sub-components ---

function ScoreBar({ label, value, color, icon }: { label: string; value: number; color: string; icon: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-bold text-slate-600 flex items-center gap-1.5">
          {icon} {label}
        </span>
        <span className="text-sm font-black text-slate-800">{value}점</span>
      </div>
      <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1, ease: "easeOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
    </div>
  );
}

function TitleCard({ type, title, icon }: { type: string; title: string; icon: string }) {
  return (
    <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 hover:border-indigo-200 transition-colors group cursor-pointer">
      <div className="flex items-center gap-2 mb-1">
        <span className="text-lg">{icon}</span>
        <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">{type}</span>
      </div>
      <p className="text-slate-800 font-bold group-hover:text-indigo-600 transition-colors">{title}</p>
    </div>
  );
}
