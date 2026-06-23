import admin from "firebase-admin";
import fs from "fs";

setTimeout(() => {
  console.log("TIMEOUT ACCESSED: Script execution took too long.");
  process.exit(1);
}, 6000);

async function verify() {
  console.log("=== FIRESTORE ADMIN VERIFICATION ===");
  
  const raw = fs.readFileSync("firebase-applet-config.json", "utf-8");
  const config = JSON.parse(raw);

  const projectId = config.projectId;

  console.log(`Firestore Project ID: ${projectId}`);
  console.log(`Firestore Database ID: (default)`);

  // Initialize Admin SDK
  if (admin.apps.length === 0) {
    admin.initializeApp({
      projectId: projectId,
    });
  }
  const db = admin.firestore();

  const testEmail = `production-test-${Date.now()}@example.com`;
  const docRef = db.collection("newsletter_subscribers").doc(testEmail);

  try {
    console.log(`\n1. Creating subscriber in Firestore at path: projects/${projectId}/databases/(default)/documents/newsletter_subscribers/${testEmail}`);
    
    // Perform write
    await docRef.set({
      email: testEmail,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      submittedAt: new Date().toISOString(),
      source: "Production Verification Tool"
    });
    console.log("-> Real Firestore WRITING succeeded!");

    // Perform read
    console.log(`\n2. Reading document with ID: '${testEmail}'`);
    const snap = await docRef.get();
    if (snap.exists) {
      console.log("-> Real Firestore READING succeeded!");
      console.log("   Document ID  :", snap.id);
      console.log("   Document Path:", `newsletter_subscribers/${snap.id}`);
      console.log("   Document Data:", JSON.stringify(snap.data(), null, 2));
    } else {
      console.error("-> Document not found!");
      process.exit(1);
    }

    // Retrieve count
    console.log("\n3. Retrieving total subscriber list from Firestore...");
    const collSnap = await db.collection("newsletter_subscribers").get();
    console.log("   Total Subscriber count in Firestore:", collSnap.size);

    console.log("\n=== PERSISTENCE SUCCESSFUL (Real Firestore Only) ===");
    process.exit(0);
  } catch (err: any) {
    console.error("ERROR OCCURRED:", err.message);
    process.exit(1);
  }
}

verify().catch(err => {
  console.error("FATAL ERROR:", err);
  process.exit(1);
});
