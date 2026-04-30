const questions = [
  { key: "linguistic", text: "I enjoy reading and writing." },
  { key: "linguistic", text: "I like telling stories or expressing ideas with words." },

  { key: "logical_mathematical", text: "I like solving problems and number patterns." },
  { key: "logical_mathematical", text: "I enjoy analyzing situations and finding logical answers." },

  { key: "visual_spatial", text: "I learn better with pictures and diagrams." },
  { key: "visual_spatial", text: "I like drawing, imagining, or visualizing things in my mind." },

  { key: "bodily_kinesthetic", text: "I learn best through movement and hands-on activities." },
  { key: "bodily_kinesthetic", text: "I enjoy building, acting, dancing, or sports." },

  { key: "musical", text: "I notice rhythm and melody easily." },
  { key: "musical", text: "I like singing, humming, or listening carefully to music." },

  { key: "interpersonal", text: "I enjoy working with other people." },
  { key: "interpersonal", text: "I am good at understanding and communicating with others." },

  { key: "intrapersonal", text: "I understand my own feelings and goals well." },
  { key: "intrapersonal", text: "I like reflecting on my thoughts and working independently." },

  { key: "naturalistic", text: "I enjoy nature, plants, and animals." },
  { key: "naturalistic", text: "I notice patterns in nature and care about the environment." }
];

const surveyForm = document.getElementById("surveyForm");
const statusText = document.getElementById("status");
const submitButton = document.getElementById("submitSurvey");

// IMPORTANT: clear form first so questions do not repeat
surveyForm.innerHTML = "";

questions.forEach((q, index) => {
  const block = document.createElement("div");
  block.className = "question-block";

  block.innerHTML = `
    <label>${index + 1}. ${q.text}</label>
    <select name="question_${index}" data-key="${q.key}" required>
      <option value="">Select</option>
      <option value="1">Strongly Disagree</option>
      <option value="2">Disagree</option>
      <option value="3">Neutral</option>
      <option value="4">Agree</option>
      <option value="5">Strongly Agree</option>
    </select>
  `;

  surveyForm.appendChild(block);
});

submitButton.addEventListener("click", async (e) => {
  e.preventDefault();

  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser) {
    statusText.textContent = "No user found. Please log in again.";
    return;
  }

  if (!currentUser.grade_level || !currentUser.section) {
    statusText.textContent = "No grade level or section found. Please log in again.";
    return;
  }

  const scores = {
    linguistic: 0,
    logical_mathematical: 0,
    visual_spatial: 0,
    bodily_kinesthetic: 0,
    musical: 0,
    interpersonal: 0,
    intrapersonal: 0,
    naturalistic: 0
  };

  for (let i = 0; i < questions.length; i++) {
    const select = surveyForm.querySelector(`[name="question_${i}"]`);
    const value = select.value;
    const key = select.dataset.key;

    if (!value) {
      statusText.textContent = `Please answer question ${i + 1}.`;
      select.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    scores[key] += Number(value);
  }

  let highestKey = "";
  let highestValue = -1;

  Object.entries(scores).forEach(([key, value]) => {
    if (value > highestValue) {
      highestValue = value;
      highestKey = key;
    }
  });

  const dominantMap = {
    linguistic: "Linguistic",
    logical_mathematical: "Logical-Mathematical",
    visual_spatial: "Visual-Spatial",
    bodily_kinesthetic: "Bodily-Kinesthetic",
    musical: "Musical",
    interpersonal: "Interpersonal",
    intrapersonal: "Intrapersonal",
    naturalistic: "Naturalistic"
  };

  try {
    submitButton.disabled = true;
    submitButton.textContent = "Submitting...";

    const resultData = {
      user_id: currentUser.id,
      linguistic: scores.linguistic,
      logical_mathematical: scores.logical_mathematical,
      visual_spatial: scores.visual_spatial,
      bodily_kinesthetic: scores.bodily_kinesthetic,
      musical: scores.musical,
      interpersonal: scores.interpersonal,
      intrapersonal: scores.intrapersonal,
      naturalistic: scores.naturalistic,
      dominant_intelligence: dominantMap[highestKey]
    };

    const { error } = await supabaseClient
      .from("survey_table")
      .insert([resultData]);

    if (error) throw error;

    localStorage.setItem("latestResult", JSON.stringify(resultData));

    statusText.textContent = "";

    surveyForm.innerHTML = `
      <div class="success-box">
        <p><strong>Survey submitted successfully.</strong></p>
        <p>Your result has been recorded.</p>
        <button id="backToHomeBtn" type="button">Back to Home</button>
      </div>
    `;

    submitButton.style.display = "none";

    document.getElementById("backToHomeBtn").addEventListener("click", () => {
      localStorage.removeItem("currentUser");
      window.location.href = "index.html";
    });

  } catch (error) {
    console.error("Survey save error:", error);
    statusText.textContent = "Failed to save survey result.";

    submitButton.disabled = false;
    submitButton.textContent = "Submit Survey";
  }
});