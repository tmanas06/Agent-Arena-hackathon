import sqlite3 from 'sqlite3';
import { promisify } from 'util';
import path from 'path';
import fs from 'fs';

export interface Incident {
  id: string;
  type: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'fixing' | 'verifying' | 'resolved' | 'failed';
  location: string;
  description: string;
  created_at: string;
  resolved_at?: string;
  agent_plan?: string;
  remediation_action?: string;
  confidence_score?: number;
  blockchain_tx_hash?: string;
  blockchain_block_number?: number;
}

export interface RobotState {
  id: string;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
  battery_level: number;
  current_zone: string;
  status: 'idle' | 'navigating' | 'scanning' | 'executing' | 'charging' | 'error';
  sensor_health: {
    camera: boolean;
    depth: boolean;
    lidar: boolean;
  };
  last_update: string;
}

export interface AgentExecution {
  id: string;
  incident_id: string;
  stage: 'planning' | 'perception' | 'decision' | 'execution' | 'verification';
  action: string;
  result: string;
  confidence: number;
  timestamp: string;
  image_data?: string;
}

export class Database {
  private db: sqlite3.Database;

  constructor(dbPath: string = './data/field_engineer.db') {
    // Ensure data directory exists
    const dir = path.dirname(dbPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Database connection error:', err);
      } else {
        console.log('Connected to SQLite database');
        this.initializeSchema();
      }
    });
  }

  private async initializeSchema(): Promise<void> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;

    // Incidents table
    await run(`
      CREATE TABLE IF NOT EXISTS incidents (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        severity TEXT NOT NULL,
        status TEXT NOT NULL,
        location TEXT NOT NULL,
        description TEXT NOT NULL,
        created_at TEXT NOT NULL,
        resolved_at TEXT,
        agent_plan TEXT,
        remediation_action TEXT,
        confidence_score REAL,
        blockchain_tx_hash TEXT,
        blockchain_block_number INTEGER
      )
    `);

    // Robot state table
    await run(`
      CREATE TABLE IF NOT EXISTS robot_state (
        id TEXT PRIMARY KEY,
        position_x REAL NOT NULL,
        position_y REAL NOT NULL,
        position_z REAL NOT NULL,
        rotation_x REAL NOT NULL,
        rotation_y REAL NOT NULL,
        rotation_z REAL NOT NULL,
        battery_level REAL NOT NULL,
        current_zone TEXT NOT NULL,
        status TEXT NOT NULL,
        sensor_health TEXT NOT NULL,
        last_update TEXT NOT NULL
      )
    `);

    // Agent executions table
    await run(`
      CREATE TABLE IF NOT EXISTS agent_executions (
        id TEXT PRIMARY KEY,
        incident_id TEXT NOT NULL,
        stage TEXT NOT NULL,
        action TEXT NOT NULL,
        result TEXT NOT NULL,
        confidence REAL NOT NULL,
        timestamp TEXT NOT NULL,
        image_data TEXT,
        FOREIGN KEY (incident_id) REFERENCES incidents(id)
      )
    `);

    // Initialize default robot state
    const get = promisify(this.db.get.bind(this.db)) as (sql: string, params?: any[]) => Promise<any>;
    const existing = await get('SELECT id FROM robot_state WHERE id = ?', ['robot-1']);
    if (!existing) {
      await run(`
        INSERT INTO robot_state (
          id, position_x, position_y, position_z,
          rotation_x, rotation_y, rotation_z,
          battery_level, current_zone, status,
          sensor_health, last_update
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [
        'robot-1',
        0, 0, 0,  // position
        0, 0, 0,  // rotation
        100,      // battery
        'Zone A', // zone
        'idle',   // status
        JSON.stringify({ camera: true, depth: true, lidar: true }),
        new Date().toISOString()
      ]);
    }
  }

  async createIncident(incident: Omit<Incident, 'id' | 'created_at'>): Promise<string> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;
    const id = `incident-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const createdAt = new Date().toISOString();

      await run(`
      INSERT INTO incidents (
        id, type, severity, status, location, description,
        created_at, agent_plan, remediation_action, confidence_score,
        blockchain_tx_hash, blockchain_block_number
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      incident.type,
      incident.severity,
      incident.status,
      incident.location,
      incident.description,
      createdAt,
      incident.agent_plan || null,
      incident.remediation_action || null,
      incident.confidence_score || null,
      incident.blockchain_tx_hash || null,
      incident.blockchain_block_number || null
    ]);

    return id;
  }

  async getIncident(id: string): Promise<Incident | null> {
    const get = promisify(this.db.get.bind(this.db)) as (sql: string, params?: any[]) => Promise<any>;
    const row = await get('SELECT * FROM incidents WHERE id = ?', [id]);
    if (!row) return null;

    return {
      id: row.id,
      type: row.type,
      severity: row.severity,
      status: row.status,
      location: row.location,
      description: row.description,
      created_at: row.created_at,
      resolved_at: row.resolved_at || undefined,
      agent_plan: row.agent_plan || undefined,
      remediation_action: row.remediation_action || undefined,
      confidence_score: row.confidence_score || undefined,
      blockchain_tx_hash: row.blockchain_tx_hash || undefined,
      blockchain_block_number: row.blockchain_block_number || undefined
    };
  }

  async updateIncident(id: string, updates: Partial<Incident>): Promise<void> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.agent_plan !== undefined) {
      fields.push('agent_plan = ?');
      values.push(updates.agent_plan);
    }
    if (updates.remediation_action !== undefined) {
      fields.push('remediation_action = ?');
      values.push(updates.remediation_action);
    }
    if (updates.confidence_score !== undefined) {
      fields.push('confidence_score = ?');
      values.push(updates.confidence_score);
    }
    if (updates.resolved_at !== undefined) {
      fields.push('resolved_at = ?');
      values.push(updates.resolved_at);
    }
    if (updates.blockchain_tx_hash !== undefined) {
      fields.push('blockchain_tx_hash = ?');
      values.push(updates.blockchain_tx_hash);
    }
    if (updates.blockchain_block_number !== undefined) {
      fields.push('blockchain_block_number = ?');
      values.push(updates.blockchain_block_number);
    }

    if (fields.length === 0) return;

    values.push(id);
    await run(`UPDATE incidents SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  async getRobotState(): Promise<RobotState | null> {
    const get = promisify(this.db.get.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;
    const row = await get('SELECT * FROM robot_state WHERE id = ?', ['robot-1']);
    if (!row) return null;

    return {
      id: row.id,
      position: { x: row.position_x, y: row.position_y, z: row.position_z },
      rotation: { x: row.rotation_x, y: row.rotation_y, z: row.rotation_z },
      battery_level: row.battery_level,
      current_zone: row.current_zone,
      status: row.status,
      sensor_health: JSON.parse(row.sensor_health),
      last_update: row.last_update
    };
  }

  async updateRobotState(updates: Partial<RobotState>): Promise<void> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;
    const fields: string[] = [];
    const values: any[] = [];

    if (updates.position) {
      fields.push('position_x = ?', 'position_y = ?', 'position_z = ?');
      values.push(updates.position.x, updates.position.y, updates.position.z);
    }
    if (updates.rotation) {
      fields.push('rotation_x = ?', 'rotation_y = ?', 'rotation_z = ?');
      values.push(updates.rotation.x, updates.rotation.y, updates.rotation.z);
    }
    if (updates.battery_level !== undefined) {
      fields.push('battery_level = ?');
      values.push(updates.battery_level);
    }
    if (updates.current_zone !== undefined) {
      fields.push('current_zone = ?');
      values.push(updates.current_zone);
    }
    if (updates.status !== undefined) {
      fields.push('status = ?');
      values.push(updates.status);
    }
    if (updates.sensor_health !== undefined) {
      fields.push('sensor_health = ?');
      values.push(JSON.stringify(updates.sensor_health));
    }

    fields.push('last_update = ?');
    values.push(new Date().toISOString());
    values.push('robot-1');

    await run(`UPDATE robot_state SET ${fields.join(', ')} WHERE id = ?`, values);
  }

  async logExecution(execution: Omit<AgentExecution, 'id' | 'timestamp'>): Promise<string> {
    const run = promisify(this.db.run.bind(this.db)) as (sql: string, ...params: any[]) => Promise<any>;
    const id = `exec-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const timestamp = new Date().toISOString();

    await run(`
      INSERT INTO agent_executions (
        id, incident_id, stage, action, result, confidence, timestamp, image_data
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      id,
      execution.incident_id,
      execution.stage,
      execution.action,
      execution.result,
      execution.confidence,
      timestamp,
      execution.image_data || null
    ]);

    return id;
  }

  async getExecutions(incidentId: string): Promise<AgentExecution[]> {
    const all = promisify(this.db.all.bind(this.db)) as (sql: string, params?: any[]) => Promise<any[]>;
    const rows = await all('SELECT * FROM agent_executions WHERE incident_id = ? ORDER BY timestamp', [incidentId]) as any[];

    return rows.map((row: any) => ({
      id: row.id,
      incident_id: row.incident_id,
      stage: row.stage,
      action: row.action,
      result: row.result,
      confidence: row.confidence,
      timestamp: row.timestamp,
      image_data: row.image_data || undefined
    }));
  }

  async getAllIncidents(): Promise<Incident[]> {
    const all = promisify(this.db.all.bind(this.db)) as (sql: string, params?: any[]) => Promise<any[]>;
    const rows = await all('SELECT * FROM incidents ORDER BY created_at DESC') as any[];

    return rows.map((row: any) => ({
      id: row.id,
      type: row.type,
      severity: row.severity,
      status: row.status,
      location: row.location,
      description: row.description,
      created_at: row.created_at,
      resolved_at: row.resolved_at || undefined,
      agent_plan: row.agent_plan || undefined,
      remediation_action: row.remediation_action || undefined,
      confidence_score: row.confidence_score || undefined,
      blockchain_tx_hash: row.blockchain_tx_hash || undefined,
      blockchain_block_number: row.blockchain_block_number || undefined
    }));
  }

  close(): Promise<void> {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
}

