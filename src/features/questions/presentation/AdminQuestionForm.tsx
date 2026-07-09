"use client";

import type { AdminQuestion, InputValueMode, QuestionOption, QuestionType } from "@/types/question";
import { defaultInputRules, defaultRatingConfig, questionTypeOf } from "@/types/question";
import {
  defaultTrueFalseOptions,
  emptyMultipleChoiceOptions,
  optionLabel,
  parseQuestionOptions,
} from "@/features/questions/domain/questionOptions";
import {
  emptyFormState,
  formStateToPayload,
  questionToFormState,
  type QuestionFormState,
} from "@/features/questions/application/questionFormState";
import { useResolvedImageSrc } from "@/features/campaignAssets/application/useResolvedImageSrc";
import OptionImageUpload from "./OptionImageUpload";

export {
  emptyFormState,
  formStateToPayload,
  questionToFormState,
  type QuestionFormState,
};

function OptionImageThumb({ src }: { src: string }) {
  const previewSrc = useResolvedImageSrc(src, { admin: true });
  if (!previewSrc) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={previewSrc} alt="" className="h-6 w-6 object-contain" />;
}

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "true_false", label: "True / false" },
  { value: "input", label: "Open input" },
  { value: "rating", label: "Rating" },
];

const INPUT_MODES: { value: InputValueMode; label: string }[] = [
  { value: "text", label: "Text" },
  { value: "number", label: "Numbers" },
  { value: "multiline", label: "Multiline" },
  { value: "mixed", label: "Letters + numbers" },
];

interface AdminQuestionFormProps {
  state: QuestionFormState;
  onChange: (state: QuestionFormState) => void;
  /** Required for option image uploads when editing an existing question. */
  questionId?: string;
}

