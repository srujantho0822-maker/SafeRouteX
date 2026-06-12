import nodemailer from "nodemailer";
import db from "./db";
import twilio from "twilio";

// 📧 Email Transporter (Gmail) - Create only when credentials are available
let transporter: nodemailer.Transporter | null = null;

function createEmailTransporter() {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.error("❌ Email credentials not configured:");
    console.error("   EMAIL_USER:", process.env.EMAIL_USER ? "✅ Set" : "❌ Missing");
    console.error("   EMAIL_PASS:", process.env.EMAIL_PASS ? "✅ Set" : "❌ Missing");
    return null;
  }

  try {
    const newTransporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    console.log("✅ Email transporter created successfully");
    return newTransporter;
  } catch (error: any) {
    console.error("❌ Failed to create email transporter:", error.message);
    return null;
  }
}

// Initialize transporter when needed
function getEmailTransporter() {
  if (!transporter) {
    transporter = createEmailTransporter();
  }
  return transporter;
}

// 📱 Twilio SMS Client
const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!
);

// 📱 Send SMS Alert
export async function sendSMSAlert(phoneNumber: string, trip: any) {
  try {
    // Check if Twilio credentials are configured
    if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
      console.error("❌ Twilio credentials not configured:");
      console.error("   TWILIO_ACCOUNT_SID:", process.env.TWILIO_ACCOUNT_SID ? "✅ Set" : "❌ Missing");
      console.error("   TWILIO_AUTH_TOKEN:", process.env.TWILIO_AUTH_TOKEN ? "✅ Set" : "❌ Missing");
      console.error("   TWILIO_PHONE_NUMBER:", process.env.TWILIO_PHONE_NUMBER ? "✅ Set" : "❌ Missing");
      return false;
    }

    console.log(`📱 Sending SMS to: ${phoneNumber}`);
    console.log(`📱 From: ${process.env.TWILIO_PHONE_NUMBER}`);
    
    const message = await twilioClient.messages.create({
      body: `🚨 SOS ALERT! User did NOT reach destination on time.

Trip ID: ${trip.id}
Route: ${trip.start_location} → ${trip.end_location}
Expected arrival: ${trip.expected_arrival_time}

Please check on the user immediately! - SafeRouteX`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: phoneNumber
    });

    console.log(`📱 SMS sent successfully to ${phoneNumber}`);
    console.log("📱 SMS SID:", message.sid);
    return true;
  } catch (error: any) {
    console.error(`❌ Failed to send SMS to ${phoneNumber}:`, error.message);
    console.error("❌ Full error:", error);
    return false;
  }
}

// ✅ Send SOS Email & SMS
export async function sendSOS(trip: any) {
  console.log("🚨 SOS TRIGGERED for trip:", trip.id);
  
  try {
    // 🛡️ Safe JSON parsing
    let contacts: string[] = [];
    try {
      contacts = JSON.parse(trip.sos_contacts || "[]");
      console.log("👥 SOS contacts parsed:", contacts);
    } catch {
      console.log("⚠️ Invalid SOS contacts format");
      return;
    }

    if (contacts.length === 0) {
      console.log("⚠️ No SOS contacts found, using default email");
      contacts = [process.env.EMAIL_USER];
    }

    // 📍 Google Maps link
    const mapLink =
      trip.current_lat && trip.current_lon
        ? `https://www.google.com/maps?q=${trip.current_lat},${trip.current_lon}`
        : "Location not available";

    console.log("📍 Map link:", mapLink);
    console.log("📧 Sending SOS to contacts:", contacts.length);

    // 📧 Send email to email addresses and 📱 SMS to phone numbers
    for (let contact of contacts) {
      console.log(`📋 Processing contact: ${contact}`);
      
      // Check if contact is a phone number (starts with +)
      if (contact.startsWith('+')) {
        console.log(`� Detected phone number: ${contact}`);
        await sendSMSAlert(contact, trip);
      } else if (contact.includes('@')) {
        console.log(`📧 Detected email address: ${contact}`);
        
        const emailTransporter = getEmailTransporter();
        if (!emailTransporter) {
          console.error("❌ Email transporter not available - skipping email to", contact);
          continue;
        }
        
        try {
          const info = await emailTransporter.sendMail({
            from: process.env.EMAIL_USER,
            to: contact,
            subject: "🚨 SOS Alert - SafeRouteX",
            text: `
🚨 SOS ALERT!

User did NOT reach destination on time.

🆔 Trip ID: ${trip.id}
📍 Start: ${trip.start_location}
🏁 End: ${trip.end_location}

📌 Last Known Location:
${mapLink}

⚠️ Please take action immediately.
          `,
          });

          console.log(`📧 SOS sent to ${contact}`);
          console.log("📧 Email response:", info.response);
        } catch (emailError: any) {
          console.error(`❌ SOS sending failed:`, emailError.message);
          console.error("❌ Error details:", emailError.message);
        }
      } else {
        console.log(`⚠️ Unknown contact format: ${contact}`);
      }
    }

    // 🔁 Prevent duplicate alerts
    db.prepare(`
      UPDATE trips 
      SET status = 'alert_sent' 
      WHERE id = ?
    `).run(trip.id);

    console.log("🗄️ Trip status updated to 'alert_sent'");

  } catch (err) {
    console.error("❌ SOS sending failed:", err);
    console.error("❌ Error details:", err.message);
  }
}

