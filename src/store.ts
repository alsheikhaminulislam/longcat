import { create } from 'zustand'
import moveSuccessAsset from './assets/mp3/move_success.mp3'
import moveFailAsset from './assets/mp3/move_fail.mp3'

// 0: Empty, 1: Wall, 2: Cat Body, 3: Cat Head
export type CellType = 0 | 1 | 2 | 3

interface LevelData {
    grid: CellType[][]
    start: { x: number; y: number }
    environmentColor?: string
    wallColor?: string
    islandColor?: string
    floorColor?: string
}

// Better way with Vite glob import
const levelModules = import.meta.glob('./levels/level*.json', { eager: true })
const sortedLevelPaths = Object.keys(levelModules).sort((a, b) => {
    const numA = parseInt(a.match(/\d+/)![0])
    const numB = parseInt(b.match(/\d+/)![0])
    return numA - numB
})
const ALL_LEVELS = sortedLevelPaths.map(path => (levelModules[path] as any).default as LevelData)

interface GameState {
    grid: CellType[][]
    catHead: { x: number; y: number }
    catBody: { x: number; y: number }[]
    status: 'playing' | 'won'
    lastMove: { x: number; y: number }
    currentLevel: number
    completedLevels: number[] // Indices of levels completed
    environmentColor: string
    wallColor: string
    islandColor: string
    floorColor: string
    collision: { x: number; y: number; t: number } // Direction and timestamp
    totalLevels: number

    // Actions
    move: (dx: number, dy: number) => void
    reset: () => void
    nextLevel: () => void
    selectLevel: (index: number) => void
    checkWin: () => void
    setLevel: (data: LevelData) => void
    teleport: (x: number, y: number) => void

    // Editor Actions
    isEditing: boolean
    toggleEditor: () => void
    toggleWall: (x: number, y: number) => void
    setStart: (x: number, y: number) => void
    copyLevel: () => void
}

// Preload audio for zero-latency playback
const successAudio = new Audio(moveSuccessAsset)
const failAudio = new Audio(moveFailAsset)
successAudio.volume = 0.4
failAudio.volume = 0.4

const playSound = (type: 'success' | 'fail') => {
    const audio = type === 'success' ? successAudio : failAudio
    audio.currentTime = 0 // Reset to start for rapid clicks
    audio.play().catch(() => { })
}

// Load completed levels from local storage
const savedCompleted: number[] = JSON.parse(localStorage.getItem('longcat_completed') || '[]')
// Load last played level or find first uncompleted
let initialLevel = parseInt(localStorage.getItem('longcat_current_level') || '-1')

// Safety check for empty ALL_LEVELS (shouldn't happen but good practice)
if (ALL_LEVELS.length === 0) {
    throw new Error("No levels found in src/levels/")
}

if (initialLevel === -1) {
    // Find first level not in savedCompleted
    initialLevel = 0
    for (let i = 0; i < ALL_LEVELS.length; i++) {
        if (!savedCompleted.includes(i)) {
            initialLevel = i
            break
        }
    }
}

// Final bounds check to prevent "undefined" crashes
initialLevel = Math.max(0, Math.min(initialLevel, ALL_LEVELS.length - 1))

