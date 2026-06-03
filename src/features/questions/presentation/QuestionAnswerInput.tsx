"use client";

import CachedImage from "@/features/campaignAssets/presentation/CachedImage";
import type { Question, QuestionAnswerValue } from "@/types/question";
import { resolveQuestionType } from "@/features/questions/domain/normalizeQuestion";
import {
  defaultTrueFalseOptions,
  optionLabel,
} from "@/features/questions/domain/questionOptions";
import {
  questionAllowsMultipleSelections,
  toggleMultiSelectIndex,
  toggleRatingValue,
  toggleSingleSelectIndex,
  validateInputAnswer,
} from "../domain/answers";
import {
  ratingConfigWithLabels,
  ratingEndpointLabel,
} from "../domain/ratingLabels";

interface QuestionAnswerInputProps {
  question: Question;
  value: QuestionAnswerValue | null;
  onChange: (value: QuestionAnswerValue | null) => void;
  inputError: string | null;
  onInputError: (message: string | null) => void;
}

export default function QuestionAnswerInput({
  question,
  value,
  onChange,
  inputError,
  onInputError,
}: QuestionAnswerInputProps) {
  const type = resolveQuestionType(question);

  if (type === "multiple_choice" || type === "true_false") {
    const options =
      question.options?.length
        ? question.options
        : type === "true_false"
          ? defaultTrueFalseOptions()
          : [];
    const multiSelect = type === "multiple_choice" && questionAllowsMultipleSelections(question);
    const selectedIndices = multiSelect
      ? Array.isArray(value)
        ? value
        : []
      : typeof value === "number"
        ? [value]
        : [];

    return (
      <div className="grid gap-3 w-full max-w-2xl mx-auto">
        {options.map((opt, index) => {
          const isSelected = selectedIndices.includes(index);
          const letter = String.fromCharCode(65 + index);
          const label = optionLabel(opt);
          const imageUrl = opt.imageUrl?.trim();

          return (
            <button
              key={index}
              type="button"
              onClick={() => {
                if (multiSelect) {
                  onChange(toggleMultiSelectIndex(value, index));
                  return;
                }
                onChange(toggleSingleSelectIndex(value, index));
              }}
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
                  w-8 h-8 flex items-center justify-center flex-shrink-0 transition-all duration-200 font-black text-xs font-sans
                  ${
                    multiSelect ? "rounded-md" : "rounded-full"
                  }
                  ${
                    isSelected
                      ? "bg-blue-900 text-white scale-110"
                      : "bg-white border border-slate-300 text-slate-400 group-hover:border-slate-400 group-hover:text-slate-600"
                  }
                `}
              >
                {multiSelect && isSelected ? "✓" : letter}
              </div>
              {imageUrl ? (
                <CachedImage
                  src={imageUrl}
                  alt={label}
                  className="w-12 h-12 md:w-14 md:h-14 object-contain flex-shrink-0 rounded border border-slate-100 bg-white"
                />
              ) : null}
              <span
                className={`text-sm md:text-base transition-colors leading-tight ${
                  isSelected ? "font-bold text-slate-900" : "font-medium text-slate-600"
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    );
  }

  if (type === "rating") {
    const config = ratingConfigWithLabels(question.rating);
    const min = config.min;
    const max = config.max;
    const values = Array.from({ length: Math.max(0, max - min + 1) }, (_, i) => min + i);
    const selected = typeof value === "number" ? value : null;

    return (
      <div className="w-full max-w-2xl mx-auto space-y-4">
        <div className="flex justify-between text-xs font-bold text-slate-400 uppercase tracking-widest">
          <span>{ratingEndpointLabel(config.minLabel, min)}</span>
          <span>{ratingEndpointLabel(config.maxLabel, max)}</span>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          {values.map((n) => {
            const isSelected = selected === n;
            return (
              <button
                key={n}
                type="button"
                onClick={() => onChange(toggleRatingValue(value, n))}
                className={`
                  w-12 h-12 md:w-14 md:h-14 rounded-full font-black text-lg transition-all
                  ${
                    isSelected
                      ? "bg-blue-900 text-white shadow-lg scale-110"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                  }
                `}
              >
                {n}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const rules = question.inputRules;
  const textValue = typeof value === "string" ? value : "";
  const isMultiline = rules?.valueMode === "multiline";
  const inputMode =
    rules?.valueMode === "number" ? "decimal" : rules?.valueMode === "mixed" ? "text" : "text";

  const handleChange = (next: string) => {
    onChange(next);
    onInputError(validateInputAnswer(next, rules));
  };

  const InputTag = isMultiline ? "textarea" : "input";

  return (
    <div className="w-full max-w-2xl mx-auto space-y-2">
      <InputTag
        value={textValue}
        onChange={(e) => handleChange(e.target.value)}
        inputMode={isMultiline ? undefined : inputMode}
        rows={isMultiline ? 4 : undefined}
        placeholder={rules?.placeholder ?? "Your answer..."}
        className="w-full p-4 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 min-h-[3rem] resize-y"
      />
      {inputError && (
        <p className="text-sm font-semibold text-red-600" role="alert">
          {inputError}
        </p>
      )}
    </div>
  );
}
