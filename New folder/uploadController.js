const { transcribeAudio } = require('../services/whisper');
const { generateMoM } = require('../services/ollama');
const supabase = require('../config/supabase');
const { createMeetingGraph, getMeetingGraph, getAllEntities } = require('../services/neo4j');
const axios = require('axios');

exports.handleAudioUpload = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No audio file provided' });
    const audioPath = req.file.path;
    console.log('Received audio, starting transcription...');
    const transcript = await transcribeAudio(audioPath);
    console.log('Transcription complete:', transcript.substring(0, 50) + '...');
    res.json({ success: true, transcript });
  } catch (error) {
    console.error('Upload Error:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.handleSummarize = async (req, res) => {
  try {
    const { transcript } = req.body;
    if (!transcript) return res.status(400).json({ error: 'No transcript provided' });
    console.log('Starting summarization...');
    const momData = await generateMoM(transcript);
    console.log('MoM Generated successfully');

    if (supabase) {
      try {
        // Estimate duration based on word count (avg 150 wpm)
        const words = transcript.split(/\s+/).length;
        const duration_seconds = Math.round((words / 150) * 60) || 60;

        const { data: inserted, error: dbError } = await supabase.from('meetings').insert([{
          title: momData.title || 'Untitled Meeting',
          transcript: transcript,
          summary: momData.executive_summary || '',
          raw_mom: momData,
          duration_seconds: duration_seconds,
          created_at: momData.date_time || new Date().toISOString()
        }]).select().single();
        if (dbError) console.error('Supabase DB Warning:', dbError.message);
        else {
          console.log('Meeting stored in database successfully.');
          // Auto-push graph_data to Neo4j
          if (momData.graph_data && inserted?.id) {
            createMeetingGraph(inserted.id, momData.graph_data, momData.title).catch(e => console.warn('Neo4j push warning:', e.message));
          }
        }
      } catch (dbErr) {
        console.error('Supabase DB Execution Error:', dbErr.message);
      }
    }
    res.json({ success: true, mom: momData });
  } catch (error) {
    console.error('Summarize Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: List all meetings ---
exports.handleListMeetings = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { fromDate, toDate } = req.query;
    let query = supabase.from('meetings').select('*').order('created_at', { ascending: false });
    if (fromDate) query = query.gte('created_at', fromDate);
    if (toDate) query = query.lte('created_at', toDate);
    const { data, error } = await query.limit(50);
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    console.error('List Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Search meetings ---
exports.handleSearchMeetings = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { q, fromDate, toDate } = req.query;
    let query = supabase.from('meetings').select('*').order('created_at', { ascending: false });
    if (q) query = query.or(`transcript.ilike.%${q}%,title.ilike.%${q}%`);
    if (fromDate) query = query.gte('created_at', fromDate);
    if (toDate) query = query.lte('created_at', toDate);
    const { data, error } = await query.limit(50);
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    console.error('Search Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Meeting stats ---
exports.handleMeetingStats = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { data: all, error } = await supabase.from('meetings').select('id, created_at');
    if (error) throw error;
    const total = all ? all.length : 0;
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    const thisWeek = all ? all.filter(m => new Date(m.created_at) >= weekAgo).length : 0;
    const lastWeek = all ? all.filter(m => { const d = new Date(m.created_at); return d >= twoWeeksAgo && d < weekAgo; }).length : 0;
    const weeklyChange = lastWeek > 0 ? Math.round(((thisWeek - lastWeek) / lastWeek) * 100) : (thisWeek > 0 ? 100 : 0);
    const totalDuration = all ? all.reduce((acc, m) => acc + (m.duration_seconds || 0), 0) : 0;
    res.json({ success: true, stats: { total, thisWeek, weeklyChange, totalDuration } });
  } catch (error) {
    console.error('Stats Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Get user profile ---
exports.handleGetProfile = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { userId } = req.params;
    const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
    if (error) throw error;
    res.json({ success: true, profile: data });
  } catch (error) {
    console.error('Profile Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Update user profile ---
exports.handleUpdateProfile = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { userId } = req.params;
    const { full_name, phone_number } = req.body;
    const { data, error } = await supabase.from('profiles').update({ full_name, phone_number }).eq('id', userId).select().single();
    if (error) throw error;
    res.json({ success: true, profile: data });
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Delete user profile and related data ---
exports.handleDeleteProfile = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { userId } = req.params;
    // Delete settings
    await supabase.from('user_settings').delete().eq('id', userId);
    // Delete profile
    await supabase.from('profiles').delete().eq('id', userId);
    res.json({ success: true, message: 'Account data deleted' });
  } catch (error) {
    console.error('Delete Profile Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Get user settings ---
exports.handleGetSettings = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { userId } = req.params;
    const { data, error } = await supabase.from('user_settings').select('*').eq('id', userId).single();
    if (error && error.code === 'PGRST116') {
      // No settings row yet — create default
      const { data: newData, error: insertErr } = await supabase.from('user_settings').insert([{ id: userId }]).select().single();
      if (insertErr) throw insertErr;
      return res.json({ success: true, settings: newData });
    }
    if (error) throw error;
    res.json({ success: true, settings: data });
  } catch (error) {
    console.error('Settings Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- NEW: Update user settings ---
exports.handleUpdateSettings = async (req, res) => {
  try {
    if (!supabase) return res.status(500).json({ error: 'Database not configured' });
    const { userId } = req.params;
    const updates = { ...req.body, updated_at: new Date().toISOString() };
    const { data, error } = await supabase.from('user_settings').upsert({ id: userId, ...updates }).select().single();
    if (error) throw error;
    res.json({ success: true, settings: data });
  } catch (error) {
    console.error('Update Settings Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- Knowledge Graph API ---
exports.handleGetMeetingGraph = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const graph = await getMeetingGraph(meetingId);
    res.json({ success: true, graph });
  } catch (error) {
    console.error('Graph Error:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.handleGetAllEntities = async (req, res) => {
  try {
    const graph = await getAllEntities();
    res.json({ success: true, graph });
  } catch (error) {
    console.error('Graph Error:', error);
    res.status(500).json({ error: error.message });
  }
};

exports.handleCreateMeetingGraph = async (req, res) => {
  try {
    const { meetingId } = req.params;
    const { graphData, title } = req.body;
    if (!graphData) return res.status(400).json({ error: 'graphData is required' });
    await createMeetingGraph(meetingId, graphData, title);
    res.json({ success: true, message: 'Graph created' });
  } catch (error) {
    console.error('Graph Error:', error);
    res.status(500).json({ error: error.message });
  }
};

// --- AI Chat: Ask questions about a transcript ---
exports.handleChatWithTranscript = async (req, res) => {
  try {
    const { meetingId, question } = req.body;
    if (!question) return res.status(400).json({ error: 'question is required' });

    let transcript = '';
    if (meetingId && supabase) {
      const { data } = await supabase.from('meetings').select('transcript, title, raw_mom').eq('id', meetingId).single();
      if (data) transcript = data.transcript;
    }
    if (!transcript) return res.status(404).json({ error: 'Meeting transcript not found' });

    const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      return res.json({ success: true, answer: `Based on the meeting transcript, here is a simulated answer to: "${question}". (Set GROQ_API_KEY for real AI answers.)` });
    }

    const isGroq = apiKey.startsWith('gsk_');
    const url = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
    const model = isGroq ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';

    const response = await axios.post(url, {
      model,
      messages: [
        { role: 'system', content: 'You are an AI assistant analyzing a meeting transcript. Answer the user\'s question based ONLY on the transcript content. Be concise and cite specific parts. If the answer is not in the transcript, say so.' },
        { role: 'user', content: `Transcript:\n${transcript}\n\nQuestion: ${question}` },
      ],
    }, { headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' } });

    res.json({ success: true, answer: response.data.choices[0].message.content });
  } catch (error) {
    console.error('Chat Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
};

// --- Speaker Diarization ---
exports.handleDiarize = async (req, res) => {
  try {
    const { meetingId } = req.body;
    if (!meetingId) return res.status(400).json({ error: 'meetingId is required' });

    const { data } = await supabase.from('meetings').select('transcript, raw_mom').eq('id', meetingId).single();
    if (!data) return res.status(404).json({ error: 'Meeting not found' });

    // Check if raw_mom already has speaker data
    if (data.raw_mom?.speakers?.length) {
      return res.json({ success: true, speakers: data.raw_mom.speakers, segments: extractSpeakerSegments(data.transcript) });
    }

    // Check if transcript has [Speaker:] tags
    if (data.transcript.includes('[Speaker:')) {
      const segments = extractSpeakerSegments(data.transcript);
      const speakerMap = {};
      segments.forEach(s => { speakerMap[s.speaker] = (speakerMap[s.speaker] || 0) + 1; });
      const speakers = Object.entries(speakerMap).map(([name, count]) => ({ name, role: 'Participant', segments: count }));
      return res.json({ success: true, speakers, segments });
    }

    const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
      return res.json({ success: true, speakers: [{ name: 'Speaker 1', role: 'Participant', segments: 1 }], segments: [{ speaker: 'Speaker 1', text: data.transcript }] });
    }

    const isGroq = apiKey.startsWith('gsk_');
    const url = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
    const model = isGroq ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';

    const response = await axios.post(url, {
      model,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'Analyze the meeting transcript. Identify speakers. Return JSON: { "speakers": [{ "name": "...", "role": "...", "segments": N }], "segments": [{ "speaker": "Name", "text": "what they said" }] }' },
        { role: 'user', content: data.transcript },
      ],
    }, { headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' } });

    const result = JSON.parse(response.data.choices[0].message.content);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Diarize Error:', error.response?.data || error.message);
    res.status(500).json({ error: error.message });
  }
};

function extractSpeakerSegments(transcript) {
  const segments = [];
  const lines = transcript.split('\n');
  let currentSpeaker = 'Unknown';
  let currentText = '';
  for (const line of lines) {
    const match = line.match(/^\[Speaker:\s*(.+?)\]/);
    if (match) {
      if (currentText.trim()) segments.push({ speaker: currentSpeaker, text: currentText.trim() });
      currentSpeaker = match[1];
      currentText = '';
    } else {
      currentText += line + ' ';
    }
  }
  if (currentText.trim()) segments.push({ speaker: currentSpeaker, text: currentText.trim() });
  return segments;
}
