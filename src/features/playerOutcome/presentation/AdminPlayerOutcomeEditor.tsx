"use client";

import type { PlayerOutcomeCopy } from "../domain/playerOutcomeCopy";

type AdminPlayerOutcomeEditorProps = {
  copy: PlayerOutcomeCopy;
  onChange: (copy: PlayerOutcomeCopy) => void;
  disabled?: boolean;
};

function Field({
  label,
  value,
  onChange,
  disabled,
  multiline = false,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  multiline?: boolean;
  placeholder?: string;
}) {
  const className =
    "w-full bg-slate-50 border border-slate-200 p-3 text-slate-900 font-medium focus:outline-none focus:border-blue-900 transition-colors rounded-sm";

  return (
    <div>
      <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">
        {label}
      </label>
      {multiline ? (
        <textarea
          rows={3}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={className}
        />
      ) : (
        <input
          type="text"
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={className}
        />
      )}
    </div>
  );
}

export default function AdminPlayerOutcomeEditor({
  copy,
  onChange,
  disabled = false,
}: AdminPlayerOutcomeEditorProps) {
  const update = (key: keyof PlayerOutcomeCopy, value: string) => {
    onChange({ ...copy, [key]: value });
  };

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Spin wheel win</h3>
        <Field
          label="Title"
          value={copy.winTitle ?? ""}
          disabled={disabled}
          onChange={(value) => update("winTitle", value)}
        />
        <Field
          label="Message"
          value={copy.winMessage ?? ""}
          disabled={disabled}
          multiline
          onChange={(value) => update("winMessage", value)}
        />
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Spin wheel consolation
        </h3>
        <Field
          label="Title"
          value={copy.consolationTitle ?? ""}
          disabled={disabled}
          onChange={(value) => update("consolationTitle", value)}
        />
        <Field
          label="Message"
          value={copy.consolationMessage ?? ""}
          disabled={disabled}
          multiline
          onChange={(value) => update("consolationMessage", value)}
        />
      </div>

      <div className="space-y-4">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
          Below score threshold
        </h3>
        <Field
          label="Title"
          value={copy.belowThresholdTitle ?? ""}
          disabled={disabled}
          onChange={(value) => update("belowThresholdTitle", value)}
        />
        <Field
          label="Salutation message"
          value={copy.belowThresholdMessage ?? ""}
          disabled={disabled}
          multiline
          onChange={(value) => update("belowThresholdMessage", value)}
        />
      </div>

      <div className="space-y-4 border-t border-slate-100 pt-6">
        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Exit button</h3>
        <p className="text-[10px] text-slate-400 font-medium">
          Optional link shown on final player screens. Leave the URL blank to keep the default Close
          or Back to Home behavior.
        </p>
        <Field
          label="Button label"
          value={copy.exitButtonLabel ?? ""}
          disabled={disabled}
          placeholder="Visit our site"
          onChange={(value) => update("exitButtonLabel", value)}
        />
        <Field
          label="Button URL"
          value={copy.exitButtonUrl ?? ""}
          disabled={disabled}
          placeholder="https://example.com"
          onChange={(value) => update("exitButtonUrl", value)}
        />
      </div>
    </div>
  );
}
