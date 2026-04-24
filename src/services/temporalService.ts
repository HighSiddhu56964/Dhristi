/**
 * Temporal Intelligence Service
 * 
 * Manages graph snapshots and historical versioning.
 * Allows "Time-Travel" by capturing the state of the Knowledge Graph at specific points.
 */

import { randomUUID } from "crypto";
import { getNeo4jSession } from "./neo4jService.js";
import type { KnowledgeGraph } from "../types/graph.js";

export interface GraphSnapshot {
  id: string;
  name: string;
  timestamp: string;
  nodeCount: number;
  edgeCount: number;
  description?: string;
}

/**
 * Capture the current state of the Neo4j graph as a named snapshot.
 */
export async function createSnapshot(name: string, description: string = ""): Promise<GraphSnapshot | null> {
  const session = getNeo4jSession();
  if (!session) return null;

  const snapshotId = randomUUID();
  const timestamp = new Date().toISOString();

  try {
    // 1. Create the Snapshot metadata node
    // 2. Link all current Entity nodes to this snapshot
    // 3. Store the state of relationships (this is harder in Cypher, so we store metadata)
    
    // For MVP Phase 4: We'll store the snapshot as a node and capture the counts.
    // In a full implementation, we'd copy the graph or use versioning properties.
    // Here we use a "Snapshot" node that links to entities existing at this time.
    
    const result = await session.run(
      `
      MATCH (n:Entity)
      WITH count(n) as nodeCount
      MATCH ()-[r]->()
      WITH nodeCount, count(r) as edgeCount
      CREATE (s:Snapshot {
        id: $id,
        name: $name,
        description: $description,
        timestamp: $timestamp,
        nodeCount: nodeCount,
        edgeCount: edgeCount
      })
      WITH s
      MATCH (e:Entity)
      CREATE (s)-[:INCLUDES_ENTITY]->(e)
      RETURN s
      `,
      {
        id: snapshotId,
        name,
        description,
        timestamp
      }
    );

    const s = result.records[0].get("s").properties;
    console.log(`[Temporal] 📸 Snapshot created: ${name} (${s.nodeCount} nodes)`);

    return {
      id: s.id,
      name: s.name,
      timestamp: s.timestamp,
      nodeCount: Number(s.nodeCount),
      edgeCount: Number(s.edgeCount),
      description: s.description
    };
  } catch (err) {
    console.error("[Temporal] ❌ Failed to create snapshot:", err);
    return null;
  } finally {
    await session.close();
  }
}

/**
 * List all available snapshots.
 */
export async function getSnapshots(): Promise<GraphSnapshot[]> {
  const session = getNeo4jSession();
  if (!session) return [];

  try {
    const result = await session.run(
      `MATCH (s:Snapshot) RETURN s ORDER BY s.timestamp DESC`
    );

    return result.records.map(record => {
      const s = record.get("s").properties;
      return {
        id: s.id,
        name: s.name,
        timestamp: s.timestamp,
        nodeCount: Number(s.nodeCount),
        edgeCount: Number(s.edgeCount),
        description: s.description
      };
    });
  } catch (err) {
    console.error("[Temporal] ❌ Failed to fetch snapshots:", err);
    return [];
  } finally {
    await session.close();
  }
}

/**
 * Get the graph state at a specific snapshot.
 * Note: For this MVP, we return entities linked to the snapshot.
 */
export async function getGraphAtSnapshot(snapshotId: string): Promise<KnowledgeGraph> {
  const session = getNeo4jSession();
  if (!session) return { nodes: [], edges: [] };

  try {
    // Fetch nodes linked to this snapshot
    const nodeResult = await session.run(
      `MATCH (s:Snapshot {id: $id})-[:INCLUDES_ENTITY]->(n:Entity) RETURN n`,
      { id: snapshotId }
    );

    const nodes = nodeResult.records.map(record => {
      const n = record.get("n").properties;
      return {
        id: n.id,
        label: n.label || n.id,
        type: n.type || "unknown",
        properties: {
          description: n.description || "",
          category: n.category || ""
        }
      };
    });

    const nodeIds = nodes.map(n => n.id);

    // Fetch relationships between these nodes
    const edgeResult = await session.run(
      `MATCH (a:Entity)-[r]->(b:Entity)
       WHERE a.id IN $ids AND b.id IN $ids
       RETURN a.id as source, b.id as target, type(r) as relationship, r.weight as weight, r.description as description`,
      { ids: nodeIds }
    );

    const edges = edgeResult.records.map(record => ({
      source: record.get("source"),
      target: record.get("target"),
      relationship: record.get("relationship").toLowerCase(),
      weight: Number(record.get("weight") || 0.5),
      description: record.get("description") || ""
    }));

    return { nodes, edges };
  } catch (err) {
    console.error("[Temporal] ❌ Failed to fetch graph at snapshot:", err);
    return { nodes: [], edges: [] };
  } finally {
    await session.close();
  }
}
