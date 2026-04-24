const neo4j = require('neo4j-driver');

let driver = null;

function getDriver() {
  if (!driver) {
    const uri = process.env.NEO4J_URI || 'bolt://localhost:7687';
    const user = process.env.NEO4J_USER || 'neo4j';
    const password = process.env.NEO4J_PASSWORD || 'password';
    driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }
  return driver;
}

async function testConnection() {
  try {
    const session = getDriver().session();
    await session.run('RETURN 1 AS n');
    await session.close();
    console.log('✅ Neo4j connected');
    return true;
  } catch (err) {
    console.warn('⚠️  Neo4j not available:', err.message);
    return false;
  }
}

async function createMeetingGraph(meetingId, graphData, meetingTitle) {
  if (!graphData?.nodes?.length) return;
  const session = getDriver().session();
  try {
    // Clear existing graph for this meeting
    await session.run('MATCH (n {meetingId: $mid}) DETACH DELETE n', { mid: meetingId });

    // Create Meeting node
    await session.run(
      'CREATE (m:Meeting {id: $mid, title: $title, meetingId: $mid, createdAt: datetime()})',
      { mid: meetingId, title: meetingTitle || 'Untitled' }
    );

    // Create entity nodes
    for (const node of graphData.nodes) {
      const d = node.data || node;
      const id = d.id || d.label;
      const label = d.label || id;
      const type = (d.type || d.group || 'Entity').toUpperCase();

      await session.run(
        `MERGE (n:Entity {entityId: $entityId})
         ON CREATE SET n.label = $label, n.type = $type, n.meetingId = $mid, n.createdAt = datetime()
         ON MATCH SET n.label = $label, n.type = $type
         WITH n
         MATCH (m:Meeting {id: $mid})
         MERGE (m)-[:CONTAINS]->(n)`,
        { entityId: `${meetingId}_${id}`, label, type, mid: meetingId }
      );
    }

    // Create relationship edges
    for (const edge of (graphData.edges || [])) {
      const d = edge.data || edge;
      const source = d.source;
      const target = d.target;
      const relLabel = (d.label || d.relationship || 'RELATED_TO').replace(/[^a-zA-Z0-9_]/g, '_').toUpperCase();

      await session.run(
        `MATCH (a:Entity {entityId: $srcId})
         MATCH (b:Entity {entityId: $tgtId})
         MERGE (a)-[r:${relLabel}]->(b)
         ON CREATE SET r.meetingId = $mid, r.label = $origLabel`,
        { srcId: `${meetingId}_${source}`, tgtId: `${meetingId}_${target}`, mid: meetingId, origLabel: d.label || relLabel }
      );
    }

    console.log(`✅ Graph stored for meeting ${meetingId}: ${graphData.nodes.length} nodes, ${(graphData.edges || []).length} edges`);
  } catch (err) {
    console.error('Neo4j createMeetingGraph error:', err.message);
  } finally {
    await session.close();
  }
}

async function getMeetingGraph(meetingId) {
  const session = getDriver().session();
  try {
    // Get nodes
    const nodesResult = await session.run(
      'MATCH (m:Meeting {id: $mid})-[:CONTAINS]->(n:Entity) RETURN n',
      { mid: meetingId }
    );
    const nodes = nodesResult.records.map(r => {
      const props = r.get('n').properties;
      return { id: props.entityId, label: props.label, type: props.type };
    });

    // Get edges
    const edgesResult = await session.run(
      `MATCH (m:Meeting {id: $mid})-[:CONTAINS]->(a:Entity)-[r]->(b:Entity)
       WHERE type(r) <> 'CONTAINS' AND b.meetingId = $mid
       RETURN a.entityId AS source, b.entityId AS target, type(r) AS relType, r.label AS label`,
      { mid: meetingId }
    );
    const edges = edgesResult.records.map(r => ({
      source: r.get('source'),
      target: r.get('target'),
      label: r.get('label') || r.get('relType'),
    }));

    return { nodes, edges };
  } catch (err) {
    console.error('Neo4j getMeetingGraph error:', err.message);
    return { nodes: [], edges: [] };
  } finally {
    await session.close();
  }
}

async function getAllEntities() {
  const session = getDriver().session();
  try {
    const result = await session.run(
      `MATCH (n:Entity)
       OPTIONAL MATCH (n)-[r]-(m:Entity)
       RETURN n, collect(DISTINCT {source: n.entityId, target: m.entityId, type: type(r), label: r.label}) AS rels`
    );
    const nodeMap = {};
    const edges = [];
    for (const record of result.records) {
      const props = record.get('n').properties;
      nodeMap[props.entityId] = { id: props.entityId, label: props.label, type: props.type, meetingId: props.meetingId };
      const rels = record.get('rels');
      for (const rel of rels) {
        if (rel.target && rel.type !== 'CONTAINS') {
          edges.push({ source: rel.source, target: rel.target, label: rel.label || rel.type });
        }
      }
    }
    return { nodes: Object.values(nodeMap), edges };
  } catch (err) {
    console.error('Neo4j getAllEntities error:', err.message);
    return { nodes: [], edges: [] };
  } finally {
    await session.close();
  }
}

module.exports = { testConnection, createMeetingGraph, getMeetingGraph, getAllEntities };
