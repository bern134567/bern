function loadResult() {
  const result = JSON.parse(localStorage.getItem("latestResult"));
  const resultBox = document.getElementById("resultBox");
  const strategyBox = document.getElementById("strategyBox");

  if (!result) {
    resultBox.innerHTML = "<p>No result found.</p>";
    return;
  }

  resultBox.innerHTML = `
    <p><strong>Dominant Intelligence:</strong> ${result.dominant_intelligence}</p>
    <ul>
      <li>Linguistic: ${result.linguistic}</li>
      <li>Logical-Mathematical: ${result.logical_mathematical}</li>
      <li>Visual-Spatial: ${result.visual_spatial}</li>
      <li>Bodily-Kinesthetic: ${result.bodily_kinesthetic}</li>
      <li>Musical: ${result.musical}</li>
      <li>Interpersonal: ${result.interpersonal}</li>
      <li>Intrapersonal: ${result.intrapersonal}</li>
      <li>Naturalistic: ${result.naturalistic}</li>
    </ul>
  `;

  if (strategyBox) {
    strategyBox.innerHTML = "";
  }
}

loadResult();