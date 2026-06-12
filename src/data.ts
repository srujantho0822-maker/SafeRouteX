import { SafetyHub, Incident } from './types';

export interface CrimePoint {
  id: string;
  city: string;
  area: string;
  type: string;
  severity: number;
  location: { lat: number, lng: number };
  voicePrompt?: string;
  timestamp?: string;
}

export const SAFETY_DATA: SafetyHub[] = [
    // --- PUNE ---
    { name: "Pune City Police HQ", city: "Pune", type: "police", location: { lat: 18.52047, lng: 73.85662 }, phoneNumber: "020-26123825" },
    { name: "Chaturshringi Police Station", city: "Pune", type: "police", location: { lat: 18.53982, lng: 73.83334 }, phoneNumber: "020-25655335" },
    { name: "Shivajinagar Police Station", city: "Pune", type: "police", location: { lat: 18.53115, lng: 73.84451 }, phoneNumber: "020-25536263" },
    { name: "Kothrud Police Station", city: "Pune", type: "police", location: { lat: 18.50742, lng: 73.80775 }, phoneNumber: "020-25391515" },
    { name: "Hinjewadi Police Station", city: "Pune", type: "police", location: { lat: 18.59132, lng: 73.73891 }, phoneNumber: "020-22934622" },
    { name: "Hadapsar Police Station", city: "Pune", type: "police", location: { lat: 18.50248, lng: 73.92701 }, phoneNumber: "020-26996577" },
    { name: "Faraskhana Police Station", city: "Pune", type: "police", location: { lat: 18.5173, lng: 73.8549 }, phoneNumber: "020-24451000" },
    { name: "Swargate Police Station", city: "Pune", type: "police", location: { lat: 18.5018, lng: 73.8636 }, phoneNumber: "020-24441000" },
    { name: "Deccan Police Station", city: "Pune", type: "police", location: { lat: 18.5186, lng: 73.8415 }, phoneNumber: "020-25531000" },
    { name: "Mandai Police Chowki", city: "Pune", type: "police", location: { lat: 18.5134, lng: 73.8553 }, phoneNumber: "020-24451000" },
    { name: "Saras Baug Police Chowki", city: "Pune", type: "police", location: { lat: 18.5005, lng: 73.8525 }, phoneNumber: "020-24441000" },
    { name: "Viman Nagar Police Chowki", city: "Pune", type: "police", location: { lat: 18.5670, lng: 73.9145 }, phoneNumber: "020-26631000" },

    // --- KOLHAPUR ---
    { name: "Kolhapur City Police HQ", city: "Kolhapur", type: "police", location: { lat: 16.7050, lng: 74.2433 }, phoneNumber: "0231-2661555" },
    { name: "Shahupuri Police Station", city: "Kolhapur", type: "police", location: { lat: 16.7032, lng: 74.2331 }, phoneNumber: "0231-2651733" },
    { name: "Rajarampuri Police Station", city: "Kolhapur", type: "police", location: { lat: 16.6926, lng: 74.2454 }, phoneNumber: "0231-2521333" },
    { name: "Juna Rajwada Police Station", city: "Kolhapur", type: "police", location: { lat: 16.69411, lng: 74.22558 }, phoneNumber: "0231-2541333" },
    { name: "Laxmipuri Police Station", city: "Kolhapur", type: "police", location: { lat: 16.7011, lng: 74.2391 }, phoneNumber: "0231-2621333" },
    { name: "Cyber Police Chowki", city: "Kolhapur", type: "police", location: { lat: 16.7080, lng: 74.2500 }, phoneNumber: "0231-2661555" },
    { name: "Tarabai Park Police Chowki", city: "Kolhapur", type: "police", location: { lat: 16.7150, lng: 74.2450 }, phoneNumber: "0231-2651733" },

    // --- SANGLI ---
    { name: "Sangli City Police Station", city: "Sangli", type: "police", location: { lat: 16.85244, lng: 74.58149 }, phoneNumber: "0233-2373033" },
    { name: "Vishrambag Police Station", city: "Sangli", type: "police", location: { lat: 16.84365, lng: 74.60118 }, phoneNumber: "0233-2301133" },
    { name: "Miraj City Police Station", city: "Sangli", type: "police", location: { lat: 16.82218, lng: 74.64329 }, phoneNumber: "0233-2222333" },
    { name: "MIDC Kupwad Police Station", city: "Sangli", type: "police", location: { lat: 16.87102, lng: 74.61995 }, phoneNumber: "0233-2644333" },

    // --- SATARA ---
    { name: "Satara City Police Station", city: "Satara", type: "police", location: { lat: 17.68051, lng: 73.99148 }, phoneNumber: "0216-2233949" },
    { name: "Shahupuri Police Station (Satara)", city: "Satara", type: "police", location: { lat: 17.69502, lng: 74.00104 }, phoneNumber: "0216-2233333" },
    { name: "Satara Taluka Police", city: "Satara", type: "police", location: { lat: 17.68504, lng: 74.00502 }, phoneNumber: "0216-2232533" }
];