// ⏰ Check overdue trips (with buffer)
export async function checkOverdueTrips() {
  console.log("⏰ Checking for overdue trips...");

  try {
    // ⏱️ 10-minute buffer
    const bufferTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    console.log("🕐 Buffer time (trips before this are overdue):", bufferTime);

    // Debug: Show all trips first
    const allTrips = db.prepare(`SELECT * FROM trips`).all();
    console.log("📋 All trips in database:", allTrips.length);
    allTrips.forEach((trip: any) => {
      console.log(`  - Trip ${trip.id}: status=${trip.status}, expected=${trip.expected_arrival_time}`);
    });

    const trips = db.prepare(`
      SELECT * FROM trips 
      WHERE status = 'active'
      AND expected_arrival_time < ?
    `).all(bufferTime);

    console.log("🚨 Overdue trips found:", trips.length);

    for (let trip of trips) {
      console.log(`🚨 Processing overdue trip: ${trip.id}`);
      await sendSOS(trip);
    }

  } catch (err: any) {
    console.error("❌ Overdue trips check failed:", err.message);
  }
}

// 🎉 Send Arrival Notification Email
export async function sendArrivalNotification(trip: any) {
  try {
    console.log("🔧 sendArrivalNotification called for trip:", trip.id);
    console.log("📧 Email user configured:", process.env.EMAIL_USER);
    
    // 🛡️ Safe JSON parsing for contacts
    let contacts: string[] = [];
    try {
      contacts = JSON.parse(trip.sos_contacts || "[]");
      console.log("👥 Parsed contacts:", contacts);
    } catch {
      console.log("⚠️ Invalid SOS contacts format for arrival notification");
      return;
    }

    if (contacts.length === 0) {
      console.log("⚠️ No contacts found in trip, using self as recipient");
      contacts = [process.env.EMAIL_USER];
    }

    // 📍 Google Maps link for destination
    const destinationLink =
      trip.end_lat && trip.end_lon
        ? `https://www.google.com/maps?q=${trip.end_lat},${trip.end_lon}`
        : "Destination location not available";

    console.log("📍 Destination link:", destinationLink);

    // 📧 Send arrival notification to all contacts
    for (let email of contacts) {
      console.log(`📧 Sending email to: ${email}`);
      
      const info = await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: email,
        subject: "✅ Safe Arrival - SafeRouteX",
        text: `
✅ SAFE ARRIVAL NOTIFICATION!

User has successfully reached their destination.

🆔 Trip ID: ${trip.id}
📍 Start: ${trip.start_location}
🏁 End: ${trip.end_location}
⏰ Arrival Time: ${trip.actual_arrival_time || new Date().toLocaleString()}

📍 Destination Location:
${destinationLink}

🎉 The trip has been completed safely!
        `,
      });

      console.log(`📧 Email sent successfully to ${email}`);
      console.log("📧 Email response:", info.response);
    }

    // 🔁 Update trip status to completed (only if it's a real trip)
    if (trip.id && !trip.id.startsWith('test-trip-')) {
      db.prepare(`
        UPDATE trips 
        SET status = 'completed' 
        WHERE id = ?
      `).run(trip.id);
      console.log("🗄️ Trip status updated to completed");
    }

  } catch (err) {
    console.error("❌ Arrival notification sending failed:", err);
    console.error("❌ Error details:", err.message);
  }
}

// 🧪 Test arrival notification function
export async function testArrivalNotification() {
  try {
    console.log("🔧 Starting arrival notification test...");
    console.log("📧 Email user:", process.env.EMAIL_USER);
    
    // Create a mock trip for testing
    const mockTrip = {
      id: "test-trip-" + Date.now(),
      start_location: "Pune Station",
      end_location: "Mumbai Airport",
      end_lat: 19.0896,
      end_lon: 72.8656,
      actual_arrival_time: new Date().toISOString(),
      sos_contacts: JSON.stringify([process.env.EMAIL_USER]) // Send to self for testing
    };

    console.log("🚗 Mock trip created:", mockTrip.id);
    await sendArrivalNotification(mockTrip);
    console.log("✅ Test arrival notification sent successfully");
  } catch (err) {
    console.error("❌ Test arrival notification failed:", err);
  }
}

// 🧪 OPTIONAL: Test email function
export async function testEmail() {
  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: process.env.EMAIL_USER,
      subject: "✅ Test Email - SafeRouteX",
      text: "Nodemailer is working correctly 🚀",
    });

    console.log("✅ Test email sent successfully");
  } catch (err) {
    console.error("❌ Test email failed:", err);
  }
}
