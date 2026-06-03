"use client";

import { useEffect, useState } from "react";
import QuestionAnswerInput from "@/features/questions/presentation/QuestionAnswerInput";
import CampaignBrandLogos from "@/features/branding/presentation/CampaignBrandLogos";
import type { BrandLogo } from "@/features/branding/domain/brandLogo";
import {
  canProceedFromQuestion,
  isQuestionAnswered,
  validateInputAnswer,
} from "@/features/questions/domain/answers";
import type { Question, QuestionAnswerValue } from "@/types/question";
import { questionIsOptional } from "@/types/question";
import { resolveQuestionType } from "@/features/questions/domain/normalizeQuestion";

interface QuizBoardProps {
  questions: Question[];
  answers: Array<QuestionAnswerValue | null>;
  setAnswers: (answers: Array<QuestionAnswerValue | null>) => void;
  goToSpin: () => void;
  brandLogos: BrandLogo[];
  initialQuestionIndex?: number;
  onQuestionIndexChange?: (index: number) => void;
}

export default function QuizBoard({
  questions,
  answers,
  setAnswers,
  goToSpin,
  brandLogos,
  initialQuestionIndex = 0,
  onQuestionIndexChange,
}: QuizBoardProps) {
  const [currentIndex, setCurrentIndex] = useState(() =>
    Math.min(Math.max(0, initialQuestionIndex), Math.max(0, questions.length - 1))
  );
  const [inputError, setInputError] = useState<string | null>(null);

  useEffect(() => {
    const maxIndex = Math.max(0, questions.length - 1);
    setCurrentIndex((prev) => Math.min(Math.max(0, initialQuestionIndex), maxIndex));
  }, [initialQuestionIndex, questions.length]);

  const setQuestionIndex = (index: number) => {
    setCurrentIndex(index);
    onQuestionIndexChange?.(index);
  };

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];

  if (!currentQuestion || totalQuestions === 0) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 py-16 text-center text-slate-500 font-medium">
        No questions are available for this campaign yet.
      </div>
    );
  }
  const isLastQuestion = currentIndex === totalQuestions - 1;
  const progress = ((currentIndex + 1) / totalQuestions) * 100;
  const currentAnswer = answers[currentIndex];
  const answered = isQuestionAnswered(currentQuestion, currentAnswer);
  const canProceed = canProceedFromQuestion(currentQuestion, currentAnswer);
  const isOptional = questionIsOptional(currentQuestion);

  const updateAnswer = (value: QuestionAnswerValue | null) => {
    const next = [...answers];
    next[currentIndex] = value;
    setAnswers(next);
  };

  const handleNext = () => {
    if (resolveQuestionType(currentQuestion) === "input" && currentAnswer != null) {
      const err = validateInputAnswer(String(currentAnswer), currentQuestion.inputRules);
      if (err) {
        setInputError(err);
        return;
      }
    }

    if (isLastQuestion) {
      goToSpin();
    } else {
      setInputError(null);
      setQuestionIndex(currentIndex + 1);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setInputError(null);
      setQuestionIndex(currentIndex - 1);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 md:px-6 h-full flex flex-col justify-start pt-4 md:pt-16 pb-6 overflow-hidden">
      <div className="flex-shrink-0 flex flex-col gap-4 mb-4 px-1">
        <CampaignBrandLogos
          logos={brandLogos}
          className="flex items-center gap-4 self-start"
          logoHeightClass="h-8 md:h-10"
          logoWidthClass="w-[4.5rem] md:w-[5.5rem]"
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

      <div className="flex-1 min-h-0 relative group perspective-1000 flex flex-col">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120%] h-[120%] bg-gradient-to-tr from-blue-50 to-slate-50 rounded-full blur-3xl -z-10 opacity-60"></div>

        <div
          key={currentIndex}
          className="bg-white w-full h-full flex flex-col border border-slate-200 rounded-lg shadow-sm animate-fade-in relative overflow-hidden"
        >
          <div className="absolute top-0 left-0 w-full h-1.5 bg-slate-100 z-20">
            <div
              className="h-full bg-gradient-to-r from-blue-900 via-blue-600 to-yellow-400 transition-all duration-700 ease-out shadow-[0_0_10px_rgba(0,32,96,0.2)]"
              style={{ width: `${progress}%` }}
            ></div>
          </div>

          <div className="flex-shrink-0 flex flex-col items-center justify-center pt-10 pb-6 px-6 md:px-12 text-center relative z-10 bg-white">
            {isOptional ? (
              <span className="mb-3 inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">
                Optional
              </span>
            ) : null}
            <h3 className="text-lg md:text-2xl font-bold leading-snug font-sans text-slate-900 max-w-3xl">
              {currentQuestion.text}
            </h3>
          </div>

          <div className="flex-1 overflow-y-auto min-h-0 w-full px-4 md:px-12 pb-8 relative z-10 custom-scrollbar">
            <QuestionAnswerInput
              question={currentQuestion}
              value={currentAnswer}
              onChange={updateAnswer}
              inputError={inputError}
              onInputError={setInputError}
            />
          </div>
        </div>
      </div>

      <div className="flex-shrink-0 flex items-center justify-between mt-6 px-2 md:px-0 max-w-4xl mx-auto w-full">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentIndex === 0}
          className={`
            group flex items-center gap-2 px-4 py-3 font-bold text-xs text-slate-500 transition-all uppercase tracking-wide
            ${currentIndex === 0 ? "opacity-0 pointer-events-none" : "hover:text-slate-900"}
          `}
        >
          <span className="text-lg group-hover:-translate-x-1 transition-transform">←</span>
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleNext}
          disabled={!canProceed || !!inputError}
          className={`
            relative px-8 py-3.5 font-bold text-xs md:text-sm transition-all flex items-center gap-3 uppercase tracking-wider rounded-sm
            ${
              canProceed && !inputError
                ? "bg-slate-900 text-white hover:bg-blue-900 shadow-lg hover:shadow-xl hover:-translate-y-0.5 active:translate-y-0"
                : "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
            }
          `}
        >
          <span>
            {isLastQuestion
              ? "Finish & Spin"
              : isOptional && !answered
                ? "Skip"
                : "Next Question"}
          </span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
}
