import { useStore } from '../store'
import { Instance, Instances } from '@react-three/drei'

export function Level() {
    const grid = useStore(state => state.grid)
    const environmentColor = useStore(state => state.environmentColor)
    const wallColor = useStore(state => state.wallColor)
    const islandColor = useStore(state => state.islandColor)
    const floorColor = useStore(state => state.floorColor)

    const walls: { x: number; y: number }[] = []
    const floors: { x: number; y: number }[] = []

    grid.forEach((row, y) => {
        row.forEach((cell, x) => {
            if (cell === 1) {
                walls.push({ x, y })
            } else {
                floors.push({ x, y })
            }
        })
    })

    // BFS to find Outer Walls (connected to 0,0)
    const outerWalls = new Set<string>();
    const queue = [{ x: 0, y: 0 }];
    outerWalls.add("0,0");

    let head = 0;
    while (head < queue.length) {
        const { x, y } = queue[head++];
        const neighbors = [
            { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }
        ];
        for (const n of neighbors) {
            if (n.x < 0 || n.y < 0 || n.x >= grid[0]?.length || n.y >= grid.length) continue;
            if (grid[n.y][n.x] === 1 && !outerWalls.has(`${n.x},${n.y}`)) {
                outerWalls.add(`${n.x},${n.y}`);
                queue.push(n);
            }
        }
    }

    // Center the level
    const width = grid[0].length
    const height = grid.length
    const offsetX = -width / 2 + 0.5
    const offsetY = -height / 2 + 0.5

    return (
        <group position={[offsetX, 0, offsetY]}>
            {/* Environment (Top Ground) - split into 4 parts to create a hole */}
            {/* Top (Negative Z) */}
            <mesh position={[width / 2 - 0.5, 0.5, -20.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[width + 60, 40]} />
                <meshStandardMaterial color={environmentColor} roughness={1} />
            </mesh>
            {/* Bottom (Positive Z) */}
            <mesh position={[width / 2 - 0.5, 0.5, height + 19.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[width + 60, 40]} />
                <meshStandardMaterial color={environmentColor} roughness={1} />
            </mesh>
            {/* Left (Negative X) */}
            <mesh position={[-20.5, 0.5, height / 2 - 0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[40, height]} />
                <meshStandardMaterial color={environmentColor} roughness={1} />
            </mesh>
            {/* Right (Positive X) */}
            <mesh position={[width + 19.5, 0.5, height / 2 - 0.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[40, height]} />
                <meshStandardMaterial color={environmentColor} roughness={1} />
            </mesh>

            {/* Pit Walls (Side depth) */}
            <Instances range={walls.length} castShadow receiveShadow>
                <boxGeometry args={[1, 1, 1]} />
                <meshStandardMaterial color={wallColor} roughness={1} />
                {walls.map((pos, i) => (
                    <Instance
                        key={i}
                        position={[pos.x, 0, pos.y]}
                        onClick={(e) => {
                            if (useStore.getState().isEditing) {
                                e.stopPropagation()
                                useStore.getState().toggleWall(pos.x, pos.y)
                            }
                        }}
                        onPointerOver={() => {
                            if (useStore.getState().isEditing) document.body.style.cursor = 'pointer'
                        }}
                        onPointerOut={() => document.body.style.cursor = 'auto'}
                    />
                ))}
            </Instances>

            {/* Wall Tops */}
            {/* To make inner blocks looks like ground islands */}
            <Instances range={walls.length} receiveShadow>
                <planeGeometry args={[1.01, 1.01]} />
                <meshStandardMaterial color={islandColor} roughness={1} />
                {walls.map((pos, i) => (
                    <Instance
                        key={`top-${i}`}
                        position={[pos.x, 0.501, pos.y]}
                        rotation={[-Math.PI / 2, 0, 0]}
                    />
                ))}
            </Instances>

            {/* Pit Floor (Playable area) */}
            <Instances range={floors.length} receiveShadow>
                <planeGeometry args={[1.01, 1.01]} />
                <meshStandardMaterial color={floorColor} roughness={1} />
                {floors.map((pos, i) => (
                    <Instance
                        key={i}
                        position={[pos.x, -0.45, pos.y]}
                        rotation={[-Math.PI / 2, 0, 0]}
                        onClick={(e) => {
                            if (useStore.getState().isEditing) {
                                e.stopPropagation()
                                useStore.getState().toggleWall(pos.x, pos.y)
                            }
                        }}
                        onContextMenu={(e) => {
                            if (useStore.getState().isEditing) {
                                e.stopPropagation()
                                e.nativeEvent.preventDefault()
                                useStore.getState().setStart(pos.x, pos.y)
                            }
                        }}
                        onPointerOver={() => {
                            if (useStore.getState().isEditing) document.body.style.cursor = 'crosshair'
                        }}
                        onPointerOut={() => document.body.style.cursor = 'auto'}
                    />
                ))}
            </Instances>

            {/* Smart Frame Borders (Applies to all Wall-Floor transitions) */}
            {floors.map((pos, i) => {
                const neighbors = [
                    { dx: 0, dy: -1 }, { dx: 0, dy: 1 },
                    { dx: -1, dy: 0 }, { dx: 1, dy: 0 }
                ]
                const borderOffset = 0.52 // Closer to edge for "Inset" look
                const thickness = 0.12 // Slightly thicker for frame feel
                const height = 0.51 // Floating above ground

                return (
                    <group key={i}>
                        {neighbors.map((n, ni) => {
                            const nx = pos.x + n.dx
                            const ny = pos.y + n.dy

                            // Check if neighbor is a wall (including internal ones)
                            const isWall = ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length || grid[ny][nx] === 1
                            if (!isWall) return null

                            const isVertical = n.dx !== 0
                            let min = -0.5
                            let max = 0.5
                            const ext = borderOffset + thickness / 2

                            if (isVertical) {
                                // Join logic: Extend to corner if there's a perpendicular wall
                                if (pos.y > 0 && grid[pos.y - 1][nx] === 1) min = -ext
                                if (pos.y < grid.length - 1 && grid[pos.y + 1][nx] === 1) max = ext
                                return (
                                    <mesh key={`v-${ni}`} position={[pos.x + n.dx * borderOffset, height, pos.y + (min + max) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
                                        <planeGeometry args={[thickness, max - min]} />
                                        <meshBasicMaterial color="white" />
                                    </mesh>
                                )
                            } else {
                                if (pos.x > 0 && grid[ny][pos.x - 1] === 1) min = -ext
                                if (pos.x < grid[0].length - 1 && grid[ny][pos.x + 1] === 1) max = ext
                                return (
                                    <mesh key={`h-${ni}`} position={[pos.x + (min + max) / 2, height, pos.y + n.dy * borderOffset]} rotation={[-Math.PI / 2, 0, 0]}>
                                        <planeGeometry args={[max - min, thickness]} />
                                        <meshBasicMaterial color="white" />
                                    </mesh>
                                )
                            }
                        })}
                    </group>
                )
            })}

            {/* Decorative ground blocks - positioned relative to grid size */}
            <mesh position={[-2, 0.501, -2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
                <planeGeometry args={[0.4, 0.4]} />
                <meshStandardMaterial color={islandColor} roughness={1} />
            </mesh>
            <mesh position={[width + 1, 0.501, height]} rotation={[-Math.PI / 2, 0, 0.4]} receiveShadow>
                <planeGeometry args={[0.3, 0.3]} />
                <meshStandardMaterial color={islandColor} roughness={1} />
            </mesh>
            <mesh position={[-1.5, 0.501, height + 0.5]} rotation={[-Math.PI / 2, 0, 0.2]} receiveShadow>
                <planeGeometry args={[0.35, 0.35]} />
                <meshStandardMaterial color={islandColor} roughness={1} />
            </mesh>
            <mesh position={[width + 0.5, 0.501, -1.5]} rotation={[-Math.PI / 2, 0, -0.3]} receiveShadow>
                <planeGeometry args={[0.38, 0.38]} />
                <meshStandardMaterial color={islandColor} roughness={1} />
            </mesh>
        </group>
    )
}
