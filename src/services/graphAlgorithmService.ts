import type { Session } from "neo4j-driver";

export interface AlgorithmResult {
  nodeId: string;
  pagerank_score?: number;
  betweenness_score?: number;
  community_id?: number;
}

export class GraphAlgorithmError extends Error {
  constructor(public override message: string, public algorithmName: string) {
    super(message);
    this.name = "GraphAlgorithmError";
  }
}

/**
 * Creates a GDS in-memory projection of the entity graph.
 */
export async function projectGraph(session: Session, graphName: string): Promise<void> {
  try {
    // Check if graph already exists and drop it if it does
    await session.run(`
      CALL gds.graph.exists($graphName) YIELD exists
      WITH exists WHERE exists = true
      CALL gds.graph.drop($graphName) YIELD graphName AS droppedGraph
      RETURN droppedGraph
    `, { graphName });

    // Project the graph using Native projection
    await session.run(`
      CALL gds.graph.project(
        $graphName,
        'Entity',
        '*'
      )
    `, { graphName });
    console.log(`[GDS] 📈 Graph projected: ${graphName}`);
  } catch (err: any) {
    throw new GraphAlgorithmError(`Failed to project graph: ${err.message}`, "projectGraph");
  }
}

/**
 * Runs PageRank using gds.pageRank.stream, writing scores back as node property \`pagerank_score\`.
 */
export async function runPageRank(session: Session, graphName: string): Promise<void> {
  try {
    await session.run(`
      CALL gds.pageRank.stream($graphName)
      YIELD nodeId, score
      MATCH (n) WHERE id(n) = nodeId
      SET n.pagerank_score = score
    `, { graphName });
    console.log(`[GDS] 📊 PageRank completed on: ${graphName}`);
  } catch (err: any) {
    throw new GraphAlgorithmError(`Failed to run PageRank: ${err.message}`, "runPageRank");
  }
}

/**
 * Runs Betweenness Centrality using gds.betweenness.stream, writing scores back as \`betweenness_score\`.
 */
export async function runBetweenness(session: Session, graphName: string): Promise<void> {
  try {
    await session.run(`
      CALL gds.betweenness.stream($graphName)
      YIELD nodeId, score
      MATCH (n) WHERE id(n) = nodeId
      SET n.betweenness_score = score
    `, { graphName });
    console.log(`[GDS] 🌉 Betweenness completed on: ${graphName}`);
  } catch (err: any) {
    throw new GraphAlgorithmError(`Failed to run Betweenness: ${err.message}`, "runBetweenness");
  }
}

/**
 * Runs Louvain community detection using gds.louvain.stream, writing assignments as \`community_id\`.
 */
export async function runLouvain(session: Session, graphName: string): Promise<void> {
  try {
    await session.run(`
      CALL gds.louvain.stream($graphName)
      YIELD nodeId, communityId
      MATCH (n) WHERE id(n) = nodeId
      SET n.community_id = communityId
    `, { graphName });
    console.log(`[GDS] 🏘️ Louvain completed on: ${graphName}`);
  } catch (err: any) {
    throw new GraphAlgorithmError(`Failed to run Louvain: ${err.message}`, "runLouvain");
  }
}

/**
 * Fetches all three scores for a list of nodes.
 */
export async function getAlgorithmResults(session: Session, nodeNames: string[]): Promise<AlgorithmResult[]> {
  try {
    const result = await session.run(`
      MATCH (n:Entity)
      WHERE n.id IN $nodeNames
      RETURN n.id AS nodeId, 
             n.pagerank_score AS pagerank_score, 
             n.betweenness_score AS betweenness_score, 
             n.community_id AS community_id
    `, { nodeNames });

    return result.records.map(record => ({
      nodeId: record.get("nodeId"),
      pagerank_score: record.get("pagerank_score") || 0,
      betweenness_score: record.get("betweenness_score") || 0,
      community_id: record.get("community_id") || 0
    }));
  } catch (err: any) {
    throw new GraphAlgorithmError(`Failed to get algorithm results: ${err.message}`, "getAlgorithmResults");
  }
}
