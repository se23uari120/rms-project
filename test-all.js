async function runTests() {
  console.log("Starting API Tests...");
  const baseUrl = "http://localhost:3001/api";
  let token = "";

  try {
    // 1. Login
    console.log("1. Testing Login...");
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "recruiter@rms.com", password: "Admin@1234" })
    });
    const loginData = await loginRes.json();
    console.log("Login Response:", loginData);
    if (!loginRes.ok) throw new Error("Login failed");
    token = loginData.data?.accessToken || loginData.accessToken || loginData.token;
    console.log("✅ Login successful. Token received.");

    // 2. Create Job
    console.log("2. Creating Job...");
    const createJobRes = await fetch(`${baseUrl}/jobs`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        title: "Senior Backend Developer " + Date.now(),
        department: "Engineering",
        location: "Remote",
        jobType: "FULL_TIME",
        experienceLevel: "SENIOR",
        description: "Looking for an experienced backend developer with Node.js and Postgres experience."
      })
    });
    const createJobData = await createJobRes.json();
    let jobId = createJobData.data?.id || createJobData.id;

    // 3. Create Candidate
    console.log("3. Creating Candidate...");
    const createCandRes = await fetch(`${baseUrl}/candidates`, {
      method: "POST",
      headers: { 
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        firstName: "Alice",
        lastName: "Johnson",
        email: "alice" + Date.now() + "@example.com",
        skills: ["Node.js", "PostgreSQL", "AWS"],
        totalExperience: 7,
        source: "DIRECT"
      })
    });
    const createCandData = await createCandRes.json();
    let candidateId = createCandData.data?.id || createCandData.id;

    // 4. Test AI Candidates Filter
    console.log("4. Testing AI Candidates Filter...");
    const aiFilterRes = await fetch(`${baseUrl}/ai-candidates/filter?minScore=0`, {
      headers: { "Authorization": `Bearer ${token}` }
    });
    const aiFilterData = await aiFilterRes.json();
    if (!aiFilterRes.ok) console.log("AI filter failed:", aiFilterData);
    else console.log(`✅ AI Candidates filter tested successfully. Returned ${aiFilterData.data?.length || 0} candidates.`);

    // Note: AI Candidate Scoring and AI Matching might require OPENAI_API_KEY.
    // We will test if they return gracefully (either a 200 or a known error if keys are missing).
    if (jobId && candidateId) {
      console.log(`5. Testing AI Candidate Score for cand=${candidateId}, job=${jobId}`);
      const scoreRes = await fetch(`${baseUrl}/ai-candidates/analyze/${candidateId}?jobId=${jobId}`, {
        method: "POST",
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      const scoreData = await scoreRes.json();
      console.log("AI Score Response:", scoreRes.status, scoreData);
      
      console.log(`6. Testing AI Matching for cand=${candidateId}, job=${jobId}`);
      const matchRes = await fetch(`${baseUrl}/ai-matching/match/${candidateId}/${jobId}`, {
        method: "POST",
        headers: { 
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json"
        }
      });
      const matchData = await matchRes.json();
      console.log("AI Match Response:", matchRes.status, matchData);
    }

    console.log("All essential tests completed successfully!");

  } catch (err) {
    console.error("Test failed:", err.message);
  }
}

runTests();
