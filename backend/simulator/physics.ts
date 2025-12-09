// VALIDATE: Physics engine for collision detection and navigation
// Handles robot movement, obstacle avoidance, and pathfinding

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface BoundingBox {
  min: Vector3;
  max: Vector3;
}

export interface Obstacle {
  id: string;
  position: Vector3;
  bounds: BoundingBox;
  type: 'rack' | 'wall' | 'equipment' | 'charging_station';
}

export class PhysicsEngine {
  private obstacles: Obstacle[] = [];
  private gridSize: number = 0.5; // 0.5m grid cells
  private worldBounds: BoundingBox;

  constructor(worldSize: { width: number; height: number; depth: number }) {
    this.worldBounds = {
      min: { x: -worldSize.width / 2, y: 0, z: -worldSize.depth / 2 },
      max: { x: worldSize.width / 2, y: worldSize.height, z: worldSize.depth / 2 }
    };

    // Initialize default obstacles (server racks, walls, etc.)
    this.initializeDefaultObstacles();
  }

  private initializeDefaultObstacles(): void {
    // Zone A racks
    for (let i = 1; i <= 3; i++) {
      this.addObstacle({
        id: `rack-${i}`,
        position: { x: -5 + (i - 1) * 2, y: 0, z: -3 },
        bounds: {
          min: { x: -0.5, y: 0, z: -0.5 },
          max: { x: 0.5, y: 2, z: 0.5 }
        },
        type: 'rack'
      });
    }

    // Zone B racks
    for (let i = 4; i <= 5; i++) {
      this.addObstacle({
        id: `rack-${i}`,
        position: { x: -5 + (i - 4) * 2, y: 0, z: 3 },
        bounds: {
          min: { x: -0.5, y: 0, z: -0.5 },
          max: { x: 0.5, y: 2, z: 0.5 }
        },
        type: 'rack'
      });
    }

    // Charging station
    this.addObstacle({
      id: 'charging-station',
      position: { x: 0, y: 0, z: 0 },
      bounds: {
        min: { x: -0.8, y: 0, z: -0.8 },
        max: { x: 0.8, y: 0.5, z: 0.8 }
      },
      type: 'charging_station'
    });

    // Walls
    const wallThickness = 0.2;
    this.addObstacle({
      id: 'wall-north',
      position: { x: 0, y: 1, z: -5 },
      bounds: {
        min: { x: -5, y: 0, z: -wallThickness },
        max: { x: 5, y: 2, z: wallThickness }
      },
      type: 'wall'
    });
    this.addObstacle({
      id: 'wall-south',
      position: { x: 0, y: 1, z: 5 },
      bounds: {
        min: { x: -5, y: 0, z: -wallThickness },
        max: { x: 5, y: 2, z: wallThickness }
      },
      type: 'wall'
    });
    this.addObstacle({
      id: 'wall-east',
      position: { x: 5, y: 1, z: 0 },
      bounds: {
        min: { x: -wallThickness, y: 0, z: -5 },
        max: { x: wallThickness, y: 2, z: 5 }
      },
      type: 'wall'
    });
    this.addObstacle({
      id: 'wall-west',
      position: { x: -5, y: 1, z: 0 },
      bounds: {
        min: { x: -wallThickness, y: 0, z: -5 },
        max: { x: wallThickness, y: 2, z: 5 }
      },
      type: 'wall'
    });
  }

  addObstacle(obstacle: Obstacle): void {
    this.obstacles.push(obstacle);
  }

  removeObstacle(id: string): void {
    this.obstacles = this.obstacles.filter(o => o.id !== id);
  }

  checkCollision(position: Vector3, radius: number = 0.3): boolean {
    // Check world bounds
    if (position.x < this.worldBounds.min.x + radius ||
        position.x > this.worldBounds.max.x - radius ||
        position.y < this.worldBounds.min.y ||
        position.y > this.worldBounds.max.y ||
        position.z < this.worldBounds.min.z + radius ||
        position.z > this.worldBounds.max.z - radius) {
      return true;
    }

    // Check obstacles
    for (const obstacle of this.obstacles) {
      const obsMin = {
        x: obstacle.position.x + obstacle.bounds.min.x,
        y: obstacle.position.y + obstacle.bounds.min.y,
        z: obstacle.position.z + obstacle.bounds.min.z
      };
      const obsMax = {
        x: obstacle.position.x + obstacle.bounds.max.x,
        y: obstacle.position.y + obstacle.bounds.max.y,
        z: obstacle.position.z + obstacle.bounds.max.z
      };

      if (position.x + radius > obsMin.x && position.x - radius < obsMax.x &&
          position.y + radius > obsMin.y && position.y - radius < obsMax.y &&
          position.z + radius > obsMin.z && position.z - radius < obsMax.z) {
        return true;
      }
    }

    return false;
  }