export const HISTORICAL_CRIMES: CrimePoint[] = [
    { id: "1662", timestamp: "2021-01-01 16:05:15", city: "Sangli", area: "Market Yard", type: "Theft", severity: 9, location: { lat: 16.859951, lng: 74.59046 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "1462", timestamp: "2021-01-01 22:05:06", city: "Satara", area: "Khambatki Ghat", type: "Poor Lighting", severity: 5, location: { lat: 18.016387, lng: 73.950413 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "3731", timestamp: "2021-01-02 00:14:32", city: "Pune", area: "Navale Bridge", type: "Harassment", severity: 6, location: { lat: 18.454775, lng: 73.83238 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2953", timestamp: "2021-01-03 09:44:43", city: "Pune", area: "Kothrud (Depot)", type: "Theft", severity: 1, location: { lat: 18.500886, lng: 73.809884 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "3659", timestamp: "2021-01-03 16:37:39", city: "Mumbai", area: "Juhu Beach", type: "Poor Lighting", severity: 10, location: { lat: 19.100792, lng: 72.824527 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "2636", timestamp: "2021-01-03 18:22:04", city: "Satara", area: "Khambatki Ghat", type: "Pothole", severity: 5, location: { lat: 18.016669, lng: 73.94955 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "2338", timestamp: "2021-01-04 18:03:13", city: "Pune", area: "Hinjewadi Ph-1", type: "Poor Lighting", severity: 1, location: { lat: 18.591877, lng: 73.738923 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "2958", timestamp: "2021-01-04 22:01:26", city: "Mumbai", area: "Eastern Express Highway (Kurla)", type: "Poor Lighting", severity: 1, location: { lat: 19.068635, lng: 72.874506 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "2526", timestamp: "2021-01-05 03:35:05", city: "Pune", area: "Navale Bridge", type: "Pothole", severity: 1, location: { lat: 18.455049, lng: 73.831814 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "2126", timestamp: "2021-01-05 07:54:13", city: "Pune", area: "Viman Nagar", type: "Harassment", severity: 4, location: { lat: 18.559418, lng: 73.909937 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2054", timestamp: "2021-01-05 09:43:30", city: "Pune", area: "Swargate", type: "Pothole", severity: 10, location: { lat: 18.499208, lng: 73.859759 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "4141", timestamp: "2021-01-06 15:56:08", city: "Sangli", area: "Vishrambag", type: "Pothole", severity: 8, location: { lat: 16.852917, lng: 74.580557 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "2808", timestamp: "2021-01-07 22:10:35", city: "Satara", area: "Wai Highway Crossing", type: "Accident-Prone Zone", severity: 9, location: { lat: 17.949514, lng: 73.960775 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "4421", timestamp: "2021-01-13 16:43:01", city: "Pune", area: "Katraj Tunnel", type: "Harassment", severity: 9, location: { lat: 18.39951, lng: 73.849778 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "5656", timestamp: "2021-01-15 07:11:22", city: "Mumbai", area: "Dharavi", type: "Theft", severity: 10, location: { lat: 19.04081, lng: 72.849019 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "4131", timestamp: "2021-01-16 17:30:54", city: "Mumbai", area: "Sion-Panvel Highway", type: "Poor Lighting", severity: 8, location: { lat: 19.048608, lng: 72.93052 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "2473", timestamp: "2021-02-07 11:53:49", city: "Sangli", area: "Sangli-Miraj Road", type: "Pothole", severity: 10, location: { lat: 16.839829, lng: 74.600041 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "4157", timestamp: "2021-06-03 16:19:00", city: "Mumbai", area: "Milan Subway", type: "Water Logging", severity: 9, location: { lat: 19.090001, lng: 72.840794 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "5881", timestamp: "2021-06-21 05:12:00", city: "Pune", area: "Hinjewadi Ph-1", type: "Water Logging", severity: 10, location: { lat: 18.590385, lng: 73.738227 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "5126", timestamp: "2021-05-12 19:31:46", city: "Satara", area: "Khambatki Ghat", type: "Accident-Prone Zone", severity: 8, location: { lat: 18.015241, lng: 73.949821 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "2988", timestamp: "2021-01-09 16:52:57", city: "Sangli", area: "Market Yard", type: "Theft", severity: 9, location: { lat: 16.860818, lng: 74.589761 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "3519", timestamp: "2021-01-09 20:23:22", city: "Sangli", area: "Gaonbhag", type: "Poor Lighting", severity: 5, location: { lat: 16.850489, lng: 74.569901 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "1720", timestamp: "2021-01-20 00:01:23", city: "Satara", area: "Powai Naka", type: "Theft", severity: 3, location: { lat: 17.680477, lng: 74.00078 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "5519", timestamp: "2021-01-20 02:25:29", city: "Pune", area: "Katraj Tunnel", type: "Theft", severity: 4, location: { lat: 18.400116, lng: 73.850377 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "2830", timestamp: "2021-01-21 20:19:53", city: "Mumbai", area: "Hindmata, Dadar", type: "Theft", severity: 3, location: { lat: 19.017339, lng: 72.843973 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "1351", timestamp: "2021-01-22 17:41:51", city: "Sangli", area: "Market Yard", type: "Poor Lighting", severity: 8, location: { lat: 16.860649, lng: 74.589999 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "3456", timestamp: "2021-01-22 17:45:24", city: "Satara", area: "Panchgani Ghat", type: "Theft", severity: 4, location: { lat: 17.919157, lng: 73.820584 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "5123", timestamp: "2021-01-23 21:56:40", city: "Satara", area: "Wai Highway Crossing", type: "Poor Lighting", severity: 5, location: { lat: 17.95086, lng: 73.960755 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "5295", timestamp: "2021-01-24 10:01:48", city: "Mumbai", area: "Western Express Highway (Bandra)", type: "Accident-Prone Zone", severity: 1, location: { lat: 19.058867, lng: 72.84414 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "3693", timestamp: "2021-01-24 10:14:16", city: "Pune", area: "Swargate", type: "Pothole", severity: 8, location: { lat: 18.500522, lng: 73.860463 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "2843", timestamp: "2021-01-26 06:58:17", city: "Satara", area: "Powai Naka", type: "Harassment", severity: 6, location: { lat: 17.680351, lng: 74.000956 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2557", timestamp: "2021-01-26 09:13:15", city: "Pune", area: "Navale Bridge", type: "Accident-Prone Zone", severity: 2, location: { lat: 18.455052, lng: 73.832792 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "3162", timestamp: "2021-01-26 22:43:49", city: "Sangli", area: "Vishrambag", type: "Poor Lighting", severity: 6, location: { lat: 16.852524, lng: 74.581373 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "3589", timestamp: "2021-01-28 22:54:01", city: "Mumbai", area: "Juhu Beach", type: "Pothole", severity: 7, location: { lat: 19.099179, lng: 72.825512 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "5733", timestamp: "2021-01-29 12:56:12", city: "Satara", area: "Powai Naka", type: "Pothole", severity: 6, location: { lat: 17.679589, lng: 74.000507 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "5189", timestamp: "2021-01-29 15:03:01", city: "Satara", area: "Panchgani Ghat", type: "Poor Lighting", severity: 5, location: { lat: 17.919231, lng: 73.819041 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "3445", timestamp: "2021-01-29 16:13:14", city: "Sangli", area: "Gaonbhag", type: "Poor Lighting", severity: 7, location: { lat: 16.849577, lng: 74.569503 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "3459", timestamp: "2021-01-29 17:10:55", city: "Pune", area: "Kothrud (Depot)", type: "Harassment", severity: 1, location: { lat: 18.499403, lng: 73.810281 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2413", timestamp: "2021-01-29 18:28:57", city: "Satara", area: "Wai Highway Crossing", type: "Accident-Prone Zone", severity: 10, location: { lat: 17.950263, lng: 73.960811 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "1472", timestamp: "2021-01-31 01:42:54", city: "Mumbai", area: "Sion-Panvel Highway", type: "Harassment", severity: 10, location: { lat: 19.048847, lng: 72.929048 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "5118", timestamp: "2021-01-31 14:36:13", city: "Pune", area: "Khadki", type: "Accident-Prone Zone", severity: 1, location: { lat: 18.560823, lng: 73.820156 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "1834", timestamp: "2021-01-31 17:33:50", city: "Sangli", area: "Gaonbhag", type: "Theft", severity: 1, location: { lat: 16.849305, lng: 74.570766 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "5939", timestamp: "2021-02-02 14:57:26", city: "Pune", area: "Hinjewadi Ph-1", type: "Accident-Prone Zone", severity: 10, location: { lat: 18.591937, lng: 73.738743 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "1887", timestamp: "2021-02-03 21:44:49", city: "Pune", area: "Khadki", type: "Harassment", severity: 1, location: { lat: 18.560258, lng: 73.820349 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2473-2", timestamp: "2021-02-07 11:53:49", city: "Sangli", area: "Sangli-Miraj Road", type: "Pothole", severity: 10, location: { lat: 16.839829, lng: 74.600041 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "3084", timestamp: "2021-02-07 13:37:17", city: "Mumbai", area: "Western Express Highway (Bandra)", type: "Harassment", severity: 7, location: { lat: 19.058203, lng: 72.845085 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "1407", timestamp: "2021-02-07 18:44:45", city: "Sangli", area: "Sangli-Miraj Road", type: "Accident-Prone Zone", severity: 9, location: { lat: 16.840633, lng: 74.599276 }, voicePrompt: "High accident risk, maintain safe distance." },
    { id: "3939", timestamp: "2021-02-07 23:17:41", city: "Satara", area: "Powai Naka", type: "Harassment", severity: 10, location: { lat: 17.679335, lng: 73.999853 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "5399", timestamp: "2021-02-08 15:51:45", city: "Mumbai", area: "Hindmata, Dadar", type: "Poor Lighting", severity: 2, location: { lat: 19.017267, lng: 72.843329 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "4032", timestamp: "2021-02-10 00:22:56", city: "Pune", area: "Swargate", type: "Theft", severity: 4, location: { lat: 18.499072, lng: 73.859668 }, voicePrompt: "High theft zone, keep windows rolled up." },
    { id: "5594", timestamp: "2021-02-10 10:45:28", city: "Sangli", area: "Market Yard", type: "Pothole", severity: 2, location: { lat: 16.859394, lng: 74.589259 }, voicePrompt: "Drive slowly, deep pothole ahead." },
    { id: "1758", timestamp: "2021-02-11 07:03:17", city: "Pune", area: "Swargate", type: "Harassment", severity: 1, location: { lat: 18.499714, lng: 73.859268 }, voicePrompt: "Stay in well-lit crowds, report suspicious activity." },
    { id: "2203", timestamp: "2021-02-11 21:05:56", city: "Pune", area: "Swargate", type: "Poor Lighting", severity: 8, location: { lat: 18.49916, lng: 73.860442 }, voicePrompt: "Stay alert, poorly lit area." },
    { id: "5183", timestamp: "2021-07-10 03:54:00", city: "Mumbai", area: "Dharavi", type: "Water Logging", severity: 8, location: { lat: 19.040232, lng: 72.849839 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "3799", timestamp: "2021-07-10 14:50:00", city: "Pune", area: "Khadki", type: "Water Logging", severity: 4, location: { lat: 18.559686, lng: 73.819066 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "5435", timestamp: "2021-07-11 10:59:00", city: "Pune", area: "Kothrud (Depot)", type: "Water Logging", severity: 1, location: { lat: 18.500209, lng: 73.810221 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "4993", timestamp: "2021-07-11 18:14:00", city: "Pune", area: "Navale Bridge", type: "Water Logging", severity: 4, location: { lat: 18.454377, lng: 73.832483 }, voicePrompt: "Heavy water logging, seek alternate route." },
    { id: "4357", timestamp: "2021-04-21 03:13:33", city: "Mumbai", area: "Sion-Panvel Highway", type: "Accident-Prone Zone", severity: 8, location: { lat: 19.04835, lng: 72.930397 }, voicePrompt: "High accident risk, maintain safe distance." }
];

export const INITIAL_INCIDENTS: Incident[] = [
    { id: "i1662", type: "crime", location: { lat: 16.8599, lng: 74.5904 }, description: "High theft zone in Sangli, keep windows rolled up.", isVerified: true, reporterId: "system", createdAt: new Date() },
    { id: "i1462", type: "crime", location: { lat: 17.6800, lng: 73.9900 }, description: "Stay alert in Satara, poorly lit area.", isVerified: true, reporterId: "system", createdAt: new Date() },
    { id: "i3731", type: "crime", location: { lat: 18.4547, lng: 73.8323 }, description: "Stay in well-lit crowds in Pune, report suspicious activity.", isVerified: true, reporterId: "system", createdAt: new Date() },
    { id: "i2054", type: "pothole", location: { lat: 18.4992, lng: 73.8597 }, description: "Pune: Drive slowly, deep pothole ahead.", isVerified: true, reporterId: "system", createdAt: new Date() },
    { id: "i2055", type: "crime", location: { lat: 16.7000, lng: 74.2300 }, description: "Kolhapur: Use main roads at night.", isVerified: true, reporterId: "system", createdAt: new Date() },
    { id: "i4141", type: "pothole", location: { lat: 16.8529, lng: 74.5805 }, description: "Sangli: Drive slowly, deep pothole ahead.", isVerified: true, reporterId: "system", createdAt: new Date() }
];
