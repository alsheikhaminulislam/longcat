import { useRef, useState, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useStore } from '../store'
import * as THREE from 'three'

export function Cat() {
    const { catHead, catBody, grid, collision } = useStore()
    const [blink, setBlink] = useState(false)

    // Blink animation loop
    useEffect(() => {
        const blinkLoop = () => {
            setBlink(true)
            setTimeout(() => setBlink(false), 150)
            setTimeout(blinkLoop, Math.random() * 2000 + 2000)
        }
        const timer = setTimeout(blinkLoop, 2000)
        return () => clearTimeout(timer)
    }, [])


    // Calculate offset to match Level centering
    const width = grid[0].length
    const height = grid.length
    const offsetX = -width / 2 + 0.5
    const offsetY = -height / 2 + 0.5

    // Animate head position
    const headRef = useRef<THREE.Group>(null)

    useFrame((state, delta) => {
        if (headRef.current) {
            // Simple lerp for smooth movement
            const targetX = catHead.x + offsetX
            const targetZ = catHead.y + offsetY

            headRef.current.position.x = THREE.MathUtils.lerp(headRef.current.position.x, targetX, 10 * delta)
            headRef.current.position.z = THREE.MathUtils.lerp(headRef.current.position.z, targetZ, 10 * delta)

            // Hit Animation (Bump/Squash)
            // Actually better to just use Date.now() or a relative time
            const now = Date.now()
            const elapsed = now - collision.t

            if (elapsed < 300) {
                const shake = Math.sin(elapsed * 0.05) * Math.max(0, 1 - elapsed / 300) * 0.1
                headRef.current.position.x += collision.x * shake
                headRef.current.position.z += collision.y * shake

                // Squash effect
                const squash = 1 - Math.max(0, 0.2 - Math.abs(elapsed - 100) / 500)
                headRef.current.scale.set(
                    1 + Math.abs(collision.y) * (1 - squash),
                    squash,
                    1 + Math.abs(collision.x) * (1 - squash)
                )
            } else {
                headRef.current.scale.set(1, 1, 1)
            }
        }
    })

    // Track occupied cells for placement logic
    const occupied = new Set<string>()
    occupied.add(`${catHead.x},${catHead.y} `)
    catBody.forEach(p => occupied.add(`${p.x},${p.y} `))

    const renderDecorations = (x: number, y: number, forward: { dx: number, dy: number }) => {
        // Calculate Left and Right relative to Forward direction (Grid: +X is Right, +Y is Down/South)
        // Forward (dx, dy)
        // Left is (dy, -dx)
        // Right is (-dy, dx)
        const leftDir = { dx: forward.dy, dy: -forward.dx, type: 'strip' }
        const rightDir = { dx: -forward.dy, dy: forward.dx, type: 'legs' }

        const sides = [leftDir, rightDir]

        return sides.map((side, i) => {
            const nx = x + side.dx
            const ny = y + side.dy

            // If neighbor is FREE, render decoration
            if (!occupied.has(`${nx},${ny} `)) {
                // Determine rotation and position based on direction
                // Offset: Strip floating with gap (0.65), Legs slightly inside (0.35)
                const offset = side.type === 'strip' ? 0.45 : 0.35
                let rot = [0, 0, 0]
                let pos = [0, 0, 0]

                // Map dx,dy to 3D Transform
                if (side.dx === 0 && side.dy === -1) { // North
                    pos = [0, 0, -offset]; rot = [0, 0, 0]
                } else if (side.dx === 0 && side.dy === 1) { // South
                    pos = [0, 0, offset]; rot = [0, 0, 0]
                } else if (side.dx === -1 && side.dy === 0) { // West
                    pos = [-offset, 0, 0]; rot = [0, Math.PI / 2, 0]
                } else if (side.dx === 1 && side.dy === 0) { // East
                    pos = [offset, 0, 0]; rot = [0, Math.PI / 2, 0]
                }
                return (
                    <group key={i} position={pos as any} rotation={rot as any}>
                        {side.type === 'legs' && (
                            // 5 small dots along the edge (Legs)
                            [-0.3, -0.15, 0, 0.15, 0.3].map((off, j) => (
                                <mesh key={j} position={[off, 0.53, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                                    <planeGeometry args={[0.1, 0.1]} />
                                    <meshStandardMaterial color="#e6a800" />
                                </mesh>
                            ))
                        )}
                        {side.type === 'strip' && (
                            // Pure White floating outline
                            <mesh position={[0, 0.50, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
                                <planeGeometry args={[1, 0.1]} />
                                <meshStandardMaterial color="#ffffff" />
                            </mesh>
                        )}
                    </group>
                )
            }
            return null
        })
    }

    // Prepare full body list for lookahead
    const fullSnake = [...catBody, catHead]

    return (
        <group>
            {/* Body Segments */}
            {catBody.map((seg, i) => {
                // Determine forward direction towards Head
                // If it's the last segment (Tail), look at next segment (i+1)
                // If it's a middle segment, look at next segment (i+1)
                const nextPart = fullSnake[i + 1]
                const forward = { dx: nextPart.x - seg.x, dy: nextPart.y - seg.y }

                return (
                    <group key={i} position={[seg.x + offsetX, 0, seg.y + offsetY]}>
                        <mesh receiveShadow castShadow>
                            <boxGeometry args={[1, 1, 1]} />
                            <meshStandardMaterial color="#ffcc00" roughness={1} />
                        </mesh>
                        {renderDecorations(seg.x, seg.y, forward)}
                    </group>
                )
            })}

            {/* Head */}
            <group ref={headRef} position={[catHead.x + offsetX, 0, catHead.y + offsetY]} castShadow>
                {/* Yellow Base */}
                <mesh castShadow receiveShadow>
                    <boxGeometry args={[1, 1, 1]} />
                    {(() => {
                        const elapsed = Date.now() - collision.t
                        const hitIntensity = elapsed < 300 ? Math.max(0, 1 - elapsed / 300) : 0
                        return (
                            <meshStandardMaterial
                                color={new THREE.Color("#ffcc00").lerp(new THREE.Color("#ff4444"), hitIntensity)}
                                emissive={new THREE.Color("#ff0000")}
                                emissiveIntensity={hitIntensity * 0.5}
                                roughness={1}
                            />
                        )
                    })()}
                </mesh>

                {/* Face Components Group (Top Surface) */}
                {/* White Face Area (Bottom/South Half) */}
                <mesh position={[0, 0.55, 0.25]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[1.05, 0.55]} />
                    <meshStandardMaterial color="white" roughness={1} />
                </mesh>

                {/* Orange Squares (Top/North Half - Ears/Pattern) */}
                <mesh position={[0.25, 0.55, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.3, 0.3]} />
                    <meshStandardMaterial color="#e6a800" />
                </mesh>
                <mesh position={[-0.25, 0.55, -0.25]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.3, 0.3]} />
                    <meshStandardMaterial color="#e6a800" />
                </mesh>

                {/* Eyes (On White Face) */}
                <mesh position={[0.25, 0.56, 0.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, blink ? 0.1 : 1, 1]}>
                    <planeGeometry args={[0.15, 0.25]} />
                    <meshStandardMaterial color="#111" />
                </mesh>
                <mesh position={[-0.25, 0.56, 0.25]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, blink ? 0.1 : 1, 1]}>
                    <planeGeometry args={[0.15, 0.25]} />
                    <meshStandardMaterial color="#111" />
                </mesh>

                {/* Pink Nose */}
                <mesh position={[0, 0.56, 0.45]} rotation={[-Math.PI / 2, 0, 0]}>
                    <planeGeometry args={[0.15, 0.1]} />
                    <meshStandardMaterial color="#ff99cc" roughness={1} />
                </mesh>

                {(() => {
                    // Head decorations (legs/strip) removed for cleaner look
                    return null
                })()}
            </group>
        </group>
    )
}
