import mongoose from 'mongoose';

const MONGO_URI = "mongodb+srv://zanta-mini:Akashkavindu12345@zanta-mini.x1s0cjc.mongodb.net/?appName=zanta-mini";

// --- [SCHEMAS] ---
const SignalSchema = new mongoose.Schema({
    type: String,
    targetJid: String,
    serverId: String,
    emojiList: Array,
    createdAt: { type: Date, default: Date.now, expires: 60 }
}, { strict: false });

const ChannelReactSchema = new mongoose.Schema({
    jid: { type: String, required: true, unique: true },
    enabled: { type: Boolean, default: true },
    addedAt: { type: Date, default: Date.now }
}, { collection: "channel_reacts" });

const Signal = mongoose.models.Signal || mongoose.model("Signal", SignalSchema);
const ChannelReact = mongoose.models.ChannelReact || mongoose.model("ChannelReact", ChannelReactSchema);

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS'); 
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();



    try {
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect(MONGO_URI);
        }

        const { action, jid } = req.query;
        // --- 1. GET Request 
        if (req.method === 'GET') {
            // (A) Session Count එක ගැනීම
            if (action === 'sessions') {
                // සෘජුවම MongoDB collection එකට access කරනවා
                const db = mongoose.connection.db;
                const sessionCount = await db.collection('sessions').countDocuments();
                return res.status(200).json({ success: true, count: sessionCount });
            }
            
            // (B) Channel List එක ගැනීම
            if (action === 'channels') {
                const channels = await ChannelReact.find({}).sort({ addedAt: -1 });
                return res.status(200).json({ success: true, channels });
            }
        }

        // --- 2. POST Request 
        if (req.method === 'POST') {
            if (action === 'addChannel') {
                const { channelJid } = req.body;
                if (!channelJid) return res.status(400).json({ error: "JID is required" });
                
                const newChannel = await ChannelReact.findOneAndUpdate(
                    { jid: channelJid },
                    { jid: channelJid, enabled: true },
                    { upsert: true, new: true }
                );
                return res.status(200).json({ success: true, message: "Channel Added Successfully", data: newChannel });
            }

            // (B) සාමාන්‍ය Signal
            const signalData = req.body;
            const newSignal = new Signal(signalData);
            await newSignal.save();
            return res.status(200).json({ success: true, message: "Strike Deployed Successfully" });
        }

        // --- 3. DELETE Request
        if (req.method === 'DELETE') {
            const { channelJid } = req.query;
            if (!channelJid) return res.status(400).json({ error: "JID is required" });

            await ChannelReact.deleteOne({ jid: channelJid });
            return res.status(200).json({ success: true, message: "Channel Removed Successfully" });
        }

        return res.status(405).json({ error: "Method not allowed" });

    } catch (error) {
        console.error("DB Error:", error);
        return res.status(500).json({ success: false, error: error.message });
    }
}
