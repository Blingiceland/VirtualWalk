export default function LogWalkModal({ isOpen, onClose, onAdd, language }) {
    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        const distance = parseFloat(e.target.distance.value);
        if (distance > 0) {
            onAdd(distance);
            onClose();
        }
    };

    const t = {
        is: { title: "Skrá Göngu", label: "Vegalengd (km)", btn: "Staðfesta", cancel: "Hætta við" },
        en: { title: "Log Walk", label: "Distance (km)", btn: "Confirm", cancel: "Cancel" }
    }[language];

    return (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-800 rounded-2xl shadow-2xl p-6 w-full max-w-sm border border-slate-700 transform transition-all scale-100">
                <h2 className="text-xl font-bold text-white mb-4">{t.title}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="mb-6">
                        <label className="block text-slate-400 text-xs font-bold uppercase tracking-wider mb-2">
                            {t.label}
                        </label>
                        <input
                            type="number"
                            name="distance"
                            step="0.1"
                            autoFocus
                            className="w-full bg-slate-900 border-2 border-slate-700 rounded-lg p-3 text-white text-lg focus:border-amber-500 focus:outline-none transition-colors placeholder-slate-600"
                            placeholder="0.0"
                        />
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-3 rounded-lg font-bold text-slate-400 hover:bg-slate-700 transition-colors"
                        >
                            {t.cancel}
                        </button>
                        <button
                            type="submit"
                            className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 py-3 rounded-lg font-bold shadow-lg shadow-amber-500/20 transition-all active:scale-95"
                        >
                            {t.btn}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
