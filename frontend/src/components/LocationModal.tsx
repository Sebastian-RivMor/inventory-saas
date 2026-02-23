"use client";

import { useState } from 'react';
import { X, MapPin, Plus, Check } from 'lucide-react';

interface LocationModalProps {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (location: string) => void;
    currentLocation?: string;
}

export default function LocationModal({ isOpen, onClose, onConfirm, currentLocation = '' }: LocationModalProps) {
    const [location, setLocation] = useState(currentLocation);
    const [isNew, setIsNew] = useState(false);

    if (!isOpen) return null;

    // Common locations for quick select
    const commonLocations = ['ALMACEN-CENTRAL', 'ZONA-A', 'ZONA-B', 'ESTANTE-01', 'ESTANTE-02', 'RECEPCION'];

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (location.trim()) {
            onConfirm(location);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[120] p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden border border-gray-200 dark:border-slate-800 scale-in-center">
                <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                            <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 dark:text-white">Ubicación de Stock</h3>
                    </div>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                            Seleccionar o definir ubicación:
                        </label>

                        <div className="grid grid-cols-2 gap-2 mb-4">
                            {commonLocations.map(loc => (
                                <button
                                    key={loc}
                                    type="button"
                                    onClick={() => { setLocation(loc); setIsNew(false); }}
                                    className={`px-3 py-2 text-xs font-medium rounded-lg border transition-all ${location === loc && !isNew
                                            ? 'bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-500/20'
                                            : 'bg-white dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-600 dark:text-gray-400 hover:border-blue-400'
                                        }`}
                                >
                                    {loc}
                                </button>
                            ))}
                        </div>

                        <div className="relative">
                            <div className="absolute left-3 top-3 text-gray-400">
                                <Plus className="w-4 h-4" />
                            </div>
                            <input
                                type="text"
                                placeholder="Otra ubicación..."
                                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none dark:text-white text-sm"
                                value={location}
                                onChange={e => { setLocation(e.target.value); setIsNew(true); }}
                                onFocus={() => setIsNew(true)}
                            />
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2.5 text-sm font-bold text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={!location.trim()}
                            className="flex-1 py-2.5 bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold rounded-xl shadow-lg shadow-green-500/30 transition-all flex items-center justify-center gap-2"
                        >
                            <Check className="w-4 h-4" /> Confirmar
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
