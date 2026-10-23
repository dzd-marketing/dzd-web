// import mongoose from 'mongoose';

// // ============================================================
// // 🔧 CONFIG
// // ============================================================
// const MONGO_URI = process.env.FEATURES_MONGO_URI || "mongodb+srv://feature-settings:Akashkavindu12345@feature-settings.stfrtvq.mongodb.net/?appName=feature-settings";
// const ADMIN_PASSWORD = process.env.DELETE_PASSWORD || "zanta12345";
// const USERS_PER_APP = 55; // එක App එකකට උපරිම bots

// // ============================================================
// // 📦 SCHEMAS
// // ============================================================
// const SignalSchema = new mongoose.Schema({
//     type: { type: String, required: true },
//     targetJid: { type: String, required: true },
//     serverId: { type: String, default: "100" },
//     emojiList: { type: [String], default: [] },
//     createdAt: { type: Date, default: Date.now }
// }, { strict: false, collection: "signals" }); // strict: false ලෙස තැබීමෙන් APP_ID_1... dynamic fields save වේ

// const ChannelReactSchema = new mongoose.Schema({
//     jid: { type: String, required: true, unique: true },
//     enabled: { type: Boolean, default: true },
//     emojis: { type: [String], default: ["❤️", "💚", "🤍", "💙", "💛"] }, 
//     addedAt: { type: Date, default: Date.now }
// }, { collection: "channel_reacts" });

// // Models
// const Signal = mongoose.models.Signal || mongoose.model("Signal", SignalSchema);
// const ChannelReact = mongoose.models.ChannelReact || mongoose.model("ChannelReact", ChannelReactSchema);

// // ============================================================
// // 🚀 HANDLER
// // ============================================================
// export default async function handler(req, res) {
//     // CORS
//     res.setHeader('Access-Control-Allow-Origin', '*');
//     res.setHeader('Access-Control-Allow-Methods', 'POST, GET, DELETE, OPTIONS'); 
//     res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-password');

//     if (req.method === 'OPTIONS') return res.status(200).end();

//     try {
//         // MongoDB Connection
//         if (mongoose.connection.readyState !== 1) {
//             await mongoose.connect(MONGO_URI);
//         }

//         const { action, password } = req.query;

//         // ============================================================
//         // 🔐 AUTH CHECK
//         // ============================================================
//         if (req.method !== 'GET') {
//             const providedPassword = password || req.headers['x-admin-password'];
//             if (providedPassword !== ADMIN_PASSWORD) {
//                 return res.status(401).json({ 
//                     success: false, 
//                     error: "Unauthorized: Invalid or missing password" 
//                 });
//             }
//         }

//         // ============================================================
//         // 1. GET Requests (Channels List)
//         // ============================================================
//         if (req.method === 'GET') {
//             if (action === 'channels') {
//                 const channels = await ChannelReact.find({}).sort({ addedAt: -1 });
//                 return res.status(200).json({ success: true, channels });
//             }
//             return res.status(400).json({ success: false, error: "Invalid action" });
//         }

//         // ============================================================
//         // 2. POST Requests
//         // ============================================================
//         if (req.method === 'POST') {
            
//             // --- (A) Send React Signal ---
//             if (!action) {
//                 const body = req.body || {};
//                 const type = body.type;
//                 const targetJid = body.targetJid;
//                 const serverId = body.serverId || "100";
//                 const emojiList = body.emojiList || [];
                
//                 // 🆕 Quantity fallback (selectedQuantity හෝ nodeCount)
//                 const selectedQuantity = parseInt(body.selectedQuantity || body.nodeCount) || 0;

//                 // Validation
//                 if (type !== 'react') {
//                     return res.status(400).json({ success: false, error: "Only 'react' type is supported" });
//                 }
//                 if (!targetJid || !String(targetJid).includes('whatsapp.com/channel/')) {
//                     return res.status(400).json({ success: false, error: "Invalid channel link" });
//                 }
//                 if (!selectedQuantity || selectedQuantity <= 0) {
//                     return res.status(400).json({ success: false, error: "Quantity required" });
//                 }

//                 // APP_ID Splitting (55 per app)
//                 const payload = {
//                     type: 'react',
//                     targetJid: String(targetJid).trim(),
//                     serverId: String(serverId),
//                     emojiList: Array.isArray(emojiList) ? emojiList : [],
//                 };

//                 let remaining = selectedQuantity;
//                 let appCounter = 1;
                
//                 while (remaining > 0) {
//                     const batch = Math.min(remaining, USERS_PER_APP);
//                     payload[`APP_ID_${appCounter}`] = batch; // Number ලෙස save වේ
//                     remaining -= batch;
//                     appCounter++;
//                 }

//                 const newSignal = new Signal(payload);
//                 await newSignal.save();

//                 return res.status(200).json({ 
//                     success: true, 
//                     message: "React Signal Sent Successfully",
//                     distributed: payload
//                 });
//             }

//             // --- (B) Add React Channel ---
//             if (action === 'addChannel') {
//                 const { channelJid, emojiList } = req.body; 
//                 if (!channelJid) return res.status(400).json({ success: false, error: "JID is required" });
                
//                 const updateData = { jid: channelJid, enabled: true };
//                 if (emojiList && Array.isArray(emojiList) && emojiList.length > 0) {
//                     updateData.emojis = emojiList;
//                 }

//                 const newChannel = await ChannelReact.findOneAndUpdate(
//                     { jid: channelJid },
//                     updateData,
//                     { upsert: true, new: true }
//                 );
//                 return res.status(200).json({ success: true, message: "Channel Added Successfully", data: newChannel });
//             }
//         }

//         // ============================================================
//         // 3. DELETE Request
//         // ============================================================
//         if (req.method === 'DELETE') {
//             const { channelJid } = req.query;
//             if (!channelJid) return res.status(400).json({ success: false, error: "JID is required" });

//             await ChannelReact.deleteOne({ jid: channelJid });
//             return res.status(200).json({ success: true, message: "Channel Removed Successfully" });
//         }

//         return res.status(405).json({ success: false, error: "Method not allowed" });

//     } catch (error) {
//         console.error("DB Error:", error);
//         return res.status(500).json({ success: false, error: error.message });
//     }
// }
