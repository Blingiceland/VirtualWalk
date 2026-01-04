

export default function PassportModal({ isOpen, onClose, reachedMilestones, routeData, language }) {
    if (!isOpen) return null;

    const t = {
        is: { title: "Vegabréf", subtitle: "Safnaðu stimplum á göngunni" },
        en: { title: "Passport", subtitle: "Collect stamps on your journey" }
    }[language];

    // Grid of all milestones
    // Reached = Stamp. Unreached = Empty/Placeholder.

    return (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onClose}></div>

            <div className="relative w-full max-w-lg bg-[#2c1810] border-4 border-[#8B4513] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
                {/* Book Texture Overlay/Gradient */}
                <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/leather.png')] opacity-30 pointer-events-none"></div>

                {/* Header */}
                <div className="bg-[#3e2723] p-4 text-center border-b-2 border-[#5d4037] relative z-10 shadow-lg">
                    <h2 className="text-2xl font-serif font-bold text-amber-500 uppercase tracking-widest text-shadow drop-shadow-md">{t.title}</h2>
                    <p className="text-xs text-amber-200/60 font-mono mt-1 uppercase tracking-wider">{t.subtitle}</p>

                    <button
                        onClick={onClose}
                        className="absolute top-4 right-4 text-amber-500/50 hover:text-amber-500 transition-colors"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="m15 9-6 6" /><path d="m9 9 6 6" /></svg>
                    </button>
                </div>

                {/* Pages Content */}
                <div className="flex-1 overflow-y-auto p-6 bg-[#f5e6d3] relative">
                    {/* Paper Texture */}
                    <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cream-paper.png')] opacity-50 pointer-events-none"></div>

                    <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 relative z-10">
                        {routeData.map((m) => {
                            const isReached = reachedMilestones.some(rm => rm.id === m.id);
                            const name = (language === 'en' && m.name_en) ? m.name_en : m.name;

                            return (
                                <div key={m.id} className={`aspect-square rounded-lg border-2 flex flex-col items-center justify-center p-2 text-center transition-all ${isReached ? 'border-[#8B4513] bg-[#e6d5c1] shadow-inner' : 'border-dashed border-stone-300 opacity-40 grayscale'}`}>
                                    {isReached ? (
                                        <>
                                            {/* Design A: Reached Stamp */}
                                            <div className="w-16 h-16 rounded-full border-4 border-[#8B4513] flex items-center justify-center mb-2 transform rotate-[-12deg] opacity-80 mix-blend-multiply">
                                                <span className="text-2xl">🏔️</span>
                                            </div>
                                            <span className="text-[10px] font-bold text-[#5d4037] uppercase leading-tight font-serif">{name}</span>
                                            <span className="text-[8px] text-[#8B4513]">{m.cumulativeDistance} km</span>
                                        </>
                                    ) : (
                                        <>
                                            {/* Design B: Empty */}
                                            <div className="w-12 h-12 rounded-full border-2 border-stone-300 flex items-center justify-center mb-2">
                                            </div>
                                            <span className="text-[10px] text-stone-400 uppercase leading-tight">{name}</span>
                                        </>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Footer stats */}
                <div className="bg-[#3e2723] p-3 text-center border-t-2 border-[#5d4037] z-10">
                    <p className="text-amber-500/80 text-xs font-mono">
                        {reachedMilestones.length} / {routeData.length} {language === 'is' ? 'Stimplar' : 'Stamps'}
                    </p>
                </div>
            </div>
        </div>
    );
}
