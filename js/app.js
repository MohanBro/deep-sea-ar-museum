// app.js controls which screen the visitor sees.

// Find the parts of the page we need, using the ids from index.html.
const welcomeScreen = document.querySelector("#welcome-screen");
const arScreen = document.querySelector("#ar-screen");
const arMessage = document.querySelector("#ar-message");
const startButton = document.querySelector("#start-button");
const backButton = document.querySelector("#back-button");

// Swap from the welcome page to the AR view.
// Later, this is also where the camera gets switched on. Waiting for a tap
// means the visitor has read the instructions before the phone asks for permission.
function showArScreen() {
  welcomeScreen.hidden = true;
  arScreen.hidden = false;
  // The Start button has just disappeared, so move focus to the new screen.
  // This lets screen readers announce it.
  arMessage.focus();
}

// Swap back to the welcome page.
function showWelcomeScreen() {
  arScreen.hidden = true;
  welcomeScreen.hidden = false;
  startButton.focus();
}

// Run the matching function whenever a button is tapped.
startButton.addEventListener("click", showArScreen);
backButton.addEventListener("click", showWelcomeScreen);