export default function AdminQuestionForm({ state, onChange, questionId }: AdminQuestionFormProps) {
  const set = (patch: Partial<QuestionFormState>) => onChange({ ...state, ...patch });

  const updateOption = (index: number, patch: Partial<QuestionOption>) => {
    const options = [...state.options];
    options[index] = { ...options[index], ...patch };
    set({ options });
  };

  return (
    <div className="space-y-6">
      <div>
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
          Question type
        </label>
        <select
          value={state.type}
          onChange={(e) => {
            const type = e.target.value as QuestionType;
            const patch: Partial<QuestionFormState> = { type };
            if (type === "multiple_choice" && !state.options?.length) {
              patch.options = emptyMultipleChoiceOptions();
            }
            if (type === "true_false") {
              patch.options = defaultTrueFalseOptions();
              patch.correctIndex = 0;
            }
            set(patch);
          }}
          className="w-full p-3 bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-900"
        >
          {QUESTION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
          Question text
        </label>
        <input
          placeholder="Enter question..."
          value={state.text}
          onChange={(e) => set({ text: e.target.value })}
          className="w-full p-4 bg-slate-50 border border-slate-200 text-slate-900 focus:outline-none focus:border-blue-900 transition-colors"
        />
      </div>

      <label className="flex items-start gap-3 p-4 border border-slate-200 bg-slate-50/80 cursor-pointer">
        <input
          type="checkbox"
          checked={state.optional}
          onChange={(e) => set({ optional: e.target.checked })}
          className="mt-1 w-4 h-4 text-blue-900"
        />
        <span>
          <span className="block text-sm font-bold text-slate-800">Optional question</span>
          <span className="block text-xs text-slate-500 mt-1">
            Players can skip this question without answering. Skipped answers are stored as empty.
          </span>
        </span>
      </label>

      {(state.type === "multiple_choice" || state.type === "true_false") && (
        <div className="space-y-4">
          <label className="flex items-start gap-3 p-4 border border-slate-200 bg-slate-50/80 cursor-pointer">
            <input
              type="checkbox"
              checked={state.acceptAnyAnswer}
              onChange={(e) => set({ acceptAnyAnswer: e.target.checked })}
              className="mt-1 w-4 h-4 text-blue-900"
            />
            <span>
              <span className="block text-sm font-bold text-slate-800">Questionnaire mode</span>
              <span className="block text-xs text-slate-500 mt-1">
                Any answer is accepted. This question will not affect the player&apos;s spin score.
              </span>
            </span>
          </label>

          {state.type === "multiple_choice" ? (
            <label className="flex items-start gap-3 p-4 border border-slate-200 bg-slate-50/80 cursor-pointer">
              <input
                type="checkbox"
                checked={state.allowMultipleSelections}
                onChange={(e) => {
                  const allowMultipleSelections = e.target.checked;
                  const patch: Partial<QuestionFormState> = { allowMultipleSelections };
                  if (allowMultipleSelections && !state.acceptAnyAnswer) {
                    patch.correctIndices =
                      state.correctIndices.length > 0
                        ? state.correctIndices
                        : [state.correctIndex];
                  }
                  set(patch);
                }}
                className="mt-1 w-4 h-4 text-blue-900"
              />
              <span>
                <span className="block text-sm font-bold text-slate-800">Allow multiple selections</span>
                <span className="block text-xs text-slate-500 mt-1">
                  Players can choose more than one option. When scored, they must match all correct
                  choices exactly.
                </span>
              </span>
            </label>
          ) : null}

          {state.type === "multiple_choice" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(state.options ?? []).map((opt, i) => {
                const isCorrect = state.acceptAnyAnswer
                  ? false
                  : state.allowMultipleSelections
                    ? state.correctIndices.includes(i)
                    : state.correctIndex === i;

                return (
                <div
                  key={i}
                  className={`relative ${isCorrect ? "ring-2 ring-green-500 ring-offset-2" : ""}`}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center border-r border-slate-200 bg-slate-100 text-slate-500 font-bold text-xs z-10">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <div className="pl-12 pr-3 py-3 bg-white border border-slate-200 space-y-2">
                    <div className="flex items-start gap-2">
                      <input
                        value={opt.label}
                        onChange={(e) => updateOption(i, { label: e.target.value })}
                        placeholder={`Option ${i + 1}`}
                        className="flex-1 py-1 text-sm focus:outline-none focus:border-b focus:border-blue-900"
                      />
                      {!state.acceptAnyAnswer ? (
                        state.allowMultipleSelections ? (
                          <input
                            type="checkbox"
                            checked={state.correctIndices.includes(i)}
                            onChange={() => {
                              const next = state.correctIndices.includes(i)
                                ? state.correctIndices.filter((idx) => idx !== i)
                                : [...state.correctIndices, i].sort((a, b) => a - b);
                              set({ correctIndices: next });
                            }}
                            className="w-4 h-4 text-blue-900 mt-1"
                            title="Mark as correct"
                          />
                        ) : (
                          <input
                            type="radio"
                            name="correct-option"
                            checked={state.correctIndex === i}
                            onChange={() => set({ correctIndex: i })}
                            className="w-4 h-4 text-blue-900 mt-1"
                            title="Mark as correct"
                          />
                        )
                      ) : null}
                    </div>
                    {questionId ? (
                      <OptionImageUpload
                        questionId={questionId}
                        optionIndex={i}
                        imageUrl={opt.imageUrl}
                        optionLabel={opt.label}
                        onUploaded={(imageUrl) => updateOption(i, { imageUrl })}
                      />
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">
                        Save the question first to upload option images.
                      </p>
                    )}
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-500">
                Customize the labels for each choice (e.g. Yes / No, Agree / Disagree).
              </p>
              {(state.options.length >= 2 ? state.options.slice(0, 2) : defaultTrueFalseOptions()).map(
                (opt, i) => (
                  <div
                    key={i}
                    className={`flex flex-wrap items-start gap-4 p-4 border border-slate-200 bg-white ${
                      !state.acceptAnyAnswer && state.correctIndex === i
                        ? "ring-2 ring-green-500 ring-offset-2"
                        : ""
                    }`}
                  >
                    <div className="flex-1 min-w-[10rem] space-y-2">
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        Choice {i + 1} label
                      </label>
                      <input
                        value={opt.label}
                        onChange={(e) => updateOption(i, { label: e.target.value })}
                        placeholder={i === 0 ? "True" : "False"}
                        className="w-full p-2 border border-slate-200 text-sm focus:outline-none focus:border-blue-900"
                      />
                      {questionId ? (
                        <OptionImageUpload
                          questionId={questionId}
                          optionIndex={i}
                          imageUrl={opt.imageUrl}
                          optionLabel={opt.label}
                          onUploaded={(imageUrl) => updateOption(i, { imageUrl })}
                        />
                      ) : null}
                    </div>
                    {!state.acceptAnyAnswer ? (
                      <label className="flex items-center gap-2 font-bold text-slate-700 pt-6">
                        <input
                          type="radio"
                          name="true-false-correct"
                          checked={state.correctIndex === i}
                          onChange={() => set({ correctIndex: i })}
                        />
                        is correct
                      </label>
                    ) : null}
                  </div>
                )
              )}
            </div>
          )}
        </div>
      )}

      {state.type === "input" && (
        <div className="space-y-4 border border-slate-100 p-4 bg-slate-50/50">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Input rules</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Value mode
              </label>
              <select
                value={state.inputRules?.valueMode ?? "text"}
                onChange={(e) =>
                  set({
                    inputRules: {
                      ...defaultInputRules(),
                      ...state.inputRules,
                      valueMode: e.target.value as InputValueMode,
                    },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              >
                {INPUT_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Placeholder
              </label>
              <input
                value={state.inputRules?.placeholder ?? ""}
                onChange={(e) =>
                  set({
                    inputRules: {
                      ...defaultInputRules(),
                      ...state.inputRules,
                      placeholder: e.target.value,
                    },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Min length
              </label>
              <input
                type="number"
                value={state.inputRules?.minLength ?? ""}
                onChange={(e) =>
                  set({
                    inputRules: {
                      ...defaultInputRules(),
                      ...state.inputRules,
                      minLength: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Max length
              </label>
              <input
                type="number"
                value={state.inputRules?.maxLength ?? ""}
                onChange={(e) =>
                  set({
                    inputRules: {
                      ...defaultInputRules(),
                      ...state.inputRules,
                      maxLength: e.target.value ? Number(e.target.value) : undefined,
                    },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Open-ended — any valid answer from the player is accepted (no correct answer to set).
          </p>
        </div>
      )}

      {state.type === "rating" && (
        <div className="space-y-4 border border-slate-100 p-4 bg-slate-50/50">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Min</label>
              <input
                type="number"
                value={state.rating?.min ?? 1}
                onChange={(e) =>
                  set({
                    rating: { ...defaultRatingConfig(), ...state.rating, min: Number(e.target.value) },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Max</label>
              <input
                type="number"
                value={state.rating?.max ?? 5}
                onChange={(e) =>
                  set({
                    rating: { ...defaultRatingConfig(), ...state.rating, max: Number(e.target.value) },
                  })
                }
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Min label
              </label>
              <input
                value={state.rating?.minLabel ?? ""}
                onChange={(e) =>
                  set({
                    rating: { ...defaultRatingConfig(), ...state.rating, minLabel: e.target.value },
                  })
                }
                placeholder="e.g. Low"
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
                Max label
              </label>
              <input
                value={state.rating?.maxLabel ?? ""}
                onChange={(e) =>
                  set({
                    rating: { ...defaultRatingConfig(), ...state.rating, maxLabel: e.target.value },
                  })
                }
                placeholder="e.g. High"
                className="w-full p-2 border border-slate-200 bg-white text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">
              Correct rating (optional)
            </label>
            <input
              type="number"
              value={state.correctRating ?? ""}
              onChange={(e) => {
                const raw = e.target.value.trim();
                set({ correctRating: raw === "" ? null : Number(raw) });
              }}
              placeholder="Leave blank — any rating is accepted"
              className="w-full p-2 border border-slate-200 bg-white text-sm max-w-[8rem]"
            />
          </div>
          <p className="text-xs text-slate-500">
            Open-ended — players only need to pick a rating on the scale unless you set a correct value.
          </p>
        </div>
      )}
    </div>
  );
}

export function AdminQuestionSummary({ q }: { q: AdminQuestion }) {
  const type = questionTypeOf(q);
  const options = parseQuestionOptions(q.options as unknown[]);
  return (
    <div className="pl-12 space-y-2">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{type.replace("_", " ")}</p>
      {q.optional ? (
        <p className="text-sm text-slate-500 italic">Optional — players may skip</p>
      ) : null}
      {type === "multiple_choice" || type === "true_false" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
          {q.acceptAnyAnswer ? (
            <p className="text-sm text-slate-500 italic col-span-full">
              Questionnaire — any answer accepted
            </p>
          ) : null}
          {type === "multiple_choice" && q.allowMultipleSelections ? (
            <p className="text-sm text-slate-500 italic col-span-full">
              Multiple selections allowed
            </p>
          ) : null}
          {options.map((opt, i) => {
            const correctIndices =
              q.allowMultipleSelections && Array.isArray(q.correctIndices) && q.correctIndices.length
                ? q.correctIndices
                : q.correctIndex != null
                  ? [q.correctIndex]
                  : [];
            const isCorrect = !q.acceptAnyAnswer && correctIndices.includes(i);

            return (
            <p
              key={`${q.id ?? q.text}-opt-${i}`}
              className={`text-sm flex items-center gap-2 ${
                isCorrect ? "text-green-700 font-bold" : "text-slate-500"
              }`}
            >
              {String.fromCharCode(65 + i)}. {optionLabel(opt)}
              {opt.imageUrl ? <OptionImageThumb src={opt.imageUrl} /> : null}
            </p>
            );
          })}
        </div>
      ) : null}
      {type === "input" && (
        <p className="text-sm text-slate-500">
          Mode: {q.inputRules?.valueMode ?? "text"} · Open-ended (any valid answer)
        </p>
      )}
      {type === "rating" && (
        <p className="text-sm text-slate-500">
          Scale {q.rating?.min}–{q.rating?.max}
          {q.rating?.minLabel?.trim() || q.rating?.maxLabel?.trim()
            ? ` (${[q.rating?.minLabel?.trim(), q.rating?.maxLabel?.trim()].filter(Boolean).join(" → ")})`
            : ""}
          {q.correctRating != null ? ` · Correct: ${q.correctRating}` : " · Any rating accepted"}
        </p>
      )}
    </div>
  );
}
