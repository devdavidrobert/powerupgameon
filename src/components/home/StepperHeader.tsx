"use client";

import type { Question } from "@/domain/entities/question";

interface StepperHeaderProps {
  stage: "name" | "quiz";
  questions: Question[];
  answers: number[];
}

export default function StepperHeader({ stage, questions, answers }: StepperHeaderProps) {
  const steps = [
    { id: 1, label: "Identity", active: stage === "name", completed: stage === "quiz" },
    { id: 2, label: "Challenge", active: stage === "quiz", completed: false },
    { id: 3, label: "Rewards", active: false, completed: false },
  ];

  // Calculate overall progress for the connector line
  const activeStepIndex = steps.findIndex(s => s.active);
  const progressPercentage = (activeStepIndex / (steps.length - 1)) * 100;

  // Calculate quiz specific progress
  const answeredCount = answers.filter(a => a !== -1).length;
  const quizProgress = questions.length > 0 ? (answeredCount / questions.length) * 100 : 0;

  return (
    <div className="sticky top-6 z-50 px-4 mb-4 flex justify-center pointer-events-none">
      <div className="pointer-events-auto transition-all duration-500 min-w-[320px] md:min-w-[420px] relative group">
        
        {/* Step Indicators Container */}
        <div className="relative flex items-center justify-between z-10 py-2">
          
          {/* Background Line */}
          <div className="absolute top-1/2 left-2 right-2 h-1 bg-slate-200 -z-20 transform -translate-y-1/2 rounded-full" />
          
          {/* Active Progress Line (Connects Steps) */}
          <div 
            className="absolute top-1/2 left-2 h-1 bg-gradient-to-r from-blue-600 to-purple-600 -z-10 transform -translate-y-1/2 rounded-full transition-all duration-1000 ease-in-out shadow-[0_0_10px_rgba(37,99,235,0.3)]"
            style={{ width: `calc(${progressPercentage}% - 16px)` }} 
          />

          {steps.map((step) => {
            const isActive = step.active;
            const isCompleted = step.completed;

            return (
              <div
                key={step.id}
                className="relative flex flex-col items-center group/step cursor-default"
              >
                {/* Circle Indicator */}
                <div
                  className={`
                    w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500 z-10 border-[3px]
                    ${isActive 
                      ? "bg-white border-blue-600 text-blue-600 scale-110 shadow-lg shadow-blue-600/20" 
                      : isCompleted 
                        ? "bg-gradient-to-br from-blue-600 to-blue-700 border-transparent text-white scale-100 shadow-md" 
                        : "bg-slate-100 border-slate-300 text-slate-400 scale-90"
                    }
                  `}
                >
                  {isCompleted ? (
                    <svg className="w-5 h-5 animate-fade-in" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    <span className={`text-sm font-black font-sans ${isActive ? "animate-pulse" : ""}`}>
                      {step.id}
                    </span>
                  )}
                  
                  {/* Active Ripple/Ring Effect */}
                  {isActive && (
                    <span className="absolute inset-0 rounded-full border-2 border-blue-500 opacity-75 animate-ping"></span>
                  )}
                </div>

                {/* Label */}
                <span
                  className={`
                    absolute top-full mt-2 text-[10px] uppercase tracking-widest font-bold whitespace-nowrap transition-all duration-300
                    ${isActive 
                      ? "text-blue-900 transform translate-y-0 opacity-100" 
                      : "text-slate-400 transform -translate-y-2 opacity-0 md:opacity-100 md:translate-y-0"
                    }
                  `}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Quiz Micro-Progress Bar (Floating below) */}
        <div 
           className={`
             absolute -bottom-2 left-2 right-2 h-1 bg-slate-200/50 rounded-full overflow-hidden transition-all duration-500
             ${stage === "quiz" ? "opacity-100" : "opacity-0"}
           `}
        >
           <div 
              className="h-full bg-gradient-to-r from-yellow-400 via-orange-500 to-yellow-400 transition-all duration-700 ease-out"
              style={{ width: `${quizProgress}%`, backgroundSize: '200% auto' }}
           />
        </div>
      </div>
    </div>
  );
}