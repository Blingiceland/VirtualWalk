import { useState, useEffect } from 'react';
import { db, storage } from '../firebase';
import { collection, addDoc, getDocs, doc, deleteDoc, writeBatch, updateDoc, query, where, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import routeData from '../data/routeData.json';

export default function Admin() {
    // --- STATE ---
    const [routes, setRoutes] = useState([]);
    const [currentRouteId, setCurrentRouteId] = useState(null); // The ID of the document in 'routes' collection

    const [milestones, setMilestones] = useState([]);
    const [loading, setLoading] = useState(false);

    // EDIT MODE
    const [isEditing, setIsEditing] = useState(false);
    const [editingId, setEditingId] = useState(null);

    // MODALS
    const [showBulkCreditModal, setShowBulkCreditModal] = useState(false);
    const [showBulkImportModal, setShowBulkImportModal] = useState(false);
    const [showNewRouteModal, setShowNewRouteModal] = useState(false);

    // TEXT INPUTS
    const [bulkText, setBulkText] = useState("");
    const [importJson, setImportJson] = useState("");
    const [newRouteData, setNewRouteData] = useState({ id: '', name_is: '', name_en: '' });

    // FORM
    const [newMilestone, setNewMilestone] = useState({
        id: '', name: '', name_en: '', description: '', description_en: '',
        cumulativeDistance: '', lat: '', lng: '', image_credit: ''
    });
    const [imageFile, setImageFile] = useState(null);

    // --- INITIALIZATION ---
    useEffect(() => {
        fetchRoutes();
    }, []);

    useEffect(() => {
        if (currentRouteId) {
            fetchMilestones(currentRouteId);
        } else {
            setMilestones([]);
        }
    }, [currentRouteId]);

    // --- ROUTES MANAGEMENT ---
    const fetchRoutes = async () => {
        const snap = await getDocs(collection(db, "routes"));
        const data = snap.docs.map(d => ({ ...d.data(), firestoreId: d.id }));
        setRoutes(data);

        // Auto-select first route if exists, else waiting for user to create one
        if (data.length > 0 && !currentRouteId) {
            setCurrentRouteId(data[0].id); // Using the custom 'id' (e.g. hringvegur) not firestore UUID if possible
            // Actually, let's use the document ID we set. 
            // Better convention: We will SetDoc with a specific ID (e.g. "hringvegur").
        }
    };

    const handleCreateRoute = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            // Use custom ID as doc ID
            await setDoc(doc(db, "routes", newRouteData.id), {
                id: newRouteData.id,
                name_is: newRouteData.name_is,
                name_en: newRouteData.name_en
            });
            alert("Route Created!");
            setShowNewRouteModal(false);
            setNewRouteData({ id: '', name_is: '', name_en: '' });
            fetchRoutes();
            setCurrentRouteId(newRouteData.id);
        } catch (e) {
            alert("Error: " + e.message);
        }
        setLoading(false);
    };

    // --- MILESTONES MANAGEMENT ---
    const fetchMilestones = async (routeId) => {
        // Query milestones where route_id == routeId
        // If routeId is null, show nothing
        if (!routeId) return;

        try {
            const q = query(collection(db, "milestones"), where("route_id", "==", routeId));
            const querySnapshot = await getDocs(q);
            let data = querySnapshot.docs.map(doc => ({ ...doc.data(), firestoreId: doc.id }));

            // If data is empty, check if we have "orphan" milestones (from Phase 1) 
            // only if we are on the Default Ring Road
            if (data.length === 0 && routeId === 'hringvegur') {
                // Check if collection has ANY data without route_id
                const allSnap = await getDocs(collection(db, "milestones"));
                const orphans = allSnap.docs.filter(d => !d.data().route_id);
                if (orphans.length > 0) {
                    if (confirm(`Found ${orphans.length} milestones without a route. Assign them to 'Hringvegurinn'?`)) {
                        await assignOrphansToRoute(orphans, 'hringvegur');
                        return; // recursive fetch handled in function
                    }
                }
            }

            data.sort((a, b) => parseFloat(a.cumulativeDistance) - parseFloat(b.cumulativeDistance));
            setMilestones(data);
        } catch (e) {
            console.error(e);
        }
    };

    const assignOrphansToRoute = async (orphanDocs, routeId) => {
        setLoading(true);
        const batch = writeBatch(db);
        orphanDocs.forEach(d => {
            batch.update(doc(db, "milestones", d.id), { route_id: routeId });
        });
        await batch.commit();
        alert("Assigned orphans to route!");
        fetchMilestones(routeId);
        setLoading(false);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!currentRouteId) return alert("Select a route first!");

        setLoading(true);
        try {
            let imageUrl = '';
            if (imageFile) {
                const storageRef = ref(storage, `milestones/${imageFile.name}`);
                const snapshot = await uploadBytes(storageRef, imageFile);
                imageUrl = await getDownloadURL(snapshot.ref);
            }

            const docData = {
                ...newMilestone,
                cumulativeDistance: parseFloat(newMilestone.cumulativeDistance),
                lat: parseFloat(newMilestone.lat),
                lng: parseFloat(newMilestone.lng),
                route_id: currentRouteId
            };

            if (imageUrl) {
                docData.image = imageUrl;
            } else if (!isEditing) {
                docData.image = 'images/placeholder.jpg';
            }

            if (isEditing) {
                await updateDoc(doc(db, "milestones", editingId), docData);
                setIsEditing(false);
                setEditingId(null);
            } else {
                await addDoc(collection(db, "milestones"), docData);
            }

            fetchMilestones(currentRouteId);
            // Reset form
            setNewMilestone({ id: '', name: '', name_en: '', description: '', description_en: '', cumulativeDistance: '', lat: '', lng: '', image_credit: '' });
            setImageFile(null);
        } catch (error) {
            alert("Error: " + error.message);
        }
        setLoading(false);
    };

    const handleDelete = async (id) => {
        if (confirm("Are you sure?")) {
            await deleteDoc(doc(db, "milestones", id));
            fetchMilestones(currentRouteId);
        }
    };

    // --- BULK TOOLS ---
    const handleBulkImport = async () => {
        if (!currentRouteId) return alert("Select a route!");
        setLoading(true);
        try {
            const data = JSON.parse(importJson);
            if (!Array.isArray(data)) throw new Error("JSON must be an array");

            const batch = writeBatch(db);
            let count = 0;

            data.forEach(m => {
                const docRef = doc(collection(db, "milestones"));
                batch.set(docRef, {
                    id: m.id || 'auto_' + Math.random().toString(36).substr(2, 9),
                    name: m.name,
                    name_en: m.name_en || m.name,
                    description: m.description || '',
                    description_en: m.description_en || m.description || '',
                    cumulativeDistance: parseFloat(m.cumulativeDistance || 0),
                    lat: parseFloat(m.lat || 0),
                    lng: parseFloat(m.lng || 0),
                    image: m.image || 'images/placeholder.jpg',
                    image_credit: m.image_credit || '',
                    route_id: currentRouteId
                });
                count++;
            });

            await batch.commit();
            alert(`Imported ${count} milestones!`);
            setShowBulkImportModal(false);
            setImportJson("");
            fetchMilestones(currentRouteId);
        } catch (e) {
            alert("Import Failed: " + e.message);
        }
        setLoading(false);
    };

    // Reuse existing bulk credit logic, but scope to filtered list? 
    // Actually credit update relies on filename map, which is global-ish, but safer to stick to logical map.
    const handleBulkCredits = async () => {
        setLoading(true);
        try {
            const lines = bulkText.split('\n');
            let updatedCount = 0;
            const map = {};
            milestones.forEach(m => {
                if (m.image) map[m.image.split('/').pop().toLowerCase()] = m.firestoreId;
            });

            const batch = writeBatch(db);
            let batchCount = 0;

            for (const line of lines) {
                if (!line.trim()) continue;
                const parts = line.trim().split(/\s(.+)/);
                if (parts.length < 2) continue;

                const filename = parts[0].toLowerCase();
                const credit = parts[1];
                const docId = map[filename];

                if (docId) {
                    const docRef = doc(db, "milestones", docId);
                    batch.update(docRef, { image_credit: credit });
                    updatedCount++;
                    batchCount++;
                }
                if (batchCount >= 450) { await batch.commit(); batchCount = 0; }
            }
            if (batchCount > 0) await batch.commit();

            alert(`Updated ${updatedCount} credits!`);
            setShowBulkCreditModal(false);
            fetchMilestones(currentRouteId);
        } catch (e) { alert(e.message); }
        setLoading(false);
    };

    // Populate form
    const handleEditClick = (m) => {
        setNewMilestone({
            id: m.id, name: m.name, name_en: m.name_en || '', description: m.description,
            description_en: m.description_en || '', cumulativeDistance: m.cumulativeDistance,
            lat: m.lat, lng: m.lng, image_credit: m.image_credit || ''
        });
        setEditingId(m.firestoreId);
        setIsEditing(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div className="min-h-screen bg-slate-900 text-slate-100 p-8 flex flex-col">
            <div className="max-w-7xl mx-auto w-full flex-1 flex flex-col">
                {/* HEADER */}
                <header className="flex justify-between items-center mb-8 border-b border-slate-700 pb-4">
                    <div>
                        <h1 className="text-3xl font-bold bg-gradient-to-r from-amber-500 to-amber-200 bg-clip-text text-transparent">
                            Virtual Walk Admin
                        </h1>
                        <div className="flex items-center gap-4 mt-2">
                            <select
                                value={currentRouteId || ''}
                                onChange={e => setCurrentRouteId(e.target.value)}
                                className="bg-slate-800 border border-slate-600 rounded px-2 py-1 text-sm focus:border-amber-500 outline-none"
                            >
                                <option value="" disabled>Select Route...</option>
                                {routes.map(r => <option key={r.id} value={r.id}>{r.name_is} ({r.id})</option>)}
                            </select>
                            <button onClick={() => setShowNewRouteModal(true)} className="text-xs bg-slate-700 hover:bg-slate-600 px-2 py-1 rounded text-amber-500 font-bold">+ New Route</button>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        <button onClick={() => setShowBulkCreditModal(true)} className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded font-bold text-sm border border-slate-600">
                            Bulk Credits
                        </button>
                        <button onClick={() => setShowBulkImportModal(true)} className="bg-slate-700 hover:bg-slate-600 text-amber-500 px-4 py-2 rounded font-bold text-sm border border-slate-600">
                            Import JSON
                        </button>
                        <a href="/" className="bg-slate-800 hover:bg-slate-700 text-white px-4 py-2 rounded-lg border border-slate-600">
                            Back to Game
                        </a>
                    </div>
                </header>

                {/* MODALS */}
                {/* 1. NEW ROUTE */}
                {showNewRouteModal && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                        <div className="bg-slate-800 p-6 rounded-xl w-96 border border-slate-700 shadow-2xl relative">
                            <h2 className="text-xl font-bold text-white mb-4">Create New Route</h2>
                            <form onSubmit={handleCreateRoute} className="space-y-3">
                                <input required placeholder="ID (e.g. hringvegur)" className="w-full bg-slate-900 border border-slate-700 rounded p-2"
                                    value={newRouteData.id} onChange={e => setNewRouteData({ ...newRouteData, id: e.target.value.toLowerCase().replace(/\s/g, '_') })} />
                                <input required placeholder="Name (IS)" className="w-full bg-slate-900 border border-slate-700 rounded p-2"
                                    value={newRouteData.name_is} onChange={e => setNewRouteData({ ...newRouteData, name_is: e.target.value })} />
                                <input required placeholder="Name (EN)" className="w-full bg-slate-900 border border-slate-700 rounded p-2"
                                    value={newRouteData.name_en} onChange={e => setNewRouteData({ ...newRouteData, name_en: e.target.value })} />
                                <button className="w-full bg-amber-500 text-slate-900 font-bold py-2 rounded mt-2">Create</button>
                                <button type="button" onClick={() => setShowNewRouteModal(false)} className="w-full text-slate-500 text-sm mt-2">Cancel</button>
                            </form>
                        </div>
                    </div>
                )}

                {/* 2. BULK IMPORT JSON */}
                {showBulkImportModal && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                        <div className="bg-slate-800 p-6 rounded-xl max-w-2xl w-full border border-slate-700 shadow-2xl relative">
                            <button onClick={() => setShowBulkImportModal(false)} className="absolute top-4 right-4 text-slate-400 font-bold">X</button>
                            <h2 className="text-xl font-bold text-white mb-2">Import Milestones (JSON)</h2>
                            <h3 className="text-sm text-amber-500 mb-4">Destination: {currentRouteId}</h3>
                            <textarea className="w-full h-64 bg-slate-900 border border-slate-700 rounded p-4 font-mono text-xs focus:border-amber-500 outline-none"
                                placeholder='[{"name": "Start", "cumulativeDistance": 0, "lat": 64.1, "lng": -21.9}, ...]'
                                value={importJson} onChange={e => setImportJson(e.target.value)}></textarea>
                            <button onClick={handleBulkImport} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-2 rounded font-bold mt-4">Run Import</button>
                        </div>
                    </div>
                )}

                {/* 3. BULK CREDITS */}
                {showBulkCreditModal && (
                    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
                        <div className="bg-slate-800 p-6 rounded-xl max-w-2xl w-full border border-slate-700 shadow-2xl relative">
                            <button onClick={() => setShowBulkCreditModal(false)} className="absolute top-4 right-4 text-slate-400 font-bold">X</button>
                            <h2 className="text-xl font-bold text-white mb-2">Bulk Credits</h2>
                            <p className="text-slate-400 text-xs mb-2">Updates milestones visible in current list.</p>
                            <textarea className="w-full h-64 bg-slate-900 border border-slate-700 rounded p-4 font-mono text-xs focus:border-amber-500 outline-none"
                                placeholder={`pic.jpg Credit Name\n...`} value={bulkText} onChange={e => setBulkText(e.target.value)}></textarea>
                            <button onClick={handleBulkCredits} className="w-full bg-amber-500 hover:bg-amber-600 text-slate-900 px-6 py-2 rounded font-bold mt-4">Update Credits</button>
                        </div>
                    </div>
                )}


                {/* MAIN GRID */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* LEFT: FORM */}
                    <div className="lg:col-span-1 bg-slate-800 rounded-xl p-6 border border-slate-700 shadow-xl h-fit sticky top-8">
                        <h2 className="text-xl font-bold text-amber-500 mb-4">
                            {isEditing ? `Edit: ${newMilestone.name}` : `Add to ${currentRouteId || '...'}`}
                        </h2>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {/* ... Form Inputs Same as Before ... */}
                            {/* ID & Name Fields */}
                            <div>
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Internal ID</label>
                                <input required type="text" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                    value={newMilestone.id} onChange={e => setNewMilestone({ ...newMilestone, id: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Name (IS)</label>
                                    <input required type="text" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                        value={newMilestone.name} onChange={e => setNewMilestone({ ...newMilestone, name: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Name (EN)</label>
                                    <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                        value={newMilestone.name_en} onChange={e => setNewMilestone({ ...newMilestone, name_en: e.target.value })} />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Description (IS)</label>
                                <textarea required rows="3" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                    value={newMilestone.description} onChange={e => setNewMilestone({ ...newMilestone, description: e.target.value })}></textarea>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Description (EN)</label>
                                <textarea rows="3" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                    value={newMilestone.description_en} onChange={e => setNewMilestone({ ...newMilestone, description_en: e.target.value })}></textarea>
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Distance (km)</label>
                                <input required type="number" step="0.1" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                    value={newMilestone.cumulativeDistance} onChange={e => setNewMilestone({ ...newMilestone, cumulativeDistance: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Lat</label>
                                    <input required type="number" step="0.0001" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                        value={newMilestone.lat} onChange={e => setNewMilestone({ ...newMilestone, lat: e.target.value })} />
                                </div>
                                <div>
                                    <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Lng</label>
                                    <input required type="number" step="0.0001" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                        value={newMilestone.lng} onChange={e => setNewMilestone({ ...newMilestone, lng: e.target.value })} />
                                </div>
                            </div>
                            <div className="border-t border-slate-700 pt-4 mt-4">
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Image Upload {isEditing && '(Optional)'}</label>
                                <input type="file" accept="image/*" className="w-full bg-slate-900 border border-slate-700 rounded p-2 text-sm text-slate-400" onChange={e => setImageFile(e.target.files[0])} />
                            </div>
                            <div>
                                <label className="block text-xs uppercase text-slate-400 font-bold mb-1">Image Credit / Copyright</label>
                                <input type="text" className="w-full bg-slate-900 border border-slate-700 rounded p-2 focus:border-amber-500 outline-none"
                                    value={newMilestone.image_credit} onChange={e => setNewMilestone({ ...newMilestone, image_credit: e.target.value })} />
                            </div>
                            <div className="flex gap-2 mt-4">
                                {isEditing && <button type="button" onClick={() => { setIsEditing(false); setEditingId(null); }} className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded font-bold">Cancel</button>}
                                <button disabled={loading} className="flex-1 bg-amber-500 hover:bg-amber-600 text-slate-900 py-3 rounded font-bold transition-all disabled:opacity-50">
                                    {loading ? 'Saving...' : (isEditing ? 'Update' : 'Add')}
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* RIGHT: LIST */}
                    <div className="lg:col-span-2">
                        <div className="space-y-4 max-h-screen overflow-y-auto pr-2">
                            {!currentRouteId && (
                                <div className="p-8 border border-dashed border-slate-600 rounded text-center text-slate-400">
                                    Create or Select a Route to manage milestones.
                                </div>
                            )}
                            {currentRouteId && milestones.length === 0 && (
                                <div className="p-8 border border-dashed border-slate-600 rounded text-center text-slate-400">
                                    No milestones found for this route. Use "Import JSON" to populate!
                                </div>
                            )}
                            {milestones.map((m) => (
                                <div key={m.firestoreId} className="bg-slate-800 p-4 rounded-xl border border-slate-700 flex gap-4 items-start hover:border-slate-600 transition-colors group">
                                    <div className="w-24 h-24 bg-slate-900 rounded-lg overflow-hidden flex-shrink-0 border border-slate-700 relative">
                                        {m.image && <img src={m.image} alt={m.name} className="w-full h-full object-cover" />}
                                    </div>
                                    <div className="flex-1">
                                        <div className="flex justify-between items-start">
                                            <h3 className="font-bold text-lg text-white">{m.name} <span className="text-slate-500 text-sm font-normal">({m.cumulativeDistance} km)</span></h3>
                                            <div className="flex gap-2 opacity-100 lg:opacity-50 group-hover:opacity-100 transition-opacity">
                                                <button onClick={() => handleEditClick(m)} className="bg-blue-600 hover:bg-blue-500 text-white text-xs px-3 py-1 rounded font-bold">EDIT</button>
                                                <button onClick={() => handleDelete(m.firestoreId)} className="bg-slate-900 hover:text-red-400 text-slate-500 text-xs px-3 py-1 rounded font-bold">X</button>
                                            </div>
                                        </div>
                                        <p className="text-slate-400 text-sm mt-1 line-clamp-2">{m.description}</p>
                                        <div className="flex gap-4 mt-2">
                                            {m.image_credit && <span className="text-xs text-amber-500 font-mono">© {m.image_credit}</span>}
                                            {m.name_en && <span className="text-xs text-slate-500">EN: {m.name_en}</span>}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
