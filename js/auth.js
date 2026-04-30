const params = new URLSearchParams(window.location.search);
const selectedRole = params.get("role") || "student";

const loginForm = document.getElementById("loginForm");
const message = document.getElementById("message");
const loginTitle = document.getElementById("loginTitle");

const studentFields = document.getElementById("studentFields");
const teacherFields = document.getElementById("teacherFields");
const teacherClassList = document.getElementById("teacherClassList");

if (loginTitle) {
  loginTitle.textContent = selectedRole === "teacher" ? "Teacher Login" : "Student Login";
}

if (selectedRole === "teacher") {
  studentFields.style.display = "none";
  teacherFields.style.display = "block";
  loadSubmittedClasses();
} else {
  studentFields.style.display = "block";
  teacherFields.style.display = "none";
}

function getStudentClass(user) {
  return `${user.grade_level}-${user.section}`;
}

async function loadSubmittedClasses() {
  try {
    const { data: surveyData, error: surveyError } = await supabaseClient
      .from("survey_table")
      .select("*");

    if (surveyError) throw surveyError;

    const { data: userData, error: userError } = await supabaseClient
      .from("user")
      .select("*");

    if (userError) throw userError;

    const classes = surveyData
      .map(row => userData.find(user => Number(user.id) === Number(row.user_id)))
      .filter(user =>
        user &&
        user.role === "student" &&
        user.grade_level &&
        user.section
      )
      .map(user => getStudentClass(user));

    const uniqueClasses = [...new Set(classes)].sort();

    if (uniqueClasses.length === 0) {
      teacherClassList.innerHTML = `<p>No submitted classes yet.</p>`;
      return;
    }

    teacherClassList.innerHTML = uniqueClasses.map(cls => `
      <label style="display:block; margin:6px 0;">
        <input type="checkbox" name="teacherClass" value="${cls}" />
        ${cls}
      </label>
    `).join("");

  } catch (error) {
    console.error("Load classes error:", error);
    teacherClassList.innerHTML = `<p>Failed to load submitted classes.</p>`;
  }
}

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value.trim();
  const email = document.getElementById("email").value.trim();

  const userData = {
    name,
    email,
    role: selectedRole
  };

  if (selectedRole === "student") {
    const gradeLevel = document.getElementById("gradeLevel").value.trim();
    const section = document.getElementById("section").value.trim();

    if (!gradeLevel || !section) {
      message.textContent = "Please select grade level and enter section.";
      return;
    }

    userData.grade_level = gradeLevel;
    userData.section = section;
    userData.selected_class = null;
  }

  if (selectedRole === "teacher") {
    const checkedClasses = [...document.querySelectorAll('input[name="teacherClass"]:checked')]
      .map(input => input.value);

    if (checkedClasses.length === 0) {
      message.textContent = "Please select at least one class you handle.";
      return;
    }

    userData.grade_level = null;
    userData.section = null;
    userData.selected_class = checkedClasses.join(",");
  }

  try {
    const { data: existingUser, error: findError } = await supabaseClient
      .from("user")
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (findError) throw findError;

    let currentUser = null;

    if (existingUser) {
      const { data: updatedUser, error: updateError } = await supabaseClient
        .from("user")
        .update(userData)
        .eq("id", existingUser.id)
        .select()
        .single();

      if (updateError) throw updateError;

      currentUser = updatedUser;
    } else {
      const { data: insertedUser, error: insertError } = await supabaseClient
        .from("user")
        .insert([userData])
        .select()
        .single();

      if (insertError) throw insertError;

      currentUser = insertedUser;
    }

    localStorage.setItem("currentUser", JSON.stringify(currentUser));

    if (selectedRole === "teacher") {
      window.location.href = "teacher.html";
    } else {
      window.location.href = "student.html";
    }

  } catch (error) {
    console.error("Login error:", error);
    message.textContent = "Login failed. Check your Supabase columns.";
  }
});