export default function MilestoneFeed({ milestones, totalDistance, language, showFog = true }) {
    const t = {
        is: { title: "Áfangar" },
        en: { title: "Journal" } // Renamed to "Journal" for rpg feel
    }[language];

    return (
        <div className="flex-1 overflow-y-auto px-4 pb-20 scrollbar-hide">
            <h2 className="text-xs font-bold text-slate-500 mb-4 sticky top-0 bg-slate-900/95 backdrop-blur py-3 z-10 uppercase tracking-widest border-b border-slate-800">
                {t.title}
            </h2>

            <div className="space-y-6 relative">
                {/* Vertical Line Connector */}
                <div className="absolute left-[19px] top-4 bottom-0 w-0.5 bg-slate-800 -z-0"></div>

                {milestones.map((m, index) => {
                    const isReached = totalDistance >= m.cumulativeDistance;

                    // Logic: Is this the NEXT one? (First unreached)
                    // We find the first unreached milestone index.
                    const firstUnreachedIndex = milestones.findIndex(ms => totalDistance < ms.cumulativeDistance);
                    const isNextTarget = (index === firstUnreachedIndex);

                    // Logic: Is this in the far future?
                    const isFuture = !isReached && !isNextTarget;

                    // Common Details
                    const name = (language === 'en' && m.name_en) ? m.name_en : m.name;
                    const desc = (language === 'en' && m.description_en) ? m.description_en : m.description;

                    // --- 1. UNLOCKED (PAST) ---
                    if (isReached) {
                        return (
                            <div key={m.id} className="relative pl-12 fade-in">
                                {/* Connector Dot */}
                                <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-slate-800 border-2 border-amber-500 flex items-center justify-center text-amber-500 font-bold text-sm shadow-[0_0_15px_rgba(245,158,11,0.3)] z-10">
                                    ✓
                                </div>

                                <div className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700 shadow-lg">
                                    {m.image && (
                                        <div className="h-40 w-full relative">
                                            <img
                                                src={m.image}
                                                alt={name}
                                                className="w-full h-full object-cover"
                                                onError={(e) => { e.target.style.display = 'none' }}
                                            />
                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent opacity-80"></div>
                                            <div className="absolute bottom-3 left-4">
                                                <h3 className="text-lg font-bold text-white shadow-black drop-shadow-md">{name}</h3>
                                                <p className="text-xs text-amber-400 font-mono">{m.cumulativeDistance} km</p>
                                            </div>
                                        </div>
                                    )}
                                    <div className="p-4 pt-2">
                                        <p className="text-sm text-slate-400 leading-relaxed border-l-2 border-amber-500/30 pl-3">
                                            {desc}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        );
                    }

                    // --- 2. LOCKED (CURRENT TARGET) ---
                    if (isNextTarget) {
                        const remaining = (m.cumulativeDistance - totalDistance).toFixed(1);

                        // If Fog is ON, show mystery. If OFF, show details (but marked as "Target")
                        if (showFog) {
                            return (
                                <div key={m.id} className="relative pl-12">
                                    {/* Active Pulse Dot */}
                                    <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-600 flex items-center justify-center z-10">
                                        <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                                    </div>

                                    <div className="bg-slate-800/50 rounded-xl border-2 border-dashed border-slate-700 p-4 relative overflow-hidden group">
                                        {/* "Mystery" Overlay */}
                                        <div className="flex items-center gap-4">
                                            <div className="w-16 h-16 bg-slate-900 rounded-lg flex items-center justify-center border border-slate-700">
                                                <span className="text-2xl opacity-20">?</span>
                                            </div>
                                            <div>
                                                <h3 className="text-lg font-bold text-slate-500 tracking-widest">?????????</h3>
                                                <p className="text-xs text-amber-500 uppercase font-bold tracking-wider animate-pulse">
                                                    {language === 'is' ? 'Læst - Ganga þarf:' : 'Locked - Walk more:'} {remaining} km
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        } else {
                            // FOG OFF: Reveal logic
                            return (
                                <div key={m.id} className="relative pl-12 opacity-80">
                                    {/* Active Pulse Dot */}
                                    <div className="absolute left-0 top-0 w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-600 flex items-center justify-center z-10">
                                        <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                                    </div>

                                    <div className="bg-slate-800 rounded-xl overflow-hidden border border-slate-700/50 grayscale-[0.3]">
                                        {m.image && (
                                            <div className="h-40 w-full relative">
                                                <img src={m.image} alt={name} className="w-full h-full object-cover" onError={(e) => { e.target.style.display = 'none' }} />
                                                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent"></div>
                                                <div className="absolute bottom-3 left-4">
                                                    <h3 className="text-lg font-bold text-white opacity-90">{name}</h3>
                                                    <p className="text-xs text-amber-500/80 font-mono uppercase">Target: {remaining} km away</p>
                                                </div>
                                            </div>
                                        )}
                                        <div className="p-4 p-2">
                                            <p className="text-sm text-slate-500 leading-relaxed pl-3 italic">
                                                {desc}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        }
                    }

                    // --- 3. FUTURE (HIDDEN/FOG) ---
                    if (isFuture) {
                        if (showFog) {
                            // Only show small dots for future, no details
                            return (
                                <div key={m.id} className="relative pl-12 opacity-30">
                                    <div className="absolute left-2 top-2 w-6 h-6 rounded-full bg-slate-800 border border-slate-700 z-10"></div>
                                    <div className="h-6 flex items-center">
                                        <div className="h-2 w-12 bg-slate-800 rounded-full"></div>
                                    </div>
                                </div>
                            );
                        } else {
                            // Fog OFF: Show fully revealed but dim
                            return (
                                <div key={m.id} className="relative pl-12 opacity-60">
                                    <div className="absolute left-2 top-2 w-6 h-6 rounded-full bg-slate-800 border border-slate-600 z-10"></div>

                                    <div className="bg-slate-900 rounded-xl overflow-hidden border border-slate-800 grayscale">
                                        {m.image && (
                                            <div className="h-24 w-full relative">
                                                <img src={m.image} alt={name} className="w-full h-full object-cover opacity-50" />
                                                <div className="absolute bottom-2 left-4">
                                                    <h3 className="text-sm font-bold text-slate-400">{name}</h3>
                                                </div>
                                            </div>
                                        )}
                                        {!m.image && (
                                            <div className="p-4">
                                                <h3 className="text-sm font-bold text-slate-400">{name}</h3>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        }
                    }
                    return null;
                })}
            </div>
        </div>
    );
}
