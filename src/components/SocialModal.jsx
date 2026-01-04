import { useState, useEffect } from 'react';
import { db } from '../firebase';
import { doc, getDoc, updateDoc, arrayUnion, collection, getDocs } from 'firebase/firestore';

export default function SocialModal({ isOpen, onClose, user, language }) {
    if (!isOpen) return null;

    const [displayName, setDisplayName] = useState('');
    const [friendCode, setFriendCode] = useState('');
    const [friends, setFriends] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [activeTab, setActiveTab] = useState('leaderboard'); // 'leaderboard' | 'add' | 'profile'

    useEffect(() => {
        if (user) {
            loadUserData();
        }
    }, [user, isOpen]);

    const loadUserData = async () => {
        setLoading(true);
        try {
            const userDoc = await getDoc(doc(db, 'users', user.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                setDisplayName(data.displayName || `Hiker #${user.uid.slice(0, 4)}`);

                // Load Friends
                if (data.friendUids && data.friendUids.length > 0) {
                    const friendsData = [];
                    // Using parallel fetching for simplicity (can query 'in' array if list < 10)
                    for (const fid of data.friendUids) {
                        const fDoc = await getDoc(doc(db, 'users', fid));
                        if (fDoc.exists()) {
                            friendsData.push({ uid: fid, ...fDoc.data() });
                        }
                    }
                    // Sort by distance
                    friendsData.sort((a, b) => b.totalDistance - a.totalDistance);
                    setFriends(friendsData);
                }
            }
        } catch (e) {
            console.error(e);
        }
        setLoading(false);
    };

    const handleSaveProfile = async () => {
        if (!displayName.trim()) return;
        try {
            await updateDoc(doc(db, 'users', user.uid), {
                displayName: displayName
            });
            alert(language === 'is' ? 'Vistað!' : 'Saved!');
        } catch (e) {
            console.error(e);
        }
    };

    const handleAddFriend = async () => {
        setError('');
        if (!friendCode || friendCode.length < 6) {
            setError('Invalid code');
            return;
        }

        // Search for user where ID starts with code or exact match
        // For security/simplicity, we require exact UID match or we scan all (inefficient) or we implement a 'shortId' field.
        // Quick Fix: User ID is long. Let's assume the user enters the FULL ID for now to be robust, 
        // OR we just try to `getDoc` if they paste an ID.

        try {
            const targetRef = doc(db, 'users', friendCode);
            const targetDoc = await getDoc(targetRef);

            if (targetDoc.exists()) {
                await updateDoc(doc(db, 'users', user.uid), {
                    friendUids: arrayUnion(friendCode)
                });
                setFriendCode('');
                loadUserData(); // Refresh
                setActiveTab('leaderboard');
            } else {
                setError('User not found');
            }
        } catch (e) {
            setError(e.message);
        }
    };

    return (
        <div className="fixed inset-0 z-[500] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-sm" onClick={onClose}></div>

            <div className="relative w-full max-w-sm bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[600px]">

                {/* Header */}
                <div className="bg-slate-900 p-4 flex justify-between items-center border-b border-slate-700">
                    <h2 className="text-lg font-bold text-white uppercase tracking-wider">Community</h2>
                    <button onClick={onClose} className="text-slate-400 hover:text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 18 18" /></svg>
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex bg-slate-900/50 p-1 m-4 rounded-lg">
                    {['leaderboard', 'add', 'profile'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => setActiveTab(tab)}
                            className={`flex-1 py-2 text-xs font-bold uppercase tracking-wider rounded-md transition-all ${activeTab === tab ? 'bg-amber-500 text-slate-900 shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-4 pt-0">
                    {loading && <div className="text-center text-amber-500 py-10">Loading...</div>}

                    {!loading && activeTab === 'leaderboard' && (
                        <div className="space-y-3">
                            {/* Me Row */}
                            <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center font-bold text-slate-900">
                                    {displayName.charAt(0)}
                                </div>
                                <div className="flex-1">
                                    <h3 className="text-white font-bold text-sm">{displayName} (You)</h3>
                                </div>
                                <div className="text-amber-500 font-mono font-bold text-sm">
                                    {user ? Math.floor(user.totalDistance || 0) : 0} km
                                </div>
                            </div>

                            {/* Friends */}
                            {friends.map((f, i) => (
                                <div key={f.uid} className="bg-slate-700/50 border border-slate-600 rounded-xl p-3 flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-slate-600 flex items-center justify-center font-bold text-slate-300">
                                        {(f.displayName || '?').charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="text-slate-200 font-bold text-sm">{f.displayName || 'Unknown'}</h3>
                                    </div>
                                    <div className="text-slate-400 font-mono font-bold text-sm">
                                        {Math.floor(f.totalDistance || 0)} km
                                    </div>
                                </div>
                            ))}

                            {friends.length === 0 && (
                                <div className="text-center py-10 text-slate-500 text-sm">
                                    No friends added yet.<br />Go to "ADD" tab to connect!
                                </div>
                            )}
                        </div>
                    )}

                    {!loading && activeTab === 'add' && (
                        <div className="space-y-6">
                            <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-700 text-center">
                                <p className="text-xs text-slate-400 uppercase mb-2">Your User ID</p>
                                <div className="bg-slate-900 p-3 rounded font-mono text-amber-500 break-all text-xs select-all cursor-pointer hover:bg-slate-950 transition-colors"
                                    onClick={(e) => {
                                        navigator.clipboard.writeText(user.uid);
                                        e.target.style.color = 'white';
                                        setTimeout(() => e.target.style.color = '', 500);
                                    }}
                                >
                                    {user?.uid}
                                </div>
                                <p className="text-[10px] text-slate-500 mt-2">Tap to copy & send to a friend</p>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs text-slate-400 uppercase font-bold">Enter Friend ID</label>
                                <input
                                    type="text"
                                    value={friendCode}
                                    onChange={e => setFriendCode(e.target.value)}
                                    placeholder="Paste ID here..."
                                    className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:outline-none focus:border-amber-500 font-mono text-sm"
                                />
                                <button
                                    onClick={handleAddFriend}
                                    className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold py-3 rounded-lg uppercase tracking-wider transition-colors"
                                >
                                    Add Friend
                                </button>
                                {error && <p className="text-red-400 text-xs text-center">{error}</p>}
                            </div>
                        </div>
                    )}

                    {!loading && activeTab === 'profile' && (
                        <div className="space-y-4">
                            <div className="flex flex-col items-center py-6">
                                <div className="w-24 h-24 rounded-full bg-amber-500 flex items-center justify-center text-4xl font-bold text-slate-900 mb-4">
                                    {displayName.charAt(0)}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs text-slate-400 uppercase font-bold">Display Name</label>
                                <input
                                    type="text"
                                    value={displayName}
                                    onChange={e => setDisplayName(e.target.value)}
                                    className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:outline-none focus:border-amber-500"
                                />
                            </div>

                            <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700 text-center">
                                <p className="text-[10px] text-slate-400 uppercase mb-1">Your Friend Code (ID)</p>
                                <div className="font-mono text-amber-500 text-xs break-all cursor-pointer hover:text-white transition-colors"
                                    onClick={(e) => {
                                        navigator.clipboard.writeText(user.uid);
                                        const original = e.target.innerText;
                                        e.target.innerText = "COPIED!";
                                        setTimeout(() => e.target.innerText = original, 1000);
                                    }}
                                >
                                    {user?.uid}
                                </div>
                            </div>

                            <button
                                onClick={handleSaveProfile}
                                className="w-full bg-slate-700 hover:bg-slate-600 text-white font-bold py-3 rounded-lg uppercase tracking-wider transition-colors border border-slate-600"
                            >
                                Save Changes
                            </button>

                            {/* Donation Button */}
                            <div className="mt-6 pt-4 border-t border-slate-700">
                                <p className="text-xs text-slate-500 text-center mb-3">
                                    {language === 'is' ? 'Ef þér líkar appið, styrktu okkur!' : 'If you enjoy the app, support us!'}
                                </p>
                                <a
                                    href="https://paypal.me/VirtualWalk"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-900 font-bold py-3 rounded-lg uppercase tracking-wider transition-all text-center shadow-lg"
                                >
                                    ☕ {language === 'is' ? 'Styrkja Verkefnið' : 'Support the Project'}
                                </a>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
