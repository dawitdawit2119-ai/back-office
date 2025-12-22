import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function RevenueChart() {
  // Simple SVG-based placeholder for monochrome chart
  return (
    <Card className="border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm">
      <CardHeader>
        <CardTitle className="text-sm font-bold uppercase tracking-widest text-zinc-500">Revenue Performance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full flex flex-col items-center justify-center relative">
          <svg className="w-full h-full" viewBox="0 0 800 300">
             {/* Simple Area Chart SVG */}
            <defs>
              <linearGradient id="gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.2" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 250 L100 200 L200 230 L300 150 L400 180 L500 100 L600 120 L700 50 L800 80 V300 H0 Z"
              fill="url(#gradient)"
              className="text-zinc-900 dark:text-zinc-100"
            />
            <path
              d="M0 250 L100 200 L200 230 L300 150 L400 180 L500 100 L600 120 L700 50 L800 80"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="text-zinc-900 dark:text-zinc-100"
            />
            {/* Grid Lines */}
            <line x1="0" y1="250" x2="800" y2="250" stroke="currentColor" strokeOpacity="0.1" className="text-zinc-400" />
            <line x1="0" y1="150" x2="800" y2="150" stroke="currentColor" strokeOpacity="0.1" className="text-zinc-400" />
            <line x1="0" y1="50" x2="800" y2="50" stroke="currentColor" strokeOpacity="0.1" className="text-zinc-400" />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center bg-white/50 dark:bg-zinc-900/50 backdrop-blur-[1px] rounded opacity-0 hover:opacity-100 transition-opacity cursor-pointer">
             <span className="text-xs font-bold uppercase tracking-widest text-zinc-900 dark:text-zinc-100">Live Analytics Coming Soon</span>
          </div>
          <div className="flex justify-between w-full mt-4">
             {['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG'].map(m => (
               <span key={m} className="text-[10px] font-bold text-zinc-400">{m}</span>
             ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
