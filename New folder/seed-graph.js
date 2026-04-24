/**
 * Seed script: Loads sample transcripts + graphs into Neo4j + Supabase.
 * Run: node src/scripts/seed-graph.js
 */
require('dotenv').config();
const { testConnection, createMeetingGraph } = require('../services/neo4j');
const { sampleTranscript, sampleGraphData } = require('../data/sample-transcript');
const { vitPuneTranscript, vitPuneMoM, VIT_MEETING_ID } = require('../data/vit-pune-transcript');
const { createClient } = require('@supabase/supabase-js');

const SAMPLE_MEETING_ID = '00000000-0000-4000-a000-000000000001';

async function seed() {
  console.log('🌱 Seeding MeetMind test data...\n');

  const neo4jOk = await testConnection();
  if (!neo4jOk) {
    console.warn('⚠️  Neo4j not available. Seeding Supabase only.\n');
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
  );

  // --- Meeting 1: India-Israel Defense ---
  const { data: existing1 } = await supabase.from('meetings').select('id').eq('id', SAMPLE_MEETING_ID).single();
  if (!existing1) {
    const { error } = await supabase.from('meetings').insert({
      id: SAMPLE_MEETING_ID,
      title: 'India-Israel Defense Cooperation Briefing',
      transcript: sampleTranscript,
      summary: 'Strategic briefing on India-Israel defense cooperation, Project Kavach, and geopolitical implications.',
      raw_mom: {
        title: 'India-Israel Defense Cooperation Briefing',
        participants: ['N. Modi', 'Netanyahu', 'Dr. R. Kumar', 'Amb. Shankar', 'Gen. V. Singh', 'F.S. Mehta'],
        executive_summary: 'Strategic briefing on the India-Israel Defense Cooperation Framework.',
        key_highlights: ['DRDO-IAI joint venture', 'Iron Dome integration', 'Desert Eagle exercise'],
        action_items: [
          { task: 'Coordinate Desert Eagle exercise', assignee: 'Gen. V. Singh', deadline: 'Nov 2026' },
          { task: 'Project Kavach Phase 2 proposal', assignee: 'Dr. R. Kumar', deadline: 'June 2026' },
        ],
        graph_data: sampleGraphData,
      },
      duration_seconds: 2700,
    });
    if (error) console.error('  Meeting 1 error:', error.message);
    else console.log('✅ Meeting 1: India-Israel Defense Cooperation');
  } else {
    console.log('ℹ️  Meeting 1 already exists');
  }

  // --- Meeting 2: VIT Pune Academic Review ---
  const { data: existing2 } = await supabase.from('meetings').select('id').eq('id', VIT_MEETING_ID).single();
  if (!existing2) {
    const { error } = await supabase.from('meetings').insert({
      id: VIT_MEETING_ID,
      title: vitPuneMoM.title,
      transcript: vitPuneTranscript,
      summary: vitPuneMoM.executive_summary,
      raw_mom: vitPuneMoM,
      duration_seconds: 3600,
    });
    if (error) console.error('  Meeting 2 error:', error.message);
    else console.log('✅ Meeting 2: VIT Pune Academic Review Board');
  } else {
    console.log('ℹ️  Meeting 2 already exists');
  }

  // Push graphs to Neo4j
  if (neo4jOk) {
    console.log('\n📊 Pushing graphs to Neo4j...');
    await createMeetingGraph(SAMPLE_MEETING_ID, sampleGraphData, 'India-Israel Defense Cooperation');
    await createMeetingGraph(VIT_MEETING_ID, vitPuneMoM.graph_data, vitPuneMoM.title);
    console.log('✅ Both graphs stored in Neo4j');
  }

  console.log('\n🎉 Seed complete!');
  if (neo4jOk) console.log('   Neo4j Browser: http://localhost:7474  (Run: MATCH (n) RETURN n)');
  process.exit(0);
}

seed().catch(err => { console.error('Seed error:', err); process.exit(1); });
