import mongoose from 'mongoose';

const MONGO_URI = "mongodb+srv://feature-settings:Akashkavindu12345@feature-settings.stfrtvq.mongodb.net/?appName=feature-settings";

// --- 🔄 MULTI-DB SESSIONS FOR COUNTING ---
const SESSION_URIS = [
    "mongodb+srv://zanta-sessions:Akashkavindu12345@cluster0.likll89.mongodb.net/?appName=Cluster0",
    "mongodb+srv://zanta-sessions-2:Akashkavindu12345@zanta-mini-sessions-2.uymm0x7.mongodb.net/?appName=zanta-mini-sessions-2",
    "mongodb+srv://zanta-sessions-3:Akashkavindu12345@zanta-mini-sessions-3.bvs1rud.mongodb.net/?appName=zanta-mini-sessions-3",
    "mongodb+srv://zantatest_db_user:IhP16k8FuHWnHhhh@zanta-sessions-4.kzgvjly.mongodb.net/?appName=zanta-sessions-4"
];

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
    emojis: { type: [String], default: ["❤️", "💚", "🤍", "💙", "💛"] }, 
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
        // ප්‍රධාන කනෙක්ෂන් එක (Signals & Channel Reacts සඳහා)
        if (mongoose.connection.readyState !== 1) {
            await mongoose.connect(MONGO_URI);
        }

        const { action } = req.query;

        // --- 1. GET Request 
        if (req.method === 'GET') {
            
            // --- 📊 MULTI-DB SESSION COUNTING LOGIC ---
            if (action === 'sessions') {
                let totalSessions = 0;

                // ඩේටාබේස් 3ටම එකවර parallel ව සම්බන්ධ වී ගණන් කිරීම (Fast Performance)
                await Promise.all(SESSION_URIS.map(async (uri, index) => {
                    let tempConn;
                    try {
                        // ස්වාධීන තාවකාලික කනෙක්ෂන් එකක් සාදා ගැනීම
                        tempConn = await mongoose.createConnection(uri, {
                            serverSelectionTimeoutMS: 4000
                        }).asPromise();

                        const db = tempConn.db;
                        // 'sessions' collection එකේ documents ගණන සෙවීම
                        const count = await db.collection('sessions').countDocuments();
                        totalSessions += count;
                        
                        console.log(`🔹 DB ${index + 1} Count: ${count}`);
                    } catch (dbErr) {
                        console.error(`❌ Error counting DB ${index + 1}:`, dbErr.message);
                    } finally {
                        if (tempConn) {
                            await tempConn.close(); // මතකය ඉතිරි කර ගැනීමට කනෙක්ෂන් එක වසා දැමීම
                        }
                    }
                }));

                return res.status(200).json({ success: true, count: totalSessions });
            }
            
            if (action === 'channels') {
                const channels = await ChannelReact.find({}).sort({ addedAt: -1 });
                return res.status(200).json({ success: true, channels });
            }
        }

        // --- 2. POST Request 
        if (req.method === 'POST') {
            if (action === 'addChannel') {
                const { channelJid, emojiList } = req.body; 
                if (!channelJid) return res.status(400).json({ error: "JID is required" });
                
                const updateData = { jid: channelJid, enabled: true };
                if (emojiList && Array.isArray(emojiList) && emojiList.length > 0) {
                    updateData.emojis = emojiList;
                }

                const newChannel = await ChannelReact.findOneAndUpdate(
                    { jid: channelJid },
                    updateData,
                    { upsert: true, new: true }
                );
                return res.status(200).json({ success: true, message: "Channel Added Successfully", data: newChannel });
            }

            // (B) සාමාන්‍ය Signal (ප්‍රධාන MONGO_URI එකෙන්ම සිදු වේ)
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
