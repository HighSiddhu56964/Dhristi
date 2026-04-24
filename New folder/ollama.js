const axios = require('axios');
require('dotenv').config();

exports.generateMoM = async (transcript) => {
    const prompt = `You are an executive assistant generating Minutes of Meeting. Based on the following transcript, create a structured JSON MoM. 
        It MUST be valid JSON with the following schema:
        {
            "title": "Short Meeting Title",
            "date_time": "Current ISO Date",
            "participants": ["Name1", "Name2"],
            "executive_summary": "1 paragraph summary",
            "key_points": ["point1", "point2", "point3"],
            "decisions_made": ["decision1", "decision2"],
            "action_items": [{"task": "description", "owner": "Name or Unassigned", "deadline": "date or ASAP"}],
            "risks_concerns": ["risk1"],
            "graph_data": {
                "nodes": [{"data": {"id": "node1", "label": "Label"}}],
                "edges": [{"data": {"source": "node1", "target": "node2", "label": "relationship"}}]
            }
        }
        
        Transcript: ${transcript}`;

    try {
        const apiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY;
        if (!apiKey || apiKey === 'YOUR_API_KEY_HERE') {
            console.log('API_KEY not found. Providing fast mock JSON MoM for demo so the Dashboard resolves instantly...');
            return new Promise(resolve => setTimeout(() => resolve({
                title: "Project Kickoff",
                date_time: new Date().toISOString(),
                participants: ["Alice", "Team"],
                executive_summary: "Initial kickoff meeting to discuss the basic project architecture and determine key responsibilities. The team recognized that API keys are missing.",
                key_points: ["Frontend uses Vite", "Ensure CORS is handled correctly", "Graph view is vital"],
                decisions_made: ["Use Mock Data if no API key is specified to prevent system hanging"],
                action_items: [
                    { task: "Add GROQ_API_KEY to backend .env for real results", owner: "User", deadline: "ASAP" },
                    { task: "Implement Graph Rendering", owner: "Frontend Team", deadline: "Friday" }
                ],
                risks_concerns: ["System is operating in fast-fallback mode without valid API keys"],
                graph_data: {
                    nodes: [
                        { data: { id: "user", label: "User" } },
                        { data: { id: "api", label: "Groq API" } },
                        { data: { id: "ui", label: "Premium UI" } }
                    ],
                    edges: [
                        { data: { source: "user", target: "api", label: "configures" } },
                        { data: { source: "api", target: "ui", label: "powers" } }
                    ]
                }
            }), 1000));
        }

        console.log('Connecting to ultra-fast cloud LLM...');
        const isGroq = apiKey.startsWith('gsk_');
        const baseUrl = isGroq ? 'https://api.groq.com/openai/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions';
        const modelTarget = isGroq ? 'llama-3.3-70b-versatile' : 'gpt-4o-mini';

        const response = await axios.post(baseUrl, {
            model: modelTarget,
            messages: [{ role: "user", content: prompt }],
            response_format: { type: "json_object" }
        }, {
            headers: {
                'Authorization': `Bearer ${apiKey}`,
                'Content-Type': 'application/json'
            }
        });
        
        return JSON.parse(response.data.choices[0].message.content);
    } catch (error) {
        console.error('LLM API Error:', error.response?.data || error.message);
        return {
           title: "Error Generating MoM",
           date_time: new Date().toISOString(),
           participants: [],
           executive_summary: "An error occurred with the Cloud Provider API.",
           key_points: [error.message],
           decisions_made: [],
           action_items: [],
           risks_concerns: [],
           graph_data: { nodes: [], edges: [] }
        }
    }
};
