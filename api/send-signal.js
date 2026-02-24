import mongoose from 'mongoose';

const MONGO_URI = "mongodb+srv://zanta-mini:Akashkavindu12345@zanta-mini.x1s0cjc.mongodb.net/?appName=zanta-mini";

const SignalSchema = new mongoose.Schema({
    type: String,
    targetJid: String,
    serverId: String,
    emojiList: Array,
    createdAt: { type: Date, default: Date.now, expires: 60 }
}, { strict: false }); 

const Signal = mongoose.models.Signal || mongoose.model("Signal", SignalSchema);

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS'); // GET එකතු කළා
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();

    try {
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect(MONGO_URI);
        }

        // --- Session Count එක ලබා ගැනීම (GET Request) ---
        if (req.method === 'GET') {
            // "sessions" කියන collection එක කෙලින්ම access කරලා count එක ගන්නවා
            const sessionCount = await mongoose.connection.db.collection('sessions').countDocuments();
            return res.status(200).json({ success: true, count: sessionCount });
        }
        // -----------------------------------------------

        if (req.method !== 'POST') return res.status(405).json({ error: "Method not allowed" });
        
        const signalData = req.body;
        const newSignal = new Signal(signalData);
        await newSignal.save();
        
        return res.status(200).json({ success: true, message: "Strike Deployed Successfully" });
    } catch (error) {
        console.error("DB Error:", error);
        return res.status(500).json({ success: false, error: error.message });
    }
}
