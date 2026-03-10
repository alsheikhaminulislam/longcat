import { useEffect, useState } from 'react'
import { useStore } from '../store'
import { FaUndo, FaThLarge, FaFilm, FaPlay, FaVolumeUp } from 'react-icons/fa'
import confetti from 'canvas-confetti'

export function UI() {
    const status = useStore(state => state.status)
    const reset = useStore(state => state.reset)
    const nextLevel = useStore(state => state.nextLevel)
    const selectLevel = useStore(state => state.selectLevel)
    const currentLevel = useStore(state => state.currentLevel)
    const completedLevels = useStore(state => state.completedLevels)
    const isEditing = useStore(state => state.isEditing)
    const toggleEditor = useStore(state => state.toggleEditor)
    const copyLevel = useStore(state => state.copyLevel)
    const totalLevels = useStore(state => state.totalLevels)

    const [isMenuOpen, setIsMenuOpen] = useState(false)

    useEffect(() => {
        if (status === 'won') {
            confetti({
                particleCount: 150,
                spread: 70,
                origin: { y: 0.6 }
            })
        }
    }, [status])

    return (
        <div className="absolute inset-0 pointer-events-none select-none">
            {/* HUD */}
            <div className="absolute inset-0 p-2 sm:p-4 md:p-6 flex flex-col justify-between">
                <div className="flex justify-between items-start pointer-events-auto">
                    {/* Top Left: Menu */}
                    <button
                        onClick={() => setIsMenuOpen(true)}
                        className="w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border-2 border-slate-200 text-slate-700 hover:scale-110 active:scale-95 transition-transform"
                    >
                        <FaThLarge size={20} />
                    </button>

                    <div className="flex gap-2">
                        {/* Editor Toggle */}
                        <button
                            onClick={toggleEditor}
                            className={`h-12 px-4 rounded-xl shadow-md flex items-center justify-center border-2 font-black transition-all ${isEditing ? 'bg-amber-400 text-white border-amber-500' : 'bg-white text-slate-700 border-slate-200 hover:scale-105'}`}
                        >
                            {isEditing ? 'DONE' : 'EDIT'}
                        </button>

                        <button className="w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border-2 border-slate-200 text-slate-700 hover:scale-110 transition-transform">
                            <FaFilm size={20} />
                        </button>
                    </div>
                </div>

                {/* Right Floating controls */}
                <div className="absolute top-24 right-2 sm:top-24 sm:right-4 md:top-28 md:right-6 flex flex-col gap-3 pointer-events-auto">
                    <button
                        onClick={reset}
                        className="w-12 h-12 bg-white rounded-xl shadow-md flex items-center justify-center border-2 border-slate-200 text-slate-700 hover:scale-110 active:scale-90 transition-transform"
                    >
                        <FaUndo size={20} />
                    </button>

                    {isEditing && (
                        <div className="flex flex-col gap-2">
                            <button onClick={copyLevel} className="h-10 px-3 bg-white rounded-lg shadow text-xs font-black text-slate-700 border-2 border-slate-200 hover:bg-slate-50 uppercase tracking-tighter">
                                COPY JSON
                            </button>
                            <div className="bg-black/60 p-2 rounded-lg text-white text-[10px] font-bold backdrop-blur-sm leading-tight text-center">
                                L-Click: Wall<br />R-Click: Start
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Level Select Overlay */}
            {isMenuOpen && (
                <div className="absolute inset-0 z-50 bg-[#ffbd9b]/90 backdrop-blur-md flex flex-col items-center pointer-events-auto overflow-hidden">
                    <div className="w-full max-w-md h-full flex flex-col p-6 animate-in fade-in zoom-in duration-200">
                        {/* Header */}
                        <div className="flex justify-between items-center mb-6">
                            <button className="w-10 h-10 flex items-center justify-center text-slate-800">
                                <FaVolumeUp size={32} />
                            </button>
                            <h2 className="text-4xl font-black text-slate-800 tracking-tight">Levels</h2>
                            <div className="w-10" /> {/* Spacer */}
                        </div>

                        {/* Level Grid */}
                        <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
                            <div className="grid grid-cols-4 gap-3">
                                {Array.from({ length: totalLevels }).map((_, i) => {
                                    const isCompleted = completedLevels.includes(i)
                                    const isCurrent = currentLevel === i
                                    return (
                                        <button
                                            key={i}
                                            onClick={() => {
                                                selectLevel(i)
                                                setIsMenuOpen(false)
                                            }}
                                            className={`aspect-square rounded-2xl flex items-center justify-center text-xl font-black shadow-lg transition-all active:scale-90 relative overflow-hidden
                                                ${isCurrent ? 'bg-blue-500 text-white ring-4 ring-white' :
                                                    isCompleted ? 'bg-emerald-500 text-white' : 'bg-[#5c5d71] text-white'}
                                            `}
                                        >
                                            {i + 1}
                                            {isCompleted && !isCurrent && (
                                                <div className="absolute bottom-1 right-2 text-[10px] opacity-50">DONE</div>
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        {/* Bottom Action */}
                        <div className="pt-6">
                            <button
                                onClick={() => setIsMenuOpen(false)}
                                className="w-full py-4 bg-blue-500 text-white rounded-2xl flex flex-col items-center justify-center shadow-xl hover:bg-blue-600 active:scale-95 transition-all"
                            >
                                <FaPlay size={24} className="mb-1" />
                                <span className="text-sm font-black uppercase">Resume</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Win Message */}
            {status === 'won' && (
                <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-auto">
                    <div className="bg-white p-10 rounded-3xl shadow-2xl flex flex-col items-center animate-in fade-in zoom-in duration-300">
                        <h1 className="text-5xl font-black text-rose-500 mb-6 tracking-tight">SOLVED!</h1>
                        <button
                            onClick={nextLevel}
                            className="px-8 py-4 bg-amber-400 text-white rounded-2xl hover:bg-amber-500 transition-all transform hover:scale-105 font-black text-xl shadow-xl flex items-center gap-3"
                        >
                            NEXT LEVEL ➔
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                .custom-scrollbar::-webkit-scrollbar { width: 8px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(0,0,0,0.1); border-radius: 10px; }
            `}</style>
        </div>
    )
}

