import { useState, useEffect } from 'react';
import { useVirtualHike } from '../hooks/useVirtualHike';
import Header from '../components/Header';
import ProgressBar from '../components/ProgressBar';
import MilestoneFeed from '../components/MilestoneFeed';
import LogWalkModal from '../components/LogWalkModal';

import PassportModal from '../components/PassportModal';
import SocialModal from '../components/SocialModal';
import MapComponent from '../components/MapComponent';
import WeatherWidget from '../components/WeatherWidget';
import { fetchWeather } from '../services/weather';

function Home() {
    const {
        totalDistance,
        addDistance,
        routeData,
        progressToNext,
        nextMilestone,
        reachedMilestones,
        currentMilestone,
        language,
        toggleLanguage,
        loading,
        user
    } = useVirtualHike();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isPassportOpen, setIsPassportOpen] = useState(false);
    const [isSocialOpen, setIsSocialOpen] = useState(false);
    const [showFog, setShowFog] = useState(true);
    const [weather, setWeather] = useState(null);

    // Weather & Friends Effects
    useEffect(() => {
        const loadWeather = async () => {
            // 1. Get coords (Default to Start if no milestone reached)
            let lat = 64.9631;
            let lon = -19.0208;

            if (currentMilestone && currentMilestone.lat) {
                lat = currentMilestone.lat;
                lon = currentMilestone.lng;
            }

            const data = await fetchWeather(lat, lon);
            setWeather(data);
        };

        loadWeather();
        // Refresh every 30 mins
        const interval = setInterval(loadWeather, 30 * 60 * 1000);
        return () => clearInterval(interval);
    }, [currentMilestone]);

    const [friends, setFriends] = useState([]);
    useEffect(() => {
        if (!user || user.isAnonymous) return;

        import('../firebase').then(async ({ db }) => {
            import('firebase/firestore').then(async ({ doc, onSnapshot, getDoc }) => {
                const unsub = onSnapshot(doc(db, 'users', user.uid), async (uDoc) => {
                    if (uDoc.exists()) {
                        const data = uDoc.data();
                        if (data.friendUids && data.friendUids.length > 0) {
                            const loaded = [];
                            for (const fid of data.friendUids) {
                                const fDoc = await getDoc(doc(db, 'users', fid));
                                if (fDoc.exists()) loaded.push({ uid: fDoc.id, ...fDoc.data() });
                            }
                            setFriends(loaded);
                        }
                    }
                });
                return () => unsub();
            });
        });
    }, [user]);

    if (loading) {
        return (
            <div className="h-screen flex items-center justify-center bg-slate-900 text-amber-500">
                <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-amber-500"></div>
            </div>
        );
    }

    return (
        // Nordic Dark Mode: bg-slate-900, text-slate-100
        <div className="h-screen flex flex-col bg-slate-900 max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-slate-800 pt-safe-top pb-safe-bottom">
            <Header
                totalDistance={totalDistance}
                language={language}
                onToggleLanguage={toggleLanguage}
                onOpenPassport={() => setIsPassportOpen(true)}
                onOpenSocial={() => setIsSocialOpen(true)}
            />

            {/* Map + Progress Section */}
            <div className="flex-shrink-0 bg-slate-800/80 backdrop-blur-sm m-4 rounded-xl shadow-lg border border-slate-700/50 p-3 text-center">
                <div className="mb-3">
                    <ProgressBar
                        progress={progressToNext}
                        nextMilestone={nextMilestone}
                        language={language}
                        totalDistance={totalDistance}
                    />
                </div>
                <div className="rounded-lg overflow-hidden border border-slate-700 shadow-inner relative">
                    <WeatherWidget weather={weather} language={language} />
                    <MapComponent
                        routeData={routeData}
                        reachedMilestones={reachedMilestones}
                        currentMilestone={currentMilestone}
                        showFog={showFog}
                        friends={friends}
                    />

                    {/* Fog Toggle */}
                    <button
                        onClick={() => setShowFog(!showFog)}
                        className="absolute top-3 right-3 z-[400] bg-slate-900/80 backdrop-blur text-slate-400 p-2 rounded-lg border border-slate-700 hover:text-white hover:bg-slate-800 transition-colors"
                        title={showFog ? "Show Milestones" : "Hide Milestones"}
                    >
                        {showFog ? (
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /><line x1="3" y1="3" x2="21" y2="21" /></svg>
                        ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" /><circle cx="12" cy="12" r="3" /></svg>
                        )}
                    </button>
                </div>
            </div>

            <LogWalkModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onAdd={addDistance}
                language={language}
            />

            <PassportModal
                isOpen={isPassportOpen}
                onClose={() => setIsPassportOpen(false)}
                reachedMilestones={reachedMilestones}
                routeData={routeData}
                language={language}
            />

            <SocialModal
                isOpen={isSocialOpen}
                onClose={() => setIsSocialOpen(false)}
                user={user}
                language={language}
            />

            {/* Feed takes remaining space */}
            <MilestoneFeed
                milestones={routeData}
                totalDistance={totalDistance}
                language={language}
            />

            <div className="absolute bottom-6 right-6 z-20 mb-safe-bottom">
                <button
                    onClick={() => setIsModalOpen(true)}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-900 rounded-full p-4 shadow-lg shadow-amber-500/20 transition-transform hover:scale-105 active:scale-95 flex items-center justify-center border border-amber-400/50"
                    aria-label={language === 'is' ? "Skrá göngu" : "Log Walk"}
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                </button>
            </div>
        </div>
    );
}

export default Home;
