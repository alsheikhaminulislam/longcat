import { useRef, Suspense, useEffect, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useStore } from './store'
import { Level } from './components/Level'
import { Cat } from './components/Cat'
import { UI } from './components/UI'

function App() {
  const grid = useStore(state => state.grid)
  const environmentColor = useStore(state => state.environmentColor)
  const collision = useStore(state => state.collision)

  const [flash, setFlash] = useState(false)

  // Calculate responsive zoom based on grid size and viewport
  const gridSize = Math.max(grid.length, grid[0]?.length || 14)
  const calculatedZoom = Math.min(window.innerWidth, window.innerHeight) / (gridSize * 1.2)

  useEffect(() => {
    if (collision.t > 0) {
      setFlash(true)
      const timer = setTimeout(() => setFlash(false), 100)
      return () => clearTimeout(timer)
    }
  }, [collision.t])

  return (
    <div className="w-full h-screen flex items-center justify-center overflow-hidden transition-colors duration-500" style={{ backgroundColor: environmentColor }}>
      {/* Global Red Flash Overlay */}
      <div
        className={`absolute inset-0 z-50 pointer-events-none transition-opacity duration-100 ${flash ? 'bg-red-500/20 opacity-100' : 'opacity-0'}`}
      />

      <Canvas shadows orthographic camera={{ position: [0, 20, 0], zoom: calculatedZoom, near: -50, far: 200 }}>
        <Suspense fallback={null}>
          <ambientLight intensity={1.2} />
          {/* ... lights ... */}
          <directionalLight
            position={[10, 20, -10]}
            intensity={0.6}
            castShadow
            shadow-mapSize={[1024, 1024]}
            shadow-camera-left={-10}
            shadow-camera-right={10}
            shadow-camera-top={10}
            shadow-camera-bottom={-10}
          />
          <directionalLight
            position={[-10, 10, 10]}
            intensity={0.2}
          />
          <OrbitControls enableZoom={false} enablePan={false} enableRotate={false} />
          <GameLogic />
          <WorldContainer>
            <Level />
            <Cat />
          </WorldContainer>
        </Suspense>
      </Canvas>
      <UI />
    </div>
  )
}

function WorldContainer({ children }: { children: React.ReactNode }) {
  const lastMove = useStore(state => state.lastMove)
  const collision = useStore(state => state.collision)
  const groupRef = useRef<THREE.Group>(null)

  useFrame((_, delta) => {
    if (!groupRef.current) return

    // Calculate "lean" rotation based on movement direction
    const targetRotX = lastMove.y * 0.05
    const targetRotZ = -lastMove.x * 0.05

    // Smoothly lerp towards target and back up
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRotX, 15 * delta)
    groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRotZ, 15 * delta)

    // Screen Shake Logic (Shack)
    const elapsed = Date.now() - collision.t
    if (elapsed < 300) {
      const intensity = Math.max(0, 1 - elapsed / 300) * 0.15
      groupRef.current.position.x = Math.sin(elapsed * 0.1) * intensity
      groupRef.current.position.z = Math.cos(elapsed * 0.1) * intensity
    } else {
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, 0, 10 * delta)
      groupRef.current.position.z = THREE.MathUtils.lerp(groupRef.current.position.z, 0, 10 * delta)
    }
  })

  return <group ref={groupRef}>{children}</group>
}

function GameLogic() {
  const move = useStore(state => state.move)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          move(0, -1)
          break
        case 'ArrowDown':
        case 's':
          move(0, 1)
          break
        case 'ArrowLeft':
        case 'a':
          move(-1, 0)
          break
        case 'ArrowRight':
        case 'd':
          move(1, 0)
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [move])

  return null
}

export default App
