let teacherPieChart = null;

function getStrategySteps(intelligence) {
  const stepsMap = {
    "Linguistic": ["Use storytelling", "Encourage reading", "Let students explain", "Use writing tasks"],
    "Logical-Mathematical": ["Use problem-solving", "Give puzzles", "Analyze patterns", "Step-by-step reasoning"],
    "Visual-Spatial": ["Use diagrams", "Use images", "Let students draw", "Use videos"],
    "Bodily-Kinesthetic": ["Hands-on activities", "Role play", "Movement tasks", "Interactive games"],
    "Musical": ["Use songs", "Use rhythm", "Chants", "Audio learning"],
    "Interpersonal": ["Group work", "Discussions", "Team tasks", "Role playing"],
    "Intrapersonal": ["Reflection", "Journals", "Independent work", "Self-assessment"],
    "Naturalistic": ["Nature examples", "Observation", "Environment tasks", "Classification"]
  };

  return stepsMap[intelligence] || ["No teaching steps available."];
}

function renderStrategySteps(intelligence) {
  const strategySteps = document.getElementById("strategySteps");
  const steps = getStrategySteps(intelligence);
  strategySteps.innerHTML = steps.map(step => `<li>${step}</li>`).join("");
}

function getStudentClass(user) {
  return `${user.grade_level}-${user.section}`;
}

function getTeacherSelectedClasses(currentUser) {
  if (!currentUser.selected_class) return [];

  return currentUser.selected_class
    .split(",")
    .map(cls => cls.trim())
    .filter(cls => cls !== "");
}

async function loadTeacherDashboard() {
  const body = document.getElementById("teacherTableBody");
  const topIntelligenceEl = document.getElementById("topIntelligence");
  const topStrategyEl = document.getElementById("topStrategy");
  const classFilter = document.getElementById("classFilter");

  const currentUser = JSON.parse(localStorage.getItem("currentUser"));

  if (!currentUser || currentUser.role !== "teacher") {
    body.innerHTML = `<tr><td colspan="12">No teacher logged in.</td></tr>`;
    return;
  }

  const teacherSelectedClasses = getTeacherSelectedClasses(currentUser);

  if (teacherSelectedClasses.length === 0) {
    classFilter.innerHTML = `<option value="">No selected classes</option>`;
    body.innerHTML = `<tr><td colspan="12">No classes selected for this teacher.</td></tr>`;
    topIntelligenceEl.textContent = "No data";
    topStrategyEl.textContent = "No data";
    renderStrategySteps(null);
    return;
  }

  try {
    const { data: surveyData, error: surveyError } = await supabaseClient
      .from("survey_table")
      .select("*");

    if (surveyError) throw surveyError;

    const { data: userData, error: userError } = await supabaseClient
      .from("user")
      .select("*");

    if (userError) throw userError;

    const submittedStudents = surveyData
      .map(row => {
        const user = userData.find(u => Number(u.id) === Number(row.user_id));
        return { survey: row, user };
      })
      .filter(item =>
        item.user &&
        item.user.role === "student" &&
        item.user.grade_level &&
        item.user.section
      );

    // ONLY CLASSES SELECTED BY THE TEACHER
    const teacherClassesWithSubmissions = teacherSelectedClasses.filter(cls =>
      submittedStudents.some(item => getStudentClass(item.user) === cls)
    );

    if (teacherClassesWithSubmissions.length === 0) {
      classFilter.innerHTML = `<option value="">No submitted data for selected classes</option>`;
      body.innerHTML = `<tr><td colspan="12">No student submissions found for your selected classes.</td></tr>`;
      topIntelligenceEl.textContent = "No data";
      topStrategyEl.textContent = "No data";
      renderStrategySteps(null);
      return;
    }

    classFilter.innerHTML = `
      <option value="all">All My Classes</option>
      ${teacherClassesWithSubmissions.map(cls => `<option value="${cls}">${cls}</option>`).join("")}
    `;

    classFilter.value = teacherClassesWithSubmissions[0];

    function renderDashboard() {
      const selectedClass = classFilter.value;

      const filteredData = submittedStudents.filter(item => {
        const studentClass = getStudentClass(item.user);

        if (selectedClass === "all") {
          return teacherClassesWithSubmissions.includes(studentClass);
        }

        return studentClass === selectedClass;
      });

      if (filteredData.length === 0) {
        body.innerHTML = `<tr><td colspan="12">No submitted results found for this class.</td></tr>`;
        topIntelligenceEl.textContent = "No data";
        topStrategyEl.textContent = "No data";
        renderStrategySteps(null);

        if (teacherPieChart) {
          teacherPieChart.destroy();
          teacherPieChart = null;
        }

        return;
      }

      body.innerHTML = filteredData.map(item => {
        const row = item.survey;
        const user = item.user;

        return `
          <tr>
            <td>${user.name || "Unknown"}</td>
            <td>${user.grade_level || "-"}</td>
            <td>${user.section || "-"}</td>
            <td>${row.dominant_intelligence || "-"}</td>
            <td>${row.linguistic ?? 0}</td>
            <td>${row.logical_mathematical ?? 0}</td>
            <td>${row.visual_spatial ?? 0}</td>
            <td>${row.bodily_kinesthetic ?? 0}</td>
            <td>${row.musical ?? 0}</td>
            <td>${row.interpersonal ?? 0}</td>
            <td>${row.intrapersonal ?? 0}</td>
            <td>${row.naturalistic ?? 0}</td>
          </tr>
        `;
      }).join("");

      const counts = {
        "Linguistic": 0,
        "Logical-Mathematical": 0,
        "Visual-Spatial": 0,
        "Bodily-Kinesthetic": 0,
        "Musical": 0,
        "Interpersonal": 0,
        "Intrapersonal": 0,
        "Naturalistic": 0
      };

      filteredData.forEach(item => {
        const key = item.survey.dominant_intelligence;
        if (counts[key] !== undefined) {
          counts[key]++;
        }
      });

      let topIntelligence = "";
      let maxCount = -1;

      Object.entries(counts).forEach(([key, value]) => {
        if (value > maxCount) {
          maxCount = value;
          topIntelligence = key;
        }
      });

      topIntelligenceEl.textContent = topIntelligence;

      supabaseClient
        .from("teaching_strategies")
        .select("*")
        .eq("intelligence_name", topIntelligence)
        .maybeSingle()
        .then(({ data, error }) => {
          topStrategyEl.textContent = error || !data ? "No strategy found." : data.strategy_text;
        });

      renderStrategySteps(topIntelligence);

      const ctx = document.getElementById("intelligenceChart").getContext("2d");

      if (teacherPieChart) {
        teacherPieChart.destroy();
      }

      teacherPieChart = new Chart(ctx, {
        type: "pie",
        data: {
          labels: Object.keys(counts),
          datasets: [
            {
              data: Object.values(counts)
            }
          ]
        },
        options: {
          responsive: true,
          plugins: {
            legend: {
              position: "bottom"
            }
          }
        }
      });
    }

    renderDashboard();

    classFilter.addEventListener("change", renderDashboard);

  } catch (error) {
    console.error("Teacher dashboard error:", error);
    body.innerHTML = `<tr><td colspan="12">Error loading teacher dashboard.</td></tr>`;
    topIntelligenceEl.textContent = "Failed to load";
    topStrategyEl.textContent = "Failed to load";
    renderStrategySteps(null);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadTeacherDashboard();

  document.getElementById("backToHomeBtn").addEventListener("click", () => {
    localStorage.removeItem("currentUser");
    window.location.href = "index.html";
  });
});