  findPath(start: Vector3, end: Vector3, maxIterations: number = 1000): Vector3[] | null {
    // Simple A* pathfinding
    const startNode = this.worldToGrid(start);
    const endNode = this.worldToGrid(end);

    const openSet: Set<string> = new Set([this.gridKey(startNode)]);
    const closedSet: Set<string> = new Set();
    const cameFrom: Map<string, string> = new Map();
    const gScore: Map<string, number> = new Map();
    const fScore: Map<string, number> = new Map();

    gScore.set(this.gridKey(startNode), 0);
    fScore.set(this.gridKey(startNode), this.heuristic(startNode, endNode));

    let iterations = 0;
    while (openSet.size > 0 && iterations < maxIterations) {
      iterations++;

      // Find node with lowest fScore
      let current: Vector3 | null = null;
      let lowestF = Infinity;
      for (const key of openSet) {
        const f = fScore.get(key) || Infinity;
        if (f < lowestF) {
          lowestF = f;
          current = this.gridFromKey(key);
        }
      }

      if (!current) break;

      const currentKey = this.gridKey(current);

      if (this.gridKey(current) === this.gridKey(endNode)) {
        // Reconstruct path
        const path: Vector3[] = [];
        let node: Vector3 | null = current;
        while (node) {
          path.unshift(this.gridToWorld(node));
          const key = this.gridKey(node);
          const fromKey = cameFrom.get(key);
          node = fromKey ? this.gridFromKey(fromKey) : null;
        }
        return path;
      }

      openSet.delete(currentKey);
      closedSet.add(currentKey);

      // Check neighbors
      const neighbors = this.getNeighbors(current);
      for (const neighbor of neighbors) {
        const neighborKey = this.gridKey(neighbor);
        if (closedSet.has(neighborKey)) continue;

        const neighborWorld = this.gridToWorld(neighbor);
        if (this.checkCollision(neighborWorld, 0.3)) continue;

        const tentativeG = (gScore.get(currentKey) || 0) + 1;
        if (!openSet.has(neighborKey)) {
          openSet.add(neighborKey);
        } else if (tentativeG >= (gScore.get(neighborKey) || Infinity)) {
          continue;
        }

        cameFrom.set(neighborKey, currentKey);
        gScore.set(neighborKey, tentativeG);
        fScore.set(neighborKey, tentativeG + this.heuristic(neighbor, endNode));
      }
    }

    return null; // No path found
  }

  private worldToGrid(world: Vector3): Vector3 {
    return {
      x: Math.round(world.x / this.gridSize),
      y: Math.round(world.y / this.gridSize),
      z: Math.round(world.z / this.gridSize)
    };
  }

  private gridToWorld(grid: Vector3): Vector3 {
    return {
      x: grid.x * this.gridSize,
      y: grid.y * this.gridSize,
      z: grid.z * this.gridSize
    };
  }

  private gridKey(grid: Vector3): string {
    return `${grid.x},${grid.y},${grid.z}`;
  }

  private gridFromKey(key: string): Vector3 {
    const [x, y, z] = key.split(',').map(Number);
    return { x, y, z };
  }

  private getNeighbors(grid: Vector3): Vector3[] {
    const neighbors: Vector3[] = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        if (dx === 0 && dz === 0) continue;
        neighbors.push({ x: grid.x + dx, y: grid.y, z: grid.z + dz });
      }
    }
    return neighbors;
  }

  private heuristic(a: Vector3, b: Vector3): number {
    return Math.abs(a.x - b.x) + Math.abs(a.z - b.z);
  }

  getObstacles(): Obstacle[] {
    return [...this.obstacles];
  }
}

