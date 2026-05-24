"use client";

import type { AdminQuestion, InputValueMode, QuestionType } from "@/types/question";
import {
  defaultInputRules,
  defaultRatingConfig,
  questionTypeOf,
} from "@/types/question";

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

export type QuestionFormState = {
  text: string;
  type: QuestionType;
  options: string[];
  correctIndex: number;
  correctAnswer: string;
  correctRating: number | null;
  inputRules: AdminQuestion["inputRules"];
  rating: AdminQuestion["rating"];
};

export function questionToFormState(q: AdminQuestion): QuestionFormState {
  return {
    text: q.text,
    type: questionTypeOf(q),
    options: q.options?.length ? [...q.options] : ["", "", "", ""],
    correctIndex: q.correctIndex ?? 0,
    correctAnswer: q.correctAnswer ?? "",
    correctRating: q.correctRating ?? null,
    inputRules: q.inputRules ?? defaultInputRules(),
    rating: q.rating ?? defaultRatingConfig(),
  };
}

export function emptyFormState(order: number): QuestionFormState {
  void order;
  return {
    text: "",
    type: "multiple_choice",
    options: ["", "", "", ""],
    correctIndex: 0,
    correctAnswer: "",
    correctRating: null,
    inputRules: defaultInputRules(),
    rating: defaultRatingConfig(),
  };
}

export function formStateToPayload(state: QuestionFormState): Partial<AdminQuestion> {
  const base = { text: state.text.trim(), type: state.type };

  switch (state.type) {
    case "true_false":
      return { ...base, correctIndex: state.correctIndex };
    case "rating": {
      const payload: Partial<AdminQuestion> = { ...base, rating: state.rating };
      if (state.correctRating != null) {
        payload.correctRating = state.correctRating;
      }
      return payload;
    }
    case "input":
      return {
        ...base,
        inputRules: state.inputRules,
      };
    case "multiple_choice":
    default:
      return {
        ...base,
        options: (state.options ?? []).map((o) => o.trim()).filter(Boolean),
        correctIndex: state.correctIndex,
      };
  }
}

interface AdminQuestionFormProps {
  state: QuestionFormState;
  onChange: (state: QuestionFormState) => void;
}

export default function AdminQuestionForm({ state, onChange }: AdminQuestionFormProps) {
  const set = (patch: Partial<QuestionFormState>) => onChange({ ...state, ...patch });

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
              patch.options = ["", "", "", ""];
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

      {(state.type === "multiple_choice" || state.type === "true_false") && (
        <div className="space-y-4">
          {state.type === "multiple_choice" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(state.options ?? []).map((opt, i) => (
                <div
                  key={i}
                  className={`relative ${state.correctIndex === i ? "ring-2 ring-green-500 ring-offset-2" : ""}`}
                >
                  <div className="absolute left-0 top-0 bottom-0 w-10 flex items-center justify-center border-r border-slate-200 bg-slate-100 text-slate-500 font-bold text-xs">
                    {String.fromCharCode(65 + i)}
                  </div>
                  <input
                    value={opt}
                    onChange={(e) => {
                      const options = [...state.options];
                      options[i] = e.target.value;
                      set({ options });
                    }}
                    placeholder={`Option ${i + 1}`}
                    className="w-full pl-14 pr-12 py-3 bg-white border border-slate-200 text-sm focus:outline-none focus:border-blue-900"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2">
                    <input
                      type="radio"
                      name="correct-option"
                      checked={state.correctIndex === i}
                      onChange={() => set({ correctIndex: i })}
                      className="w-4 h-4 text-blue-900"
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex gap-6">
              {["True", "False"].map((label, i) => (
                <label key={label} className="flex items-center gap-2 font-bold text-slate-700">
                  <input
                    type="radio"
                    name="true-false-correct"
                    checked={state.correctIndex === i}
                    onChange={() => set({ correctIndex: i })}
                  />
                  {label} is correct
                </label>
              ))}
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
  return (
    <div className="pl-12 space-y-2">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{type.replace("_", " ")}</p>
      {type === "multiple_choice" || type === "true_false" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2">
          {(q.options ?? []).map((opt, i) => (
            <p
              key={`${q.id ?? q.text}-opt-${i}`}
              className={`text-sm flex items-center gap-2 ${
                i === q.correctIndex ? "text-green-700 font-bold" : "text-slate-500"
              }`}
            >
              {String.fromCharCode(65 + i)}. {opt}
            </p>
          ))}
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
          {q.correctRating != null ? ` · Correct: ${q.correctRating}` : " · Any rating accepted"}
        </p>
      )}
    </div>
  );
}