export const useStore = create<GameState>((set, get) => ({
    grid: JSON.parse(JSON.stringify(ALL_LEVELS[initialLevel].grid)),
    catHead: { ...ALL_LEVELS[initialLevel].start },
    catBody: [],
    status: 'playing',
    lastMove: { x: 0, y: 0 },
    currentLevel: initialLevel,
    completedLevels: savedCompleted,

    environmentColor: ALL_LEVELS[initialLevel].environmentColor || '#ffbd9b',
    wallColor: ALL_LEVELS[initialLevel].wallColor || '#e87a5f',
    islandColor: ALL_LEVELS[initialLevel].islandColor || '#b46450',
    floorColor: ALL_LEVELS[initialLevel].floorColor || '#ffffff',
    collision: { x: 0, y: 0, t: 0 },
    totalLevels: ALL_LEVELS.length,

    move: (dx, dy) => {
        const { grid, catHead, catBody, status } = get()
        if (status !== 'playing') return

        // Trigger visual "push" (Tactile effort) regardless of success
        set({ lastMove: { x: dx, y: dy } })
        setTimeout(() => set({ lastMove: { x: 0, y: 0 } }), 100)

        // Calculate path
        let currentX = catHead.x
        let currentY = catHead.y
        const newBodySegments: { x: number; y: number }[] = []

        while (true) {
            const nextX = currentX + dx
            const nextY = currentY + dy

            // Check boundaries and obstacles
            if (
                nextY < 0 || nextY >= grid.length ||
                nextX < 0 || nextX >= grid[0].length ||
                grid[nextY][nextX] !== 0
            ) {
                break
            }

            currentX = nextX
            currentY = nextY
            newBodySegments.push({ x: currentX, y: currentY })
        }

        // FEEDBACK & MOVEMENT
        if (newBodySegments.length === 0) {
            // FAILED: Cat hit a wall
            set({ collision: { x: dx, y: dy, t: Date.now() } })
            playSound('fail')
            return
        }

        // SUCCESS: Cat moved
        playSound('success')

        const newBody = [...catBody, catHead, ...newBodySegments.slice(0, -1)]
        const newHead = newBodySegments[newBodySegments.length - 1]

        // Update grid
        const newGrid = grid.map(row => [...row])

        // Old head
        newGrid[catHead.y][catHead.x] = 2
        // New segments (excluding new head)
        newBodySegments.slice(0, -1).forEach(seg => {
            newGrid[seg.y][seg.x] = 2
        })
        // New Head
        newGrid[newHead.y][newHead.x] = 3

        set({
            grid: newGrid,
            catHead: newHead,
            catBody: newBody
        })

        get().checkWin()
    },

    reset: () => {
        const { currentLevel } = get()
        const level = ALL_LEVELS[currentLevel]
        set({
            grid: JSON.parse(JSON.stringify(level.grid)),
            catHead: { ...level.start },
            catBody: [],
            status: 'playing',
            environmentColor: level.environmentColor || '#ffbd9b',
            wallColor: level.wallColor || '#e87a5f',
            islandColor: level.islandColor || '#b46450',
            floorColor: level.floorColor || '#ffffff',
            collision: { x: 0, y: 0, t: 0 }
        })
    },

    nextLevel: () => {
        const nextIdx = get().currentLevel + 1
        if (nextIdx < ALL_LEVELS.length) {
            get().selectLevel(nextIdx)
        }
    },

    selectLevel: (index) => {
        if (index >= 0 && index < ALL_LEVELS.length) {
            const level = ALL_LEVELS[index]
            localStorage.setItem('longcat_current_level', index.toString())
            set({
                currentLevel: index,
                grid: JSON.parse(JSON.stringify(level.grid)),
                catHead: { ...level.start },
                catBody: [],
                status: 'playing',
                environmentColor: level.environmentColor || '#ffbd9b',
                wallColor: level.wallColor || '#e87a5f',
                islandColor: level.islandColor || '#b46450',
                floorColor: level.floorColor || '#ffffff',
                collision: { x: 0, y: 0, t: 0 }
            })
        }
    },

    checkWin: () => {
        const { grid, currentLevel, completedLevels } = get()
        // Check if any 0s left
        let hasEmpty = false
        for (const row of grid) {
            if (row.includes(0)) {
                hasEmpty = true
                break
            }
        }
        if (!hasEmpty) {
            const newCompleted = [...new Set([...completedLevels, currentLevel])]
            localStorage.setItem('longcat_completed', JSON.stringify(newCompleted))

            // Auto-advance last played level in storage so refresh starts at next
            localStorage.setItem('longcat_current_level', (currentLevel + 1).toString())

            set({ status: 'won', completedLevels: newCompleted })
        }
    },

    // Dev Tools
    setLevel: (data: LevelData) => {
        set({
            grid: JSON.parse(JSON.stringify(data.grid)),
            catHead: { ...data.start },
            catBody: [],
            status: 'playing'
        })
    },

    teleport: (x, y) => {
        const { grid } = get()
        if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) {
            console.warn("Teleport out of bounds")
            return
        }

        // Teleporting resets the body for simplicity in this dev tool
        // or effectively "appends" if we wanted, but let's just move the head.
        // The user said "manually set position".

        // We need to update the grid to clear old position? 
        // For a true "teleport" we might want to clear the board or just move the head.
        // Let's just move the head and assume the user knows what they are doing.

        set({
            catHead: { x, y }
            // We don't update grid logic here to allow free movement testing
        })
    },

    // Editor Actions
    isEditing: false,
    toggleEditor: () => set((state) => ({ isEditing: !state.isEditing })),

    toggleWall: (x, y) => set((state) => {
        const newGrid = state.grid.map(row => [...row])
        newGrid[y][x] = newGrid[y][x] === 1 ? 0 : 1
        return { grid: newGrid }
    }),

    setStart: (x, y) => set({ catHead: { x, y } }),

    copyLevel: () => {
        const { grid, catHead, environmentColor, wallColor, islandColor, floorColor } = get()
        // Sanitize grid to only contain 0s and 1s for export
        const cleanGrid = grid.map(row => row.map(cell => (cell === 1 ? 1 : 0)))
        const levelData: LevelData = {
            grid: cleanGrid,
            start: catHead,
            environmentColor,
            wallColor,
            islandColor,
            floorColor
        }
        console.log(JSON.stringify(levelData, null, 2))
    }
}))

// Expose store to window for console access
// @ts-ignore
window.game = useStore
