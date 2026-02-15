
"use client";

import { useEffect, useState } from 'react';
import { CompanyService, Company } from '@/services/company.service';
import { COMPANY_ID } from '@/lib/constants';
import { Save, Building, AlertCircle } from 'lucide-react';
import { toast, Toaster } from 'sonner';

export default function SettingsPage() {
    const [company, setCompany] = useState<Company | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedMethod, setSelectedMethod] = useState<string>('');

    useEffect(() => {
        fetchCompany();
    }, []);

    const fetchCompany = async () => {
        try {
            const data = await CompanyService.getOne(COMPANY_ID);
            setCompany(data);
            setSelectedMethod(data.valuationMethod);
        } catch (error) {
            console.error('Error fetching company:', error);
            toast.error('No se pudo cargar la información de la empresa');
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        if (!company) return;
        setSaving(true);
        try {
            await CompanyService.update(company.id, {
                valuationMethod: selectedMethod as any
            });
            toast.success('Configuración actualizada correctamente');
            // Update local state to reflect change rigidly if needed, though we just set method
        } catch (error) {
            console.error('Error updating settings:', error);
            toast.error('Error al guardar la configuración');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-gray-500">Cargando configuración...</div>;

    return (
        <div className="p-8 bg-transparent min-h-screen max-w-4xl mx-auto">
            <Toaster position="top-right" />

            <div className="mb-8">
                <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-3">
                    <Building className="w-8 h-8 text-blue-600" />
                    Configuración de Empresa
                </h1>
                <p className="text-gray-500 dark:text-gray-400 mt-2">Gestiona los parámetros generales de tu organización.</p>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-gray-100 dark:border-slate-700 p-8">

                {/* Identificación */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Razón Social</label>
                        <input
                            type="text"
                            value={company?.name || ''}
                            disabled
                            className="w-full px-4 py-2 rounded-lg border bg-gray-50 dark:bg-slate-900 text-gray-500 border-gray-200 dark:border-slate-700 cursor-not-allowed"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">RUC / Tax ID</label>
                        <input
                            type="text"
                            value={company?.taxId || ''}
                            disabled
                            className="w-full px-4 py-2 rounded-lg border bg-gray-50 dark:bg-slate-900 text-gray-500 border-gray-200 dark:border-slate-700 cursor-not-allowed"
                        />
                    </div>
                </div>

                <div className="border-t border-gray-100 dark:border-slate-700 my-8"></div>

                {/* Configuración de Valoración */}
                <div className="mb-8">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4 flex items-center gap-2">
                        Método de Valoración de Inventario
                    </h2>

                    <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg flex items-start gap-3 mb-6">
                        <AlertCircle className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
                        <p className="text-sm text-blue-800 dark:text-blue-200">
                            Este método determinará cómo se calcula el costo de los productos al momento de realizar una salida (venta).
                            Afectará a los reportes contables y de rentabilidad.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {[
                            { id: 'PEPS', label: 'PEPS (FIFO)', desc: 'Primeras Entradas, Primeras Salidas (Vencimiento)' },
                            { id: 'UEPS', label: 'UEPS (LIFO)', desc: 'Últimas Entradas, Primeras Salidas (Inflación)' },
                            { id: 'PROMEDIO', label: 'Promedio Ponderado', desc: 'Costo medio actualizado en tiempo real' },
                        ].map((method) => (
                            <div
                                key={method.id}
                                onClick={() => setSelectedMethod(method.id)}
                                className={`
                  cursor-pointer p-4 rounded-xl border-2 transition-all
                  ${selectedMethod === method.id
                                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-500'
                                        : 'border-gray-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-slate-500'}
                `}
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className={`font-bold ${selectedMethod === method.id ? 'text-blue-700 dark:text-blue-400' : 'text-gray-700 dark:text-gray-300'}`}>
                                        {method.label}
                                    </span>
                                    {selectedMethod === method.id && (
                                        <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                                    )}
                                </div>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{method.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Acciones */}
                <div className="flex justify-end pt-4">
                    <button
                        onClick={handleSave}
                        disabled={saving}
                        className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                    >
                        {saving ? (
                            <>Guardando...</>
                        ) : (
                            <>
                                <Save className="w-4 h-4" /> Guardar Cambios
                            </>
                        )}
                    </button>
                </div>

            </div>
        </div>
    );
}
