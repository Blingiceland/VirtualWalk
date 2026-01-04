export default function Header({ totalDistance, language, onToggleLanguage, onOpenPassport, onOpenSocial }) {
    return (
        <header className="bg-slate-900 text-white p-6 pb-4 relative border-b border-slate-800 shadow-xl z-20">
            <button
                onClick={onToggleLanguage}
                className="absolute top-6 right-6 text-[10px] font-black tracking-widest bg-slate-800 hover:bg-slate-700 text-amber-500 px-3 py-1 rounded-full transition-colors uppercase border border-slate-700"
            >
                {language === 'is' ? 'IS' : 'EN'}
            </button>

            <button
                onClick={onOpenSocial}
                className="absolute top-6 right-20 text-slate-400 hover:text-white transition-colors"
                title={language === 'is' ? "Vinir" : "Friends"}
            >
                {/* Users Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
            </button>

            <button
                onClick={onOpenPassport}
                className="absolute top-6 right-32 text-amber-500 hover:text-white transition-colors"
                title={language === 'is' ? "Vegabréf" : "Passport"}
            >
                {/* Book Icon */}
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /></svg>
            </button>

            <h1 className="text-xs font-bold text-slate-400 uppercase tracking-[0.2em] mb-1">
                {language === 'is' ? 'Heildarvegalengd' : 'Total Distance'}
            </h1>
            <div className="flex items-baseline gap-2">
                <span className="text-4xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-white to-slate-400">
                    {totalDistance.toFixed(2)}
                </span>
                <span className="text-sm font-bold text-amber-500 uppercase tracking-wider">km</span>
            </div>
        </header>
    );
}
