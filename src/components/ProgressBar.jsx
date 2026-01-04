export default function ProgressBar({ progress, nextMilestone, language }) {
    const percentage = Math.min(100, Math.max(0, progress));

    const nextName = nextMilestone
        ? ((language === 'en' && nextMilestone.name_en) ? nextMilestone.name_en : nextMilestone.name)
        : (language === 'is' ? 'Lokaáfangi' : 'Final Destination');

    return (
        <div className="w-full">
            <div className="flex justify-between items-end mb-2">
                <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                    {language === 'is' ? 'Næsti Áfangi' : 'Next Target'}
                </h2>
                <span className="text-xs font-mono text-amber-500 font-bold">
                    {percentage.toFixed(1)}%
                </span>
            </div>

            <div className="w-full bg-slate-700 rounded-full h-3 shadow-inner overflow-hidden border border-slate-600">
                <div
                    className="bg-gradient-to-r from-amber-600 to-amber-400 h-3 rounded-full transition-all duration-1000 ease-out shadow-[0_0_10px_rgba(245,158,11,0.5)]"
                    style={{ width: `${percentage}%` }}
                ></div>
            </div>

            <div className="mt-2 text-right">
                {/* We hide the name here explicitly as per Mystery Logic requests. 
              The 'Next Target' is a mystery to be solved. */}
            </div>
        </div>
    );
}
