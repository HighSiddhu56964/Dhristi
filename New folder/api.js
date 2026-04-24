const express = require('express');
const multer = require('multer');
const os = require('os');
const path = require('path');
const {
  handleAudioUpload,
  handleSummarize,
  handleListMeetings,
  handleSearchMeetings,
  handleMeetingStats,
  handleGetProfile,
  handleUpdateProfile,
  handleDeleteProfile,
  handleGetSettings,
  handleUpdateSettings,
  handleGetMeetingGraph,
  handleGetAllEntities,
  handleCreateMeetingGraph,
  handleChatWithTranscript,
  handleDiarize
} = require('../controllers/uploadController');

const router = express.Router();
const upload = multer({ dest: path.join(os.tmpdir(), 'mom_uploads') });

// Existing
router.post('/recordings/upload', upload.single('audio'), handleAudioUpload);
router.post('/summarize', handleSummarize);

// AI Features
router.post('/chat', handleChatWithTranscript);
router.post('/diarize', handleDiarize);

// Meetings
router.get('/meetings', handleListMeetings);
router.get('/meetings/search', handleSearchMeetings);
router.get('/meetings/stats', handleMeetingStats);

// Get single meeting (for transcript viewer)
router.get('/meetings/:meetingId', async (req, res) => {
  try {
    const supabase = require('../config/supabase');
    const { data, error } = await supabase.from('meetings').select('*').eq('id', req.params.meetingId).single();
    if (error) throw error;
    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Profile
router.get('/profile/:userId', handleGetProfile);
router.put('/profile/:userId', handleUpdateProfile);
router.delete('/profile/:userId', handleDeleteProfile);

// Settings
router.get('/settings/:userId', handleGetSettings);
router.put('/settings/:userId', handleUpdateSettings);

// Knowledge Graph
router.get('/graph/entities', handleGetAllEntities);
router.get('/graph/:meetingId', handleGetMeetingGraph);
router.post('/graph/:meetingId', handleCreateMeetingGraph);

// Health check
router.get('/health', (req, res) => res.json({ status: 'ok' }));

module.exports = router;


