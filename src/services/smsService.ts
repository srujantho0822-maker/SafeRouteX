import Twilio from 'twilio';

// Twilio configuration from environment variables
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '';

// Initialize Twilio client
const twilioClient = TWILIO_ACCOUNT_SID && TWILIO_AUTH_TOKEN 
  ? Twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN)
  : null;

export interface SMSOptions {
  to: string;
  body: string;
  from?: string;
}

export interface SMSResult {
  success: boolean;
  messageSid?: string;
  error?: string;
}

/**
 * Send SMS using Twilio
 */
export async function sendSMS(options: SMSOptions): Promise<SMSResult> {
  try {
    const message = await twilioClient.messages.create({
      to: options.to,
      body: options.body,
      from: options.from || TWILIO_PHONE_NUMBER,
    });

    console.log('✅ SMS sent successfully:', message.sid);
    return {
      success: true,
      messageSid: message.sid,
    };
  } catch (error: any) {
    console.error('❌ SMS sending failed:', error);
    return {
      success: false,
      error: error.message || 'Failed to send SMS',
    };
  }
}

/**
 * Send emergency SOS SMS
 */
export async function sendEmergencySMS(phoneNumber: string, userName: string, location: { lat: number; lng: number }, emergencyType: string = 'SOS'): Promise<SMSResult> {
  const message = `🚨 EMERGENCY ${emergencyType}: ${userName} needs immediate assistance!
  
Location: https://www.google.com/maps?q=${location.lat},${location.lng}
Coordinates: ${location.lat}, ${location.lng}

This is an automated emergency alert from SafeRouteX. Please respond immediately.`;

  return sendSMS({
    to: phoneNumber,
    body: message,
  });
}

/**
 * Send trip safety SMS
 */
export async function sendTripSafetySMS(phoneNumber: string, tripDetails: {
  userName: string;
  source: string;
  destination: string;
  estimatedTime: string;
  safetyScore: number;
}): Promise<SMSResult> {
  const message = `🛡️ SafeRouteX Trip Alert:
  
User: ${tripDetails.userName}
Route: ${tripDetails.source} → ${tripDetails.destination}
ETA: ${tripDetails.estimatedTime}
Safety Score: ${tripDetails.safetyScore}/100

Track location: https://www.google.com/maps?q=${tripDetails.source}

This is an automated safety notification from SafeRouteX.`;

  return sendSMS({
    to: phoneNumber,
    body: message,
  });
}

/**
 * Send incident report SMS
 */
export async function sendIncidentSMS(phoneNumber: string, incidentDetails: {
  reporter: string;
  location: string;
  type: string;
  description: string;
}): Promise<SMSResult> {
  const message = `⚠️ Incident Report from SafeRouteX:
  
Reporter: ${incidentDetails.reporter}
Location: ${incidentDetails.location}
Type: ${incidentDetails.type}
Description: ${incidentDetails.description}

Please verify and take appropriate action.`;

  return sendSMS({
    to: phoneNumber,
    body: message,
  });
}

/**
 * Send driver location SMS
 */
export async function sendDriverLocationSMS(phoneNumber: string, driverDetails: {
  driverName: string;
  driverPhone: string;
  currentLocation: string;
  eta: string;
}): Promise<SMSResult> {
  const message = `🚗 Driver Update from SafeRouteX:
  
Driver: ${driverDetails.driverName}
Phone: ${driverDetails.driverPhone}
Current Location: ${driverDetails.currentLocation}
ETA: ${driverDetails.eta}

Contact driver directly for any questions.`;

  return sendSMS({
    to: phoneNumber,
    body: message,
  });
}

/**
 * Test SMS functionality
 */
export async function testSMS(testNumber: string = '+9156876244'): Promise<SMSResult> {
  const testMessage = `🧪 SafeRouteX SMS Test - ${new Date().toLocaleString()}
  
This is a test message to verify SMS functionality.
If you receive this, the SMS service is working correctly!

Timestamp: ${new Date().toISOString()}
Service: SafeRouteX Emergency Alert System`;

  return sendSMS({
    to: testNumber,
    body: testMessage,
  });
}
