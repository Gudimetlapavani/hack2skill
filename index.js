"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.broadcastIncident = exports.analyzeEmergency = void 0;
const genai_1 = require("@google/genai");
const admin = __importStar(require("firebase-admin"));
const https_1 = require("firebase-functions/https");
admin.initializeApp();
const db = admin.firestore();
const rtdb = admin.database();
const ai = new genai_1.GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });
const scoreBySeverity = {
    low: 30,
    medium: 60,
    high: 90,
};
exports.analyzeEmergency = (0, https_1.onCall)(async (request) => {
    const { message, location, language } = request.data;
    const prompt = `Classify this emergency and return strict JSON:
{
 "severity": "low|medium|high",
 "recommendedActions": ["..."],
 "anomalyDetected": true|false
}
Text: ${message}`;
    let severity = 'medium';
    let recommendedActions = ['Dispatch nearest responder', 'Keep caller connected'];
    let anomalyDetected = false;
    if (process.env.GEMINI_API_KEY) {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        try {
            const parsed = JSON.parse(response.text || '{}');
            severity = parsed.severity || severity;
            recommendedActions = parsed.recommendedActions || recommendedActions;
            anomalyDetected = Boolean(parsed.anomalyDetected);
        }
        catch {
            // Keep fallback classification when parsing fails.
        }
    }
    else {
        const msg = message.toLowerCase();
        if (msg.includes('fire') || msg.includes('accident') || msg.includes('unconscious'))
            severity = 'high';
        else if (msg.includes('suspicious') || msg.includes('injury'))
            severity = 'medium';
        else
            severity = 'low';
    }
    const priorityScore = scoreBySeverity[severity] + (anomalyDetected ? 8 : 0);
    return {
        message,
        severity,
        priorityScore,
        status: 'new',
        assignedTo: '',
        location,
        language,
        recommendedActions,
        anomalyDetected,
        timeline: [{ at: Date.now(), title: 'Alert created', by: 'guest-demo' }],
    };
});
exports.broadcastIncident = (0, https_1.onCall)(async (request) => {
    const { incidentId, severity, message } = request.data;
    await rtdb.ref(`alerts/${incidentId}`).set({
        incidentId,
        severity,
        message,
        at: Date.now(),
    });
    await db.collection('logs').add({
        incidentId,
        event: 'broadcast',
        severity,
        at: Date.now(),
    });
    try {
        await admin.messaging().send({
            topic: 'staff-alerts',
            notification: {
                title: `Emergency ${severity.toUpperCase()}`,
                body: message,
            },
            data: { incidentId, severity },
        });
    }
    catch {
        // FCM is optional for local demo.
    }
    return { ok: true };
});
