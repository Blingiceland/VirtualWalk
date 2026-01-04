import { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, getDocs, doc, setDoc, getDoc, onSnapshot } from 'firebase/firestore';
import { signInAnonymously, onAuthStateChanged } from 'firebase/auth';
import localRouteData from '../data/routeData.json';
import { Capacitor } from '@capacitor/core';

// Removed static import to prevent Web/Build errors
// import { Pedometer } from '@tubbly/tubbly-capacitor-pedometer';

const STORAGE_KEY = 'virtualHike_totalDistance';
const LAST_SYNC_STEPS_KEY = 'virtualHike_lastSyncSteps';
const LANGUAGE_KEY = 'virtualHike_language';

// Estimate: 1312 steps approx 1 km (0.762m stride)
const STEPS_PER_KM = 1312;

export function useVirtualHike() {
    const [totalDistance, setTotalDistance] = useState(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? parseFloat(saved) : 0;
    });

    const [language, setLanguage] = useState(() => {
        return localStorage.getItem(LANGUAGE_KEY) || 'is';
    });

    const [routeData, setRouteData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [steps, setSteps] = useState(0);
    const [user, setUser] = useState(null);

    // AUTH & SYNC
    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            try {
                if (currentUser) {
                    setUser(currentUser);
                    // Sync: Load from Cloud (Cloud > Local wins initially, or just fill if empty)
                    const userDocRef = doc(db, 'users', currentUser.uid);
                    const userDoc = await getDoc(userDocRef);

                    if (userDoc.exists()) {
                        const remoteDist = userDoc.data().totalDistance || 0;
                        if (remoteDist > totalDistance) {
                            setTotalDistance(remoteDist);
                        }
                    } else {
                        // Create basic user doc
                        await setDoc(userDocRef, {
                            totalDistance: totalDistance,
                            createdAt: new Date(),
                            isAnonymous: currentUser.isAnonymous
                        }, { merge: true });
                    }
                } else {
                    signInAnonymously(auth).catch((error) => {
                        console.warn("Auth Error (non-critical):", error.message);
                        // App will work without auth, just no social features
                    });
                }
            } catch (error) {
                console.warn("Firebase sync error (non-critical):", error.message);
                // Continue without cloud sync
            }
        });
        return () => unsubscribe();
    }, []);

    // Sync Distance to Cloud
    useEffect(() => {
        if (!user) return;

        const syncToCloud = async () => {
            const userDocRef = doc(db, 'users', user.uid);
            await setDoc(userDocRef, {
                totalDistance: totalDistance,
                lastUpdated: new Date()
            }, { merge: true });
        };

        // Debounce slightly or just run
        const timeout = setTimeout(syncToCloud, 2000);
        return () => clearTimeout(timeout);
    }, [totalDistance, user]);

    // FETCH DATA FROM FIRESTORE
    useEffect(() => {
        const fetchData = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, "milestones"));
                if (querySnapshot.empty) {
                    console.log("No docs found in Firestore, falling back to local JSON.");
                    setRouteData(localRouteData);
                } else {
                    const docs = querySnapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id }));
                    docs.sort((a, b) => parseFloat(a.cumulativeDistance) - parseFloat(b.cumulativeDistance));
                    setRouteData(docs);
                }
            } catch (error) {
                console.error("Error fetching milestones:", error);
                setRouteData(localRouteData);
            }
            setLoading(false);
        };
        fetchData();
    }, []);

    // PEDOMETER LOGIC (Native Only)
    useEffect(() => {
        if (!Capacitor.isNativePlatform()) return;

        let interval;

        const initPedometer = async () => {
            try {
                // Dynamic import to avoid breaking web build if plugin issues
                const module = await import('@tubbly/tubbly-capacitor-pedometer');
                // Handle different export types just in case
                const PedometerPlugin = module.Pedometer || module.default || module;

                if (!PedometerPlugin || !PedometerPlugin.start) {
                    console.warn("Pedometer plugin not found or invalid export.");
                    return;
                }

                await PedometerPlugin.start();

                interval = setInterval(async () => {
                    const result = await PedometerPlugin.getStepCount();
                    const currentTotalSteps = result.steps;

                    setSteps(currentTotalSteps);

                    // Sync Logic
                    const lastSync = parseInt(localStorage.getItem(LAST_SYNC_STEPS_KEY) || '0');

                    if (currentTotalSteps > lastSync) {
                        const newSteps = currentTotalSteps - lastSync;
                        const addedKm = newSteps / STEPS_PER_KM;

                        if (addedKm > 0) {
                            setTotalDistance(prev => prev + addedKm);
                            localStorage.setItem(LAST_SYNC_STEPS_KEY, currentTotalSteps.toString());
                        }
                    } else if (currentTotalSteps < lastSync) {
                        localStorage.setItem(LAST_SYNC_STEPS_KEY, currentTotalSteps.toString());
                    }

                }, 5000);

            } catch (e) {
                console.error("Pedometer error:", e);
            }
        };

        initPedometer();

        return () => {
            if (interval) clearInterval(interval);
        };
    }, []);

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, totalDistance.toString());
    }, [totalDistance]);

    useEffect(() => {
        localStorage.setItem(LANGUAGE_KEY, language);
    }, [language]);

    const addDistance = (km) => {
        if (km > 0) setTotalDistance(prev => prev + km);
    };

    const toggleLanguage = () => {
        setLanguage(prev => prev === 'is' ? 'en' : 'is');
    };

    if (loading || routeData.length === 0) {
        return {
            loading: true,
            totalDistance,
            addDistance,
            routeData: [],
            reachedMilestones: [],
            currentMilestone: null,
            nextMilestone: null,
            progressToNext: 0,
            language,
            toggleLanguage,
            steps
        };
    }

    let currentMilestoneIndex = -1;
    for (let i = 0; i < routeData.length; i++) {
        if (totalDistance >= routeData[i].cumulativeDistance) {
            currentMilestoneIndex = i;
        } else {
            break;
        }
    }

    const reachedMilestones = routeData.slice(0, currentMilestoneIndex + 1);
    const nextMilestone = routeData[currentMilestoneIndex + 1] || null;
    const currentMilestone = currentMilestoneIndex >= 0 ? routeData[currentMilestoneIndex] : null;

    let progressToNext = 100;
    if (nextMilestone) {
        const startDist = currentMilestone ? currentMilestone.cumulativeDistance : 0;
        const endDist = nextMilestone.cumulativeDistance;
        const segmentLength = endDist - startDist;
        const distInSegment = totalDistance - startDist;
        progressToNext = Math.min(100, Math.max(0, (distInSegment / segmentLength) * 100));
    }

    return {
        loading: false,
        totalDistance,
        addDistance,
        routeData,
        reachedMilestones,
        currentMilestone,
        nextMilestone,
        progressToNext,
        language,
        toggleLanguage,
        steps,
        user
    };
}
