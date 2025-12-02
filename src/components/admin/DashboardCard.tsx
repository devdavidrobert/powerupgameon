// src/components/admin/DashboardCard.tsx
export default function DashboardCard({ title, href, icon, color }: { title: string; href: string; icon: string; color: string }) {
    const colors = {
      blue: "hover:border-blue-900",
      yellow: "hover:border-yellow-500",
      green: "hover:border-green-600",
    };
  
    return (
      <a href={href} className={`group bg-white p-8 border border-slate-200 shadow-sm ${colors[color as keyof typeof colors]} hover:shadow-lg transition-all duration-300`}>
        <div className={`w-12 h-12 bg-${color}-50 rounded-full flex items-center justify-center mb-6 group-hover:bg-${color}-600 transition-colors`}>
          <div className={`w-6 h-6 text-${color}-700 group-hover:text-white`} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wide mb-2 group-hover:text-blue-900">{title}</h3>
        <p className="text-sm text-slate-500">Manage {title.toLowerCase()}</p>
        <div className="mt-6 flex items-center text-xs font-bold text-blue-900 uppercase tracking-wider opacity-0 group-hover:opacity-100 transition-opacity">
          Manage {title} →
        </div>
      </a>
    );
  }