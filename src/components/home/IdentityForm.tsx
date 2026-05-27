"use client";

import CampaignBrandLogos from "@/features/branding/presentation/CampaignBrandLogos";
import type { BrandLogo } from "@/features/branding/domain/brandLogo";

interface IdentityFormProps {
  firstName: string;
  setFirstName: (value: string) => void;
  lastName: string;
  setLastName: (value: string) => void;
  startQuiz: () => void;
  isLoading: boolean;
  brandLogos: BrandLogo[];
  locationRequired?: boolean;
  headerTitle: string;
}

export default function IdentityForm({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  startQuiz,
  isLoading,
  brandLogos,
  locationRequired = false,
  headerTitle,
}: IdentityFormProps) {
  return (
    <div className="h-full w-full flex flex-col items-center justify-start pt-24 pb-10 px-4 animate-fade-in overflow-hidden bg-slate-50/50">
      <div className="w-full max-w-[440px] flex flex-col gap-8">
        <div className="text-center flex flex-col items-center">
          <CampaignBrandLogos
            logos={brandLogos}
            className="flex items-center justify-center gap-4 mb-6"
            logoClassName="h-20 w-auto object-contain"
          />
          <div className="space-y-1">
            <h1 className="text-lg font-bold text-slate-900 tracking-tight uppercase border-b-2 border-yellow-400 pb-1 inline-block">
              {headerTitle}
            </h1>
            <p className="text-slate-500 text-xs font-medium tracking-wide mt-2">
              ENTER YOUR OFFICIAL NAME TO BEGIN
            </p>
          </div>
        </div>

        <div className="w-full bg-white p-8 shadow-sm border-y md:border border-slate-200">
            <div className="space-y-6">
              <div className="group">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 group-focus-within:text-blue-900 transition-colors">
                  First Name
                </label>
                <input
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
                  placeholder="e.g. PETER"
                />
              </div>

              <div className="group">
                <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 group-focus-within:text-blue-900 transition-colors">
                  Last Name
                </label>
                <input
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 px-4 py-3.5 text-slate-900 text-sm font-semibold focus:bg-white focus:outline-none focus:border-blue-900 focus:ring-1 focus:ring-blue-900 transition-all placeholder:text-slate-400"
                  placeholder="e.g. ODHIS"
                />
              </div>

              {locationRequired ? (
                <p className="text-[11px] text-slate-500 font-medium leading-relaxed bg-blue-50 border border-blue-100 rounded-lg px-4 py-3">
                  This campaign uses location zones. When you start, your browser will ask for
                  permission to use your device location.
                </p>
              ) : null}

              <button
                onClick={startQuiz}
                disabled={isLoading || !firstName || !lastName}
                className={`
                  w-full mt-6 py-4 rounded-full font-bold text-sm tracking-[0.15em] uppercase transition-all duration-300
                  ${isLoading || !firstName || !lastName 
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed" 
                    : "bg-blue-900 text-white hover:bg-blue-800 shadow-lg shadow-blue-900/10 hover:shadow-blue-900/20 hover:-translate-y-0.5 active:translate-y-0"}
                `}
              >
                {isLoading ? (
                    <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        Verifying...
                    </span>
                ) : (
                    "Start Challenge"
                )}
              </button>
            </div>
        </div>
        
        <div className="text-center">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
                One Entry Per Person
                <span className="w-1.5 h-1.5 rounded-full bg-slate-300"></span>
            </p>
            <p className="mt-1 text-[9px] text-slate-400/70 tracking-wide">
                Device &amp; IP signals help enforce fairness. See privacy notice.
            </p>
        </div>
      </div>
    </div>
  );
}