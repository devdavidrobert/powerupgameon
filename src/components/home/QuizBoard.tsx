"use client";

import Image from "next/image";
import { useState } from "react";
import type { Question } from "@/types/question";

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
  
  // Calculate progress: (Completed / Total) * 100
  const progress = ((currentIndex + 1) / totalQuestions) * 100;

  const handleSelect = (optionIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[currentIndex] = optionIndex;
    setAnswers(newAnswers);
  };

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
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6 h-full flex flex-col justify-start pt-4 md:pt-16 pb-6 overflow-hidden">
      
      {/* Improved Header: Aligned & Clean */}
      <div className="flex-shrink-0 flex flex-col gap-4 mb-4 px-1">
        
        <Image
          src="https://www.steamenergydrink.com/wp-content/uploads/2024/10/Steamlogonew-768x332.png"
          alt="Steam Energy"
          width={768}
          height={332}
          className="h-8 md:h-10 w-auto object-contain self-start"
          priority
        />

        <div className="flex items-center justify-between w-full border-b border-slate-100 pb-2">
            <div className="flex items-baseline gap-2">
                <h2 className="text-xl md:text-3xl font-black text-slate-900 font-sans tracking-tight leading-none">
                Question {currentIndex + 1}
                </h2>
                <span className="text-xs md:text-sm font-bold text-slate-400">of {totalQuestions}</span>
            </div>
            
            <span className="text-[10px] md:text-xs font-black text-blue-900 bg-blue-50 px-3 py-1.5 rounded-full uppercase tracking-widest shadow-sm">
                {Math.round(progress)}% Complete
            </span>
        </div>
      </div>

      {/* MAIN CARD CONTAINER */}
      <div className="flex-1 min-h-0 relative group perspective-1000 flex flex-col">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-tr from-blue-50 to-slate-50 rounded-full blur-3xl -z-10 opacity-60"></div>

        <div 
            key={currentIndex}
            className="bg-white w-full h-full flex flex-col border border-slate-200 rounded-lg shadow-sm animate-fade-in relative overflow-hidden"
        >
          {/* Integrated Linear Progress Bar */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100 z-20">
            <div 
                className="h-full bg-gradient-to-r from-blue-900 via-blue-600 to-yellow-400 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(0,32,96,0.2)]"
                style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="flex-shrink-0 flex flex-col items-center justify-center pt-10 pb-6 px-6 md:px-12 text-center relative z-10 bg-white">
            <span className="inline-block mb-4 px-3 py-1 bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-widest rounded-sm border border-slate-100">
                Select the correct answer
            </span>
            <h3 className="text-lg md:text-2xl font-bold leading-snug font-sans text-slate-900 max-w-3xl">
              {currentQuestion.text}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 w-full px-4 md:px-12 pb-8 relative z-10 custom-scrollbar">
            <div className="grid gap-3 w-full max-w-2xl mx-auto">
                {currentQuestion.options.map((opt, index) => {
                const isSelected = answers[currentIndex] === index;
                const letter = String.fromCharCode(65 + index);

                return (
                    <button
                    key={index}
                    onClick={() => handleSelect(index)}
                    className={`
                        group relative w-full p-4 text-left transition-all duration-200 border-l-4 rounded-r-lg
                        flex items-center gap-4 bg-slate-50 hover:bg-slate-100
                        ${
                        isSelected
                            ? "border-l-blue-900 bg-white shadow-lg shadow-slate-200/50 z-20 ring-1 ring-slate-100"
                            : "border-l-transparent border-y border-r border-slate-100 hover:border-slate-200"
                        }
                    `}
                    >
                    <div
                        className={`
                        w-8 h-8 flex items-center justify-center flex-shrink-0 transition-all duration-200 font-black text-xs font-sans rounded-full
                        ${
                            isSelected
                            ? "bg-blue-900 text-white scale-110"
                            : "bg-white border border-slate-300 text-slate-400 group-hover:border-slate-400 group-hover:text-slate-600"
                        }
                        `}
                    >
                        {letter}
                    </div>

                    <span className={`text-sm md:text-base transition-colors leading-tight ${isSelected ? "font-bold text-slate-900" : "font-medium text-slate-600"}`}>
                        {opt}
                    </span>
                    
                    <div className={`ml-auto transition-all duration-200 ${isSelected ? "opacity-100 scale-100" : "opacity-0 scale-50"}`}>
                        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center shadow-sm shadow-green-200">
                            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                        </div>
                    </div>
                    </button>
                );
                })}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 flex items-center justify-between mt-6 px-2 md:px-0 max-w-4xl mx-auto w-full">
        <button
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className={`
            group flex items-center gap-2 px-4 py-3 font-bold text-xs text-slate-500 transition-all uppercase tracking-wide
            ${
              currentIndex === 0
                ? "opacity-0 pointer-events-none"
                : "hover:text-slate-900"
            }
          `}
        >
          <span className="text-lg group-hover:-translate-x-1 transition-transform">←</span>
          <span>Back</span>
        </button>

        <button
          onClick={handleNext}
          disabled={answers[currentIndex] === -1}
          className={`
            relative px-8 py-3.5 font-bold text-xs md:text-sm transition-all flex items-center gap-3 uppercase tracking-wider rounded-sm
            ${answers[currentIndex] !== -1 
                ? "bg-slate-900 text-white hover:bg-blue-900 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0" 
                : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
            }
          `}
        >
          <span>{isLastQuestion ? "Finish & Spin" : "Next Question"}</span>
          <span className={`text-lg transition-transform ${answers[currentIndex] !== -1 ? "group-hover:translate-x-1" : ""}`}>→</span>
        </button>
      </div>

    </div>
  );
}