"use client";

import { useState } from "react";
import type { Question } from "@/domain/entities/question";

interface QuizBoardProps {
  questions: Question[];
  answers: number[];
  setAnswers: (answers: number[]) => void;
  goToSpin: () => void;
}

export default function QuizBoard({
  questions,
  answers,
  setAnswers,
  goToSpin,
}: QuizBoardProps) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progress = ((currentIndex + 1) / totalQuestions) * 100;

  // Handler for selecting an option
  const handleSelect = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = optionIndex;
    setAnswers(newAnswers);
  };

  // Navigation Handlers
  const handleNext = () => {
    if (isLastQuestion) {
      goToSpin();
    } else {
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6 h-full flex flex-col justify-start pt-16 pb-6 overflow-hidden">
      
      {/* Header Info - Clean & Professional */}
      <div className="flex-shrink-0 flex items-end justify-between mb-6 px-2">
        <div className="flex flex-col gap-2">
          {/* Logo Replacement in Header */}
          <img 
            src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png" 
            alt="Steam Energy" 
            className="h-8 md:h-10 object-contain self-start"
          />
          <div className="flex items-baseline gap-2">
            <h2 className="text-2xl md:text-3xl font-black text-slate-900 font-sans tracking-tight leading-none">
              Question {currentIndex + 1}
            </h2>
            <span className="text-sm font-bold text-slate-400">of {totalQuestions}</span>
          </div>
        </div>
        
        {/* Modern Circular Progress */}
        <div className="relative w-12 h-12 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
                <circle cx="50%" cy="50%" r="45%" stroke="#e2e8f0" strokeWidth="4" fill="transparent" />
                <circle 
                    cx="50%" cy="50%" r="45%" stroke="#002060" strokeWidth="4" 
                    className="transition-all duration-700 ease-out" 
                    fill="transparent"
                    strokeDasharray="283"
                    strokeDashoffset={283 - (283 * progress) / 100}
                    strokeLinecap="round"
                />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-[10px] font-black text-slate-700">{Math.round(progress)}%</span>
            </div>
        </div>
      </div>

      {/* MAIN CARD CONTAINER - Professional Light Theme */}
      <div className="flex-1 min-h-0 relative group perspective-1000 flex flex-col">
        
        {/* Subtle decorative background blob */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-tr from-blue-50 to-slate-50 rounded-full blur-3xl -z-10 opacity-60"></div>

        {/* The Card - Clean White, Minimal Border */}
        <div 
            key={currentIndex}
            className="bg-white w-full h-full flex flex-col border border-slate-200 rounded-none animate-fade-in relative overflow-hidden"
        >
          {/* Top Decorative Line */}
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-900 via-blue-700 to-yellow-500"></div>

          {/* Question Text Area */}
          <div className="flex-shrink-0 flex flex-col items-center justify-center pt-8 pb-6 px-6 md:px-12 text-center relative z-10 bg-white">
            <span className="inline-block mb-4 px-3 py-1 bg-blue-50 text-blue-800 text-[10px] font-bold uppercase tracking-widest rounded-sm">
                Select the correct answer
            </span>
            <h3 className="text-xl md:text-3xl font-bold leading-snug font-sans text-slate-900 max-w-3xl">
              {currentQuestion.text}
            </h3>
          </div>

          {/* Options Grid - Scrollable Area */}
          <div className="flex-1 overflow-y-auto min-h-0 w-full px-4 md:px-12 pb-8 relative z-10 custom-scrollbar">
            <div className="grid gap-3 w-full max-w-3xl mx-auto">
                {currentQuestion.options.map((opt, index) => {
                const isSelected = answers[currentIndex] === index;
                const letter = String.fromCharCode(65 + index);

                return (
                    <button
                    key={index}
                    onClick={() => handleSelect(index)}
                    className={`
                        group relative w-full p-4 md:p-5 text-left transition-all duration-200 border-l-4
                        flex items-center gap-4 md:gap-6 bg-slate-50 hover:bg-slate-100
                        ${
                        isSelected
                            ? "border-l-blue-900 bg-white shadow-lg shadow-slate-200/50 z-20"
                            : "border-l-transparent border border-slate-200 hover:border-slate-300"
                        }
                    `}
                    >
                    {/* Letter Indicator */}
                    <div
                        className={`
                        w-10 h-10 flex items-center justify-center flex-shrink-0 transition-all duration-200 font-black text-sm font-sans rounded-full
                        ${
                            isSelected
                            ? "bg-blue-900 text-white scale-110"
                            : "bg-white border border-slate-300 text-slate-400 group-hover:border-slate-400 group-hover:text-slate-600"
                        }
                        `}
                    >
                        {letter}
                    </div>

                    {/* Option Text */}
                    <span className={`text-base md:text-lg transition-colors leading-tight ${isSelected ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>
                        {opt}
                    </span>
                    
                    {/* Checkmark */}
                    <div className={`ml-auto transition-all duration-200 ${isSelected ? "opacity-100 scale-100" : "opacity-0 scale-50"}`}>
                        <div className="w-6 h-6 rounded-full bg-green-500 flex items-center justify-center">
                            <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                    </div>
                    </button>
                );
                })}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Controls - Professional & Flat */}
      <div className="flex-shrink-0 flex items-center justify-between mt-6 px-2 md:px-0 max-w-4xl mx-auto w-full">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className={`
            group flex items-center gap-2 px-6 py-3 font-bold text-sm text-slate-500 transition-all uppercase tracking-wide
            ${
              currentIndex === 0
                ? "opacity-0 pointer-events-none"
                : "hover:text-slate-900"
            }
          `}
        >
          <span className="text-xl group-hover:-translate-x-1 transition-transform">←</span>
          <span>Back</span>
        </button>

        <button
          onClick={handleNext}
          disabled={answers[currentIndex] === -1}
          className={`
            relative px-8 md:px-10 py-3 md:py-4 font-bold text-sm md:text-base transition-all flex items-center gap-3 uppercase tracking-wider
            ${answers[currentIndex] !== -1 
                ? "bg-slate-900 text-white hover:bg-blue-900 shadow-md hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0" 
                : "bg-slate-200 text-slate-400 cursor-not-allowed"
            }
          `}
        >
          <span>{isLastQuestion ? "Finish & Spin" : "Next Question"}</span>
          <span className={`text-xl transition-transform ${answers[currentIndex] !== -1 ? "group-hover:translate-x-1" : ""}`}>→</span>
        </button>
      </div>

    </div>
  );
}