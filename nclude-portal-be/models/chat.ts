import mongoose, { Schema, Document } from 'mongoose';
import { v4 as uuidv4 } from 'uuid';

const messageSchema = new mongoose.Schema({
    text: {
        type: String,
        required: true
    },
    fromUser: {
        type: Boolean,
        required: true
    },
    timestamp: {
        type: Date,
        default: Date.now
    }
});

const infoChatSessionSchema = new mongoose.Schema({
    userId: {
        type: String,
        ref: 'User',
        required: true
    },
    sessionId: {
        type: String,
        required: true,
        unique: true
    },
    threadId: {
        type: String,
        required: false
    },
    messages: [messageSchema],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

const jobChatSessionSchema = new mongoose.Schema({
    userId: {
        type: String,
        ref: 'User',
        required: true
    },
    sessionId: {
        type: String,
        required: true,
        unique: true
    },
    threadId: {
        type: String,
        required: false
    },
    messages: [messageSchema],
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

const InfoChatSession = mongoose.model('ChatSession', infoChatSessionSchema);
const JobChatSession = mongoose.model('JobChatSession', jobChatSessionSchema);
const Message = mongoose.model('Message', messageSchema);

export { InfoChatSession, JobChatSession, Message };