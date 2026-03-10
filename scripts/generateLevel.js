import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function generateSimpleLevel() {
    const size = 14;
    const grid = Array.from({ length: size }, () => Array(size).fill(1));

    // Create a simple rectangular playable area
    const roomWidth = Math.floor(Math.random() * 6) + 5;  // 5-10
    const roomHeight = Math.floor(Math.random() * 6) + 5; // 5-10

    // Position room so it roughly overlaps the center (7, 7)
    const startX = Math.max(1, Math.min(size - roomWidth - 2, Math.floor(7 - roomWidth / 2)));
    const startY = Math.max(1, Math.min(size - roomHeight - 2, Math.floor(7 - roomHeight / 2)));

    // Create rectangular room
    for (let y = startY; y < startY + roomHeight; y++) {
        for (let x = startX; x < startX + roomWidth; x++) {
            grid[y][x] = 0;
        }
    }

    // 40% chance: Add an internal "Island" (Donut shape)
    if (Math.random() < 0.4 && roomWidth >= 5 && roomHeight >= 5) {
        const holeW = Math.floor(Math.random() * (roomWidth - 4)) + 1;
        const holeH = Math.floor(Math.random() * (roomHeight - 4)) + 1;
        const holeX = startX + Math.floor((roomWidth - holeW) / 2);
        const holeY = startY + Math.floor((roomHeight - holeH) / 2);

        for (let y = holeY; y < holeY + holeH; y++) {
            for (let x = holeX; x < holeX + holeW; x++) {
                grid[y][x] = 1; // Wall inside the room
            }
        }
    } else if (Math.random() > 0.5) {
        // 50% chance for L-extension if not a donut
        const extendRight = Math.random() > 0.5;
        const extendDown = Math.random() > 0.5;
        const extWidth = Math.floor(Math.random() * 3) + 2;
        const extHeight = Math.floor(Math.random() * 3) + 2;

        if (extendRight && startX + roomWidth + extWidth < size - 1) {
            for (let y = startY; y < Math.min(startY + extHeight, size - 1); y++) {
                for (let x = startX + roomWidth; x < startX + roomWidth + extWidth; x++) {
                    grid[y][x] = 0;
                }
            }
        } else if (extendDown && startY + roomHeight + extHeight < size - 1) {
            for (let y = startY + roomHeight; y < startY + roomHeight + extHeight; y++) {
                for (let x = startX; x < Math.min(startX + extWidth, size - 1); x++) {
                    grid[y][x] = 0;
                }
            }
        }
    }

    // Find a valid start position (must be a 0)
    let validStarts = [];
    for (let y = startY; y < startY + roomHeight; y++) {
        for (let x = startX; x < startX + roomWidth; x++) {
            if (grid[y][x] === 0) validStarts.push({ x, y });
        }
    }

    // Pick a random valid start, preferred near the "edge" for better gameplay
    const start = validStarts[Math.floor(Math.random() * validStarts.length)];

    // Color Palettes with better contrast for Islands
    const palettes = [
        { environment: '#ffbd9b', wall: '#e87a5f', island: '#ffccb3', floor: '#ffffff' }, // Peach (Lighter Island)
        { environment: '#d6bbfa', wall: '#9b6bdb', island: '#e5dbff', floor: '#f3f0ff' }, // Purple
        { environment: '#b2f2bb', wall: '#63e6be', island: '#c3fae8', floor: '#e6fffa' }, // Teal
        { environment: '#a5d8ff', wall: '#74c0fc', island: '#d0ebff', floor: '#e7f5ff' }, // Sky
        { environment: '#ffe066', wall: '#fab005', island: '#fff3bf', floor: '#fff9db' }  // Desert
    ];
    const palette = palettes[Math.floor(Math.random() * palettes.length)];

    return {
        grid,
        start,
        environmentColor: palette.environment,
        wallColor: palette.wall,
        islandColor: palette.island,
        floorColor: palette.floor
    };
}

// Generate 100 levels
const levelsDir = path.join(__dirname, '../src/levels');
if (!fs.existsSync(levelsDir)) {
    fs.mkdirSync(levelsDir, { recursive: true });
}

for (let i = 1; i <= 100; i++) {
    const level = generateSimpleLevel();
    const filePath = path.join(levelsDir, `level${i}.json`);
    fs.writeFileSync(filePath, JSON.stringify(level, null, 2));
    console.log(`Generated level ${i}`);
}